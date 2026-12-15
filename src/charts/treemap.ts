import type { EChartsCoreOption } from "echarts/core";
import { bytes, escapeText, number, percent, plural } from "../model/format.ts";
import { ASSEMBLY_LIBRARY } from "../model/report.ts";
import { STATUS } from "../model/status.ts";
import type { Tokens } from "../theme/tokens.ts";
import type { Fn, Model, Target } from "../types.ts";

const SDK_GROUP = "PsyQ SDK (linked)";

/** WCAG relative luminance of `#rrggbb`; 0.179 is the equal-contrast crossover for black vs white text. */
const readableOn = (fill: string): string => {
  const hex = fill.replace(/^#/, "");
  if (!/^[0-9a-f]{6}$/i.test(hex)) return "#000000";
  const ch = (i: number) => {
    const v = Number.parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * ch(0) + 0.7152 * ch(2) + 0.0722 * ch(4) > 0.179 ? "#000000" : "#ffffff";
};

export type MapRef = { type: "home" | "part" | "image" | "fn" | "sdk"; id: string; f?: string };

export function chartRef(click: { data?: { ref?: unknown } }): MapRef | undefined {
  const ref = click.data?.ref as Partial<MapRef> | undefined;
  if (!ref || typeof ref !== "object" || typeof ref.id !== "string") return;
  if (!["home", "part", "image", "fn", "sdk"].includes(String(ref.type))) return;
  return typeof ref.f === "string"
    ? { type: ref.type!, id: ref.id, f: ref.f }
    : { type: ref.type!, id: ref.id };
}

export interface MapNode {
  id: string;
  name: string;
  value: number;
  ref: MapRef;
  tip: string;
  itemStyle?: Record<string, string | number>;
  label?: { show?: boolean; color?: string };
  upperLabel?: Record<string, string | number | boolean>;
  children?: MapNode[];
}

const total = (nodes: MapNode[]): number => nodes.reduce((s, n) => s + n.value, 0);
const hasRoom = (w: number, h: number, value: number, size: number, min: number) =>
  Math.sqrt((w * h * value) / size) / 1.3 >= min;

function blend(base: string, color: string, amount: number): string {
  const [a, b] = [Number.parseInt(base.slice(1), 16), Number.parseInt(color.slice(1), 16)];
  const ch = (s: number) => Math.round(((a >> s) & 255) * (1 - amount) + ((b >> s) & 255) * amount);
  return `#${[16, 8, 0].map((s) => ch(s).toString(16).padStart(2, "0")).join("")}`;
}

function sdkTree(target: Target, tokens: Tokens): MapNode | null {
  const libs = new Map<string, Fn[]>();
  for (const fn of target.functions) {
    if (fn.type !== "sdk") continue;
    const name = fn.library ?? ASSEMBLY_LIBRARY;
    const list = libs.get(name);
    if (list) list.push(fn);
    else libs.set(name, [fn]);
  }
  if (!libs.size) return null;
  const ink = readableOn(tokens.sdk);
  const children: MapNode[] = [...libs.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([name, members]) => {
      const cells: MapNode[] = members.map((fn) => ({
        id: `f:${fn.id}`,
        name: fn.member || fn.name,
        value: Math.max(fn.bytes, 1),
        ref: { type: "fn", id: fn.unit, f: fn.id },
        tip: [
          `<b>${escapeText(fn.library ?? "")}${fn.member ? ` / ${escapeText(fn.member)}` : ""}</b>`,
          escapeText(fn.name),
          escapeText(bytes(fn.bytes)),
          escapeText(
            fn.tier === "object"
              ? `SDK: linked from PsyQ ${fn.version ?? ""} objects, not decompiled`
              : "SDK, split assembly",
          ),
        ].join("<br>"),
        itemStyle: { color: tokens.sdk },
        label: { show: true, color: ink },
      }));
      const size = members.reduce((s, fn) => s + fn.bytes, 0);
      return {
        id: `sdklib:${target.id}:${name}`,
        name,
        value: total(cells),
        ref: { type: "sdk", id: name },
        tip: `<b>${escapeText(name)}</b><br>${
          escapeText(`${plural(members.length, "member")} · ${bytes(size)}`)
        }`,
        itemStyle: { color: "transparent", borderColor: tokens.bg, borderWidth: 1, gapWidth: 1 },
        label: { show: false },
        upperLabel: { show: true, height: 14, color: ink, fontSize: 10 },
        children: cells,
      };
    });
  return {
    id: `sdk:${target.id}`,
    name: SDK_GROUP,
    value: total(children),
    ref: { type: "sdk", id: target.id },
    tip: `<b>${escapeText(SDK_GROUP)}</b>`,
    itemStyle: { color: "transparent", borderColor: tokens.bg, borderWidth: 2, gapWidth: 1 },
    label: { show: false },
    upperLabel: { show: true, height: 18, color: ink, fontSize: 12, fontWeight: "bold" },
    children,
  };
}

export function gameImageTree(target: Target, tokens: Tokens): MapNode {
  const children: MapNode[] = target.functions.filter((fn) => fn.type === "game").map((fn) => ({
    id: `f:${fn.id}`,
    name: fn.name,
    value: Math.max(fn.bytes, 1),
    ref: { type: "fn", id: fn.unit, f: fn.id },
    tip: [
      `<b>${escapeText(fn.name)}</b>`,
      fn.addr ? escapeText(fn.addr) : "",
      escapeText(bytes(fn.bytes)),
      escapeText(STATUS[fn.status].label),
      fn.fuzzyReported ? escapeText(`fuzzy match ${fn.fuzzy.toFixed(1)}%`) : "",
    ].filter(Boolean).join("<br>"),
    itemStyle: { color: tokens.status[fn.status] },
    label: { color: readableOn(tokens.status[fn.status]) },
  }));
  const sdk = sdkTree(target, tokens);
  if (sdk) children.push(sdk);
  return {
    id: `image:${target.id}`,
    name: target.name,
    value: total(children),
    ref: { type: "image", id: target.id },
    tip: `<b>${escapeText(target.name)}</b><br>${number(target.code.exact)} of ${
      number(target.code.functions)
    } rebuilt in C`,
    children,
  };
}

function imageOverview(
  model: Model,
  tokens: Tokens,
  width: number,
  height: number,
  part?: string,
): MapNode {
  const targets = part ? model.targets.filter((t) => t.group === part) : model.targets;
  const children: MapNode[] = targets.filter((t) => t.code.bytes > 0).map((t) => {
    const shown = t.name.replace(/\.EMI\b/i, "");
    const rebuilt = percent(t.code.exactBytes, t.code.bytes, 3);
    const fill = blend(tokens.status.open, tokens.status.pure, t.code.exactBytes / t.code.bytes);
    return {
      id: `image:${t.id}`,
      name: `${shown}\n${rebuilt}%`,
      value: t.code.bytes,
      ref: { type: "image", id: t.id },
      tip: `${escapeText(shown)}<br>${rebuilt}% rebuilt in C by size`,
      itemStyle: { color: fill },
      label: { color: readableOn(fill) },
    };
  });
  const sdkBytes = part
    ? targets.reduce(
      (s, t) => s + t.functions.filter((f) => f.type === "sdk").reduce((n, f) => n + f.bytes, 0),
      0,
    )
    : model.sdk.bytes;
  if (sdkBytes) {
    children.push({
      id: "sdk:all",
      name: "PsyQ SDK",
      value: sdkBytes,
      ref: { type: "sdk", id: "all" },
      tip: SDK_GROUP,
      itemStyle: { color: tokens.sdk },
      label: { show: true, color: readableOn(tokens.sdk) },
    });
  }
  const size = total(children);
  for (const node of children) {
    if (node.ref.type !== "image") continue;
    const fill = typeof node.itemStyle?.color === "string" ? node.itemStyle.color : tokens.ink;
    const min = Math.max(60, node.name.split("\n")[0]!.length * 6 + 10);
    node.label = { show: hasRoom(width, height, node.value, size, min), color: readableOn(fill) };
  }
  return {
    id: `home:${part ?? "image"}`,
    name: "Game",
    value: size,
    ref: { type: "home", id: "image" },
    tip: "",
    children,
  };
}

export function overviewTree(
  model: Model,
  tokens: Tokens,
  by: "part" | "image",
  width: number,
  height: number,
  part?: string,
): MapNode {
  if (by === "image") return imageOverview(model, tokens, width, height, part);
  const gameSize = model.game.bytes + model.sdk.bytes;
  const children: MapNode[] = model.groups.map((group) => {
    const scale = Math.sqrt(group.code.bytes / gameSize);
    const images = imageOverview(model, tokens, width * scale, height * scale, group.key)
      .children!.filter((node) => node.ref.type === "image");
    return {
      id: `part:${group.key}`,
      name: group.label,
      value: total(images),
      ref: { type: "part" as const, id: group.key },
      tip: group.note,
      children: images,
    };
  }).filter((n) => n.value > 0);
  const libraries: MapNode[] = model.libraries.filter((l) => l.bytes > 0).map((lib) => ({
    id: `library:${lib.name}`,
    name: lib.name,
    value: lib.bytes,
    ref: { type: "sdk", id: lib.name },
    tip: escapeText(lib.name),
    itemStyle: { color: tokens.sdk },
    label: {
      show: hasRoom(width, height, lib.bytes, gameSize, lib.name.length * 6 + 10),
      color: readableOn(tokens.sdk),
    },
  }));
  if (libraries.length) {
    children.push({
      id: "sdk:all",
      name: SDK_GROUP,
      value: total(libraries),
      ref: { type: "sdk", id: "all" },
      tip: SDK_GROUP,
      children: libraries,
    });
  }
  return {
    id: "home:part",
    name: "Game",
    value: total(children),
    ref: { type: "home", id: "part" },
    tip: "",
    children,
  };
}

export function treemapOption(view: MapNode, tokens: Tokens): EChartsCoreOption {
  const upper = {
    show: true,
    height: 18,
    color: tokens.ink,
    fontSize: 12,
    fontWeight: "bold" as const,
  };
  const parent = {
    itemStyle: { color: "transparent", borderColor: tokens.bg, borderWidth: 2, gapWidth: 1 },
    label: { show: false },
    upperLabel: { ...upper, overflow: "truncate", ellipsis: "" },
  };
  const leaf = (show: boolean) => ({
    itemStyle: { borderColor: tokens.bg, borderWidth: 1, gapWidth: 1 },
    label: { show },
    upperLabel: { show: false },
  });
  const hidden = {
    itemStyle: { color: "transparent", borderWidth: 0, gapWidth: 0 },
    label: { show: false },
    upperLabel: { show: false },
  };
  return {
    animation: false,
    tooltip: {
      confine: true,
      backgroundColor: tokens.card,
      borderColor: tokens.line,
      textStyle: { color: tokens.ink, fontSize: 12 },
      formatter: (params: { data?: { tip?: string } }) => params.data?.tip ?? "",
    },
    series: [{
      type: "treemap",
      // Disable the treemap's default 900 ms layout transition; Chart.tsx crossfades instead.
      animation: false,
      animationDuration: 0,
      animationDurationUpdate: 0,
      left: 0,
      top: 0,
      right: 0,
      bottom: 0,
      roam: false,
      nodeClick: false,
      breadcrumb: { show: false },
      squareRatio: 1,
      label: { show: true, color: "#ffffff", fontSize: 10 },
      upperLabel: upper,
      levels: view.ref.type === "home"
        ? [hidden, ...(view.ref.id === "part" ? [parent] : []), {
          ...leaf(true),
          label: { show: true, fontSize: 12, fontWeight: "bold" },
        }]
        : view.ref.type === "part"
        ? [hidden, parent, leaf(false), leaf(false)]
        : [hidden, leaf(true), leaf(false), leaf(false)],
      data: view.children,
    }],
  };
}
