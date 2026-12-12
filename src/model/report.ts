import * as z from "zod/mini";
import type {
  Code,
  Fn,
  Group,
  Library,
  Model,
  Part,
  Report,
  Status,
  Tally,
  Target,
  Tier,
  Unit,
} from "../types.ts";
import { hex, share } from "./format.ts";
import { compareGroups, describeGroup, groupKey } from "./groups.ts";
import { ReportSchema } from "./schema.ts";
import { isDone, STATUS } from "./status.ts";

type ReportUnit = Report["units"][number];
type Origin = { library: string; member: string; version: string | null; tier: Tier };

const CATEGORY = { game: "game", sdk: "sdk", hand: "hand-asm" } as const;
export const ASSEMBLY_LIBRARY = "assembly";
const PSYQ_OBJECT = /^toolchains\/psyq\/([^/]+)\/([^/]+)\//;
const EXE_NAME: Record<string, string> = { slus_004_22: "SLUS_004.22", logo: "LOGO.EXE" };

function tally(functions: Fn[]): Tally {
  const statuses: Tally["statuses"] = {
    pure: { functions: 0, bytes: 0 },
    nonmatching: { functions: 0, bytes: 0 },
    open: { functions: 0, bytes: 0 },
    object: { functions: 0, bytes: 0 },
    assembly: { functions: 0, bytes: 0 },
    asm: { functions: 0, bytes: 0 },
  };
  let bytes = 0;
  let done = 0;
  let fuzzyBytes = 0;
  for (const fn of functions) {
    statuses[fn.status].functions += 1;
    statuses[fn.status].bytes += fn.bytes;
    bytes += fn.bytes;
    fuzzyBytes += (fn.fuzzy * fn.bytes) / 100;
    if (isDone(fn)) done += 1;
  }
  return { count: functions.length, bytes, done, statuses, fuzzy: share(fuzzyBytes, bytes) };
}

function targetName(id: string, archives: Map<string, number>): string {
  const parts = id.split("/");
  if (parts[0] === "exe") return EXE_NAME[parts[1] ?? ""] ?? id;
  const archive = parts[2] ?? parts[1] ?? id;
  const name = `${archive.toUpperCase()}.EMI`;
  return (archives.get(archive) ?? 1) > 1 && parts[3] ? `${name} slot ${Number(parts[3])}` : name;
}

function addressOf(name: string): number | null {
  const stem = name.slice(name.lastIndexOf("/") + 1);
  const found = /^func_([0-9A-F]{8})$/.exec(stem) ?? /@0x([0-9A-Fa-f]{1,8})$/.exec(stem);
  return found ? parseInt(found[1] ?? "", 16) : null;
}

export function unitTarget(name: string): string {
  const parts = name.split("/");
  if (parts[0] === "exe") return parts.slice(0, 2).join("/");
  if (parts[0] === "emi" && parts.length >= 5) return parts.slice(0, 4).join("/");
  return parts.slice(0, -1).join("/");
}

const statusOf = (type: Part, tier: Tier | null, fuzzy: number): Status =>
  type === "game"
    ? (fuzzy === 100 ? "pure" : fuzzy > 0 ? "nonmatching" : "open")
    : type === "hand"
    ? (fuzzy === 100 ? "asm" : "assembly")
    : tier === "c"
    ? (fuzzy === 100 ? "pure" : "nonmatching")
    : (tier === "object" ? "object" : "assembly");

const unitStatus = (type: Part, fns: Fn[], matched: number, tier: Tier | null): Status =>
  type === "game"
    ? (fns.length > 0 && matched === fns.length
      ? "pure"
      : matched > 0 || fns.some((fn) => fn.status === "nonmatching")
      ? "nonmatching"
      : "open")
    : type === "hand"
    ? (fns.length > 0 && matched === fns.length ? "asm" : "assembly")
    : tier === "c"
    ? (fns.length > 0 && matched === fns.length ? "pure" : "nonmatching")
    : (tier === "object" ? "object" : "assembly");

function sdkOrigin(source: string, info: ReportUnit["metadata"]["sdk"]): Origin {
  const found = PSYQ_OBJECT.exec(source);
  const version = found?.[1] ?? null;
  if (info) {
    return {
      library: info.library || ASSEMBLY_LIBRARY,
      member: info.member,
      version,
      tier: info.linkage === "object" ? "object" : info.linkage === "matching-c" ? "c" : "assembly",
    };
  }
  return found
    ? { library: found[2] ?? ASSEMBLY_LIBRARY, member: "", version, tier: "object" }
    : { library: ASSEMBLY_LIBRARY, member: "", version: null, tier: "assembly" };
}

function buildUnit(unit: ReportUnit, target: Target): Unit {
  const part = unit.metadata.progress_categories?.[0] ?? "";
  const type = (Object.keys(CATEGORY) as Part[]).find((k) => CATEGORY[k] === part);
  if (!type) throw new Error(`report unit ${unit.name} has unknown category ${part || "(none)"}`);
  const source = unit.metadata.source_path ?? "";
  const origin = type === "sdk" ? sdkOrigin(source, unit.metadata.sdk) : null;
  const stem = unit.name.slice(target.id.length + 1);
  const unitName = type === "sdk" ? stem : source || stem;

  const functions: Fn[] = unit.functions.map((fn) => {
    const address = addressOf(fn.name);
    const addr = address === null ? "" : hex(address);
    const fuzzy = fn.fuzzy_match_percent ?? 0;
    const status = statusOf(type, origin?.tier ?? null, fuzzy);
    const id = `${unit.name}#${fn.name}`;
    return {
      id,
      unit: unit.name,
      target: target.id,
      addr,
      address,
      offset: Number(fn.address ?? 0),
      name: fn.name,
      bytes: fn.size ?? 0,
      fuzzy,
      fuzzyReported: fn.fuzzy_match_percent !== undefined,
      status,
      type,
      key: [
        id,
        addr,
        fn.name,
        status,
        STATUS[status].label,
        target.name,
        type,
        unitName,
        origin?.library ?? "",
        origin?.version ?? "",
      ].join(" ").toLowerCase(),
      library: origin?.library,
      member: origin?.member,
      tier: origin?.tier,
      version: origin?.version ?? null,
    };
  }).sort((a, b) =>
    a.offset - b.offset || (a.address ?? 0) - (b.address ?? 0) || a.name.localeCompare(b.name)
  );

  const bytes = functions.reduce((s, fn) => s + fn.bytes, 0);
  const matched = functions.filter(isDone).length;
  let address = addressOf(unit.name);
  if (address === null) {
    const named = functions.find((fn) => fn.address !== null);
    if (named?.address != null) address = named.address - named.offset;
  }
  return {
    id: unit.name,
    target: target.id,
    name: unitName,
    source: source || null,
    type,
    addr: address === null ? "" : hex(address),
    address,
    bytes,
    matched,
    fuzzy: share(functions.reduce((s, fn) => s + (fn.fuzzy * fn.bytes) / 100, 0), bytes),
    fuzzyReported: functions.some((fn) => fn.fuzzyReported),
    status: unitStatus(type, functions, matched, origin?.tier ?? null),
    functions,
    library: origin?.library,
    member: origin?.member,
    tier: origin?.tier,
    version: origin?.version ?? null,
  };
}

function buildLibraries(functions: Fn[]): Library[] {
  const groups = new Map<string, Fn[]>();
  for (const fn of functions) {
    const key = fn.library ?? ASSEMBLY_LIBRARY;
    const list = groups.get(key);
    if (list) list.push(fn);
    else groups.set(key, [fn]);
  }
  return [...groups.entries()]
    .sort((
      [a],
      [b],
    ) => (a === ASSEMBLY_LIBRARY ? 1 : b === ASSEMBLY_LIBRARY ? -1 : a.localeCompare(b)))
    .map(([name, units]) => {
      const versions: Record<string, number> = {};
      const tiers: Record<Tier, number> = { object: 0, assembly: 0, c: 0 };
      for (const fn of units) {
        if (fn.version) versions[fn.version] = (versions[fn.version] ?? 0) + 1;
        if (fn.tier) tiers[fn.tier] += 1;
      }
      return {
        name,
        versions,
        tiers,
        functions: [...units].sort((a, b) => a.name.localeCompare(b.name)),
        ...tally(units),
      };
    });
}

const addCode = (items: Code[]): Code => {
  const sum: Code = { functions: 0, exact: 0, draft: 0, bytes: 0, exactBytes: 0, draftBytes: 0 };
  for (const c of items) {
    sum.functions += c.functions;
    sum.exact += c.exact;
    sum.draft += c.draft;
    sum.bytes += c.bytes;
    sum.exactBytes += c.exactBytes;
    sum.draftBytes += c.draftBytes;
  }
  return sum;
};

export function modelFromReport(file: unknown): Model {
  const parsed = ReportSchema.safeParse(file);
  if (!parsed.success) {
    throw new Error(
      `report.json does not have the expected shape: ${z.prettifyError(parsed.error)}`,
    );
  }
  const report = parsed.data;
  if (report.version !== undefined && report.version !== 2) {
    throw new Error(`unsupported report.json version ${report.version}`);
  }
  const cat = (id: string) => {
    const found = report.categories.find((entry) => entry.id === id);
    if (!found) throw new Error(`report.json has no ${id} category`);
    return found.measures.fuzzy_match_percent ?? 0;
  };
  const [gameFuzzy, sdkFuzzy, handFuzzy] = [
    cat(CATEGORY.game),
    cat(CATEGORY.sdk),
    cat(CATEGORY.hand),
  ];

  const ids = [...new Set(report.units.map((u) => unitTarget(u.name)))].sort((a, b) =>
    a.localeCompare(b)
  );
  const archives = new Map<string, number>();
  for (const id of ids) {
    if (id.startsWith("emi/")) {
      const archive = id.split("/")[2] ?? "";
      archives.set(archive, (archives.get(archive) ?? 0) + 1);
    }
  }
  const targets: Target[] = ids.map((id) => {
    const group = groupKey(id);
    return {
      id,
      name: targetName(id, archives),
      group,
      groupLabel: describeGroup(group).label,
      code: { functions: 0, exact: 0, draft: 0, bytes: 0, exactBytes: 0, draftBytes: 0 },
      functions: [],
      units: [],
      game: tally([]),
    };
  });
  const targetById = new Map(targets.map((t) => [t.id, t]));

  for (const unit of report.units) {
    const target = targetById.get(unitTarget(unit.name));
    if (!target) throw new Error(`report unit ${unit.name} does not belong to a known target`);
    const built = buildUnit(unit, target);
    target.units.push(built);
    target.functions.push(...built.functions);
  }

  for (const target of targets) {
    target.functions.sort((a, b) =>
      a.address === null
        ? (b.address === null ? a.unit.localeCompare(b.unit) || a.offset - b.offset : 1)
        : b.address === null
        ? -1
        : a.address - b.address || a.offset - b.offset
    );
    target.units.sort((a, b) =>
      a.address === null
        ? (b.address === null ? a.name.localeCompare(b.name) : 1)
        : b.address === null
        ? -1
        : a.address - b.address || a.name.localeCompare(b.name)
    );
    target.game = tally(target.functions.filter((fn) => fn.type === "game"));
    target.code = {
      functions: target.game.count,
      exact: target.game.done,
      draft: target.game.statuses.nonmatching.functions,
      bytes: target.game.bytes,
      exactBytes: target.game.statuses.pure.bytes,
      draftBytes: target.game.statuses.nonmatching.bytes,
    };
  }

  const functions = targets.flatMap((t) => t.functions);
  const unitById = new Map(targets.flatMap((t) => t.units).map((u) => [u.id, u]));
  const groups: Group[] = [...new Set(targets.map((t) => t.group))]
    .map((key) => {
      const members = targets
        .filter((t) => t.group === key)
        .sort((a, b) => b.code.bytes - a.code.bytes || a.name.localeCompare(b.name));
      return { ...describeGroup(key), targets: members, code: addCode(members.map((t) => t.code)) };
    })
    .sort(compareGroups);

  return {
    source: report.source ?? null,
    code: addCode(targets.map((t) => t.code)),
    game: { ...tally(functions.filter((fn) => fn.type === "game")), fuzzy: gameFuzzy },
    sdk: { ...tally(functions.filter((fn) => fn.type === "sdk")), fuzzy: sdkFuzzy },
    hand: { ...tally(functions.filter((fn) => fn.type === "hand")), fuzzy: handFuzzy },
    groups,
    targets,
    targetById,
    unitById,
    functions,
    libraries: buildLibraries(functions.filter((fn) => fn.type === "sdk")),
  };
}
