import type { Code, Fn, Status } from "../types.ts";

interface StatusRow {
  key: Status;
  label: string;
  color: string;
  doneIn: readonly Fn["type"][];
}

export const statusProp = (key: string): string => `--st-${key.replaceAll("_", "-")}`;

const row = (key: Status, label: string, doneIn: readonly Fn["type"][]): StatusRow => ({
  key,
  label,
  color: `var(${statusProp(key)})`,
  doneIn,
});

export const STATUS_TABLE: readonly StatusRow[] = [
  row("pure", "rebuilt in C", ["game", "sdk"]),
  row("nonmatching", "draft in C", []),
  row("open", "not started", []),
  row("object", "SDK, linked from PsyQ objects", ["sdk"]),
  row("asm", "hand-written assembly", ["hand"]),
  // An SDK unit kept as assembly is the original PsyQ code, so it is matched too.
  row("assembly", "SDK, split assembly", ["sdk"]),
];

export const STATUS = Object.fromEntries(STATUS_TABLE.map((entry) => [entry.key, entry])) as Record<
  Status,
  StatusRow
>;
export const STATUSES: readonly Status[] = STATUS_TABLE.map((entry) => entry.key);
const nonzero = (pairs: [Status, number][]): [Status, number][] => pairs.filter(([, n]) => n);

export const codeCounts = (code: Code): [Status, number][] =>
  nonzero([
    ["pure", code.exact],
    ["nonmatching", code.draft],
    ["open", code.functions - code.exact - code.draft],
  ]);

export const codeSizes = (code: Code): [Status, number][] =>
  nonzero([
    ["pure", code.exactBytes],
    ["nonmatching", code.draftBytes],
    ["open", code.bytes - code.exactBytes - code.draftBytes],
  ]);

export const isDone = (fn: Pick<Fn, "type" | "status" | "fuzzy">): boolean =>
  STATUS[fn.status].doneIn.includes(fn.type) && fn.fuzzy === 100;
