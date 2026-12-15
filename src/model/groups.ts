interface GroupInfo {
  key: string;
  label: string;
  note: string;
  tiles?: boolean;
}

const GROUPS: readonly GroupInfo[] = [
  { key: "main", label: "SLUS_004.22", note: "The game’s main executable." },
  { key: "logo", label: "LOGO.EXE", note: "The start-up screen." },
  {
    key: "system",
    label: "Game system and menus",
    note: "GAME.EMI and the overlays for the title, menus, shops and saving, from the ETC folder.",
  },
  {
    key: "battle",
    label: "Battle",
    note: "BATTLE.EMI and the BATL and BATE overlays that run a fight.",
  },
  {
    key: "magic",
    label: "Battle magic",
    note: "One small program per battle effect, from the BMAGIC folder.",
    tiles: true,
  },
  {
    key: "bosses",
    label: "Bosses",
    note: "One small program per boss fight, from the BOSS folder.",
    tiles: true,
  },
  {
    key: "characters",
    label: "Characters",
    note: "Character code overlays, from the PLCHAR folder.",
    tiles: true,
  },
  {
    key: "world",
    label: "World areas",
    note: "One program per place you walk around, from the WORLD00 to WORLD04 folders.",
    tiles: true,
  },
  {
    key: "scenario",
    label: "Scenario and cutscenes",
    note: "Story scenes and their effects, from the SCENARIO folder.",
  },
  { key: "other", label: "Other", note: "Programs no rule names yet." },
];

const GROUP_RULES: readonly [string, RegExp][] = [
  ["main", /^exe\/slus_004_22$/],
  ["logo", /^exe\/logo$/],
  ["battle", /^emi\/etc\/bate\//],
  ["system", /^emi\/etc\//],
  ["battle", /^emi\/battle\//],
  ["magic", /^emi\/bmagic\//],
  ["bosses", /^emi\/boss\//],
  ["characters", /^emi\/plchar\//],
  ["world", /^emi\/world\d+\//],
  ["scenario", /^emi\/scenario\//],
];

const GROUP_ORDER = new Map(GROUPS.map((g, i) => [g.key, i]));
const GROUP_MAP = new Map(GROUPS.map((g) => [g.key, g]));

export const groupKey = (targetId: string): string =>
  GROUP_RULES.find(([, pattern]) => pattern.test(targetId))?.[0] ?? "other";

export const compareGroups = (a: { key: string }, b: { key: string }): number =>
  (GROUP_ORDER.get(a.key) ?? 99) - (GROUP_ORDER.get(b.key) ?? 99);

export const describeGroup = (
  key: string,
): { key: string; label: string; note: string; tiles: boolean } => {
  const info = GROUP_MAP.get(key) ?? GROUP_MAP.get("other")!;
  return { key, label: info.label, note: info.note, tiles: !!info.tiles };
};
