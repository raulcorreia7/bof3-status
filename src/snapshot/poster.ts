import { bytes, bytesOf, escapeText, number, percent, plural, round } from "../model/format.ts";
import { codeCounts, STATUS, STATUSES } from "../model/status.ts";
import { DARK as C } from "../theme/tokens.ts";
import type { Code, Fn, Model } from "../types.ts";
import { FONT, textWidth } from "./badge.ts";

const WIDTH = 1600;
const MARGIN = 24;
const GAP = 20;
const GAME_WIDTH = 1020;
const SIDE_WIDTH = WIDTH - 2 * MARGIN - GAME_WIDTH - GAP;
const TITLE = "Breath of Fire III decompilation status";

type Box = [number, number, number, number];
type Block = { name: string; rows: Fn[] };

const text = (
  x: number,
  y: number,
  content: string,
  size: number,
  fill: string,
  { anchor = "start", weight = "normal", outline = false } = {},
) =>
  `<text x="${round(x)}" y="${round(y + size * 0.8)}" font-size="${size}" fill="${fill}"`
  + ` text-anchor="${anchor}" font-weight="${weight}"${
    outline ? ` stroke="${C.bg}" stroke-width="3" stroke-linejoin="round" paint-order="stroke"` : ""
  } pointer-events="none">${escapeText(content)}</text>`;

const rect = (x: number, y: number, w: number, h: number, fill: string, inner = "") => {
  const b = `<rect x="${round(x)}" y="${round(y)}" width="${round(w)}" height="${
    round(h)
  }" fill="${fill}"`;
  return inner ? `${b}>${inner}</rect>` : `${b}/>`;
};

const frame = (x: number, y: number, w: number, h: number, color: string) =>
  `<rect x="${round(x)}" y="${round(y)}" width="${round(w)}" height="${
    round(h)
  }" fill="none" stroke="${color}" pointer-events="none"/>`;

function bar(x: number, y: number, w: number, h: number, parts: [number, string][], total: number) {
  let svg = rect(x, y, w, h, C.track);
  let at = x;
  for (const [value, color] of parts) {
    const seg = total ? (value / total) * w : 0;
    if (seg > 0) svg += rect(at, y, seg, h, color);
    at += seg;
  }
  return svg;
}

const codeBar = (x: number, y: number, w: number, h: number, code: Code) =>
  bar(x, y, w, h, codeCounts(code).map(([k, n]) => [n, C.status[k]]), code.functions);

function shorten(content: string, size: number, room: number): string {
  if (textWidth(content, size) <= room) return content;
  let cut = content;
  while (cut && textWidth(`${cut}…`, size) > room) cut = cut.slice(0, -1);
  return cut ? `${cut}…` : "";
}

const weightOf = (rows: Fn[]) => rows.reduce((s, r) => s + Math.max(r.bytes, 80), 0);
const sorted = (rows: Fn[]) =>
  [...rows].sort((a, b) =>
    STATUSES.indexOf(a.status) - STATUSES.indexOf(b.status) || a.target.localeCompare(b.target)
    || (a.address ?? Number.MAX_SAFE_INTEGER) - (b.address ?? Number.MAX_SAFE_INTEGER)
  );

/** Squarified treemap (Bruls, Huizing and van Wijk, 2000): one [x, y, w, h] per weight. */
function squarify(weights: number[], x: number, y: number, w: number, h: number): Box[] {
  const worst = (row: number[], side: number) => {
    const s = row.reduce((a, b) => a + b, 0);
    return Math.max(
      ...row.map((v) => Math.max((side * side * v) / (s * s), (s * s) / (side * side * v))),
    );
  };
  const order = weights.map((_, i) => i).sort((a, b) => (weights[b] ?? 0) - (weights[a] ?? 0));
  const total = weights.reduce((a, b) => a + b, 0);
  const out: Box[] = weights.map(() => [x, y, 0, 0]);
  if (total <= 0 || w <= 0 || h <= 0) return out;
  const areas = order.map((i) => ((weights[i] ?? 0) * w * h) / total);
  for (let start = 0; start < areas.length;) {
    const side = Math.min(w, h);
    let end = start + 1;
    while (
      end < areas.length
      && worst(areas.slice(start, end + 1), side) <= worst(areas.slice(start, end), side)
    ) {
      end++;
    }
    const row = areas.slice(start, end);
    const thick = row.reduce((a, b) => a + b, 0) / side;
    let offset = 0;
    row.forEach((area, k) => {
      const len = area / thick;
      const idx = order[start + k];
      if (idx !== undefined) {
        out[idx] = w >= h ? [x, y + offset, thick, len] : [x + offset, y, len, thick];
      }
      offset += len;
    });
    if (w >= h) [x, w] = [x + thick, w - thick];
    else [y, h] = [y + thick, h - thick];
    start = end;
  }
  return out;
}

function fitLabel(name: string, w: number, h: number): { lines: string[]; size: number } | null {
  const short = name.replace(".EMI", "");
  const [head = short, slot] = short.split(" slot ");
  const two = slot === undefined ? null : [head, `slot ${slot}`];
  const [stem = short, ext] = short.split(".");
  const halves = ext !== undefined
    ? [stem, ext]
    : short.includes(" ")
    ? null
    : [short.slice(0, short.length >> 1), short.slice(short.length >> 1)];
  const [lead = short, rest] = short.split(": ");
  const listed = rest === undefined ? null : [`${lead}:`, ...rest.split(", ")];
  const tries: [string[] | null, number][] = [
    [[name], 15],
    [[short], 15],
    [[short], 12],
    [two, 12],
    [[short], 10],
    [two, 10],
    [listed, 12],
    [listed, 10],
    [halves, 10],
    [halves, 8],
  ];
  for (const [lines, size] of tries) {
    if (
      lines && lines.length * (size + 2) + 3 <= h
      && Math.max(...lines.map((l) => textWidth(l, size))) <= w - 8
    ) {
      return { lines, size };
    }
  }
  return null;
}

function sdkPanel(title: string, blocks: Block[], x: number, y: number, width: number) {
  const small = blocks.filter((b) => weightOf(b.rows) * 1.7 < 2300);
  const merged = small.length < 2
    ? blocks
    : [
      ...blocks.filter((b) => !small.includes(b)),
      {
        name: `other: ${small.map((b) => b.name).join(", ")}`,
        rows: sorted(small.flatMap((b) => b.rows)),
      },
    ];
  const height = (merged.reduce((s, b) => s + weightOf(b.rows), 0) * 1.7) / width;
  const top = y + 40;
  const boxes = squarify(merged.map((b) => weightOf(b.rows)), x, top, width, height);
  const size = textWidth(title, 24) <= width ? 24 : 19;
  let svg = text(x, y, shorten(title, size, width), size, C.ink);
  const leaders: [Block, Box][] = [];
  merged.forEach((b, i) => {
    const box = boxes[i];
    if (!box) return;
    const [bx, by, bw, bh] = [box[0] + 2, box[1] + 2, box[2] - 4, box[3] - 4];
    if (bw < 2 || bh < 2) {
      leaders.push([b, box]);
      return;
    }
    let [pitch, cols] = [0, 1];
    for (let c = 1; c <= b.rows.length; c++) {
      const p = Math.min(bw / c, bh / Math.ceil(b.rows.length / c));
      if (p > pitch) [pitch, cols] = [p, c];
    }
    const edge = pitch - (pitch >= 4 ? 1 : 0);
    b.rows.forEach((row, j) => {
      const tip = `${row.name} · ${STATUS[row.status].label} · ${bytes(row.bytes)}`;
      svg += rect(
        bx + (j % cols) * pitch,
        by + Math.floor(j / cols) * pitch,
        edge,
        edge,
        C.status[row.status],
        `<title>${escapeText(tip)}</title>`,
      );
    });
    const fit = fitLabel(b.name, bw, bh);
    if (fit) {
      fit.lines.forEach((
        l,
        n,
      ) => (svg += text(bx + 4, by + 2 + n * (fit.size + 2), l, fit.size, "#ffffff", {
        outline: true,
      })));
    } else leaders.push([b, box]);
  });
  svg += frame(x - 1, top - 1, width + 2, height + 2, C.line);
  let bottom = top + height;
  for (const [b, box] of leaders) {
    svg += `<path d="M${round(box[0] + box[2] / 2)} ${round(box[1] + box[3] / 2)}V${
      round(bottom + 8)
    }" stroke="${C.mute}" fill="none"/>`;
    svg += text(x + width, bottom + 10, shorten(b.name, 14, width), 14, C.ink, { anchor: "end" });
    bottom += 20;
  }
  return { svg, bottom: bottom + (leaders.length ? 8 : 0) };
}

function cards(model: Model, y: number) {
  const { exact, functions, exactBytes, bytes: totalBytes } = model.code;
  const items: [string, string, string][] = [
    [
      `${percent(exact, functions, 3)}%`,
      "Game functions",
      `${number(exact)} of ${number(functions)} rebuilt in C`,
    ],
    [
      `${percent(exactBytes, totalBytes, 3)}%`,
      "Game code by size",
      `${bytesOf(exactBytes, totalBytes)} rebuilt in C`,
    ],
    [
      `${model.game.fuzzy.toFixed(1)}%`,
      "Fuzzy match",
      "how close the game code is to the original, by size",
    ],
  ];
  const w = (WIDTH - 2 * MARGIN - 2 * GAP) / 3;
  let svg = "";
  items.forEach(([big, title, sub], i) => {
    const x = MARGIN + i * (w + GAP);
    svg += rect(x, y, w, 100, C.card) + frame(x + 0.5, y + 0.5, w - 1, 99, C.line)
      + text(x + 16, y + 9, title, 15, C.ink)
      + text(x + 16, y + 34, big, 44, C.status.pure, { weight: "bold" })
      + text(x + 16, y + 76, sub, 14, C.mute);
  });
  return { svg, bottom: y + 100 };
}

function domainPanel(model: Model, x: number, y: number, width: number) {
  let svg = text(x, y, "Parts of the game", 24, C.ink);
  let top = y + 44;
  for (const group of model.groups.filter((g) => g.code.functions)) {
    const images = group.targets.filter((t) => t.code.functions);
    const share = `${percent(group.code.exact, group.code.functions, 3)}%`;
    const summary = `${number(group.code.exact)} of ${plural(group.code.functions, "function")} · ${
      bytes(group.code.bytes)
    } · ${plural(images.length, "image")}`;
    svg += text(x, top, group.label, 17, C.ink, { weight: "bold" })
      + text(x + textWidth(group.label, 17) * 1.06 + 12, top, share, 17, C.status.pure, {
        weight: "bold",
      })
      + text(width + x, top + 3, summary, 13, C.mute, { anchor: "end" })
      + codeBar(x, top + 26, width, 10, group.code);
    top += 46;
    if (group.tiles) {
      const cols = Math.floor((width + 3) / 21);
      images.forEach((target, i) => {
        const [tx, ty] = [x + (i % cols) * 21, top + Math.floor(i / cols) * 21];
        let fill = ty + 18;
        svg += rect(tx, ty, 18, 18, C.status.open, `<title>${escapeText(target.name)}</title>`);
        for (const [k, count] of codeCounts(target.code).filter(([k]) => k !== "open")) {
          const h = (count / target.code.functions) * 18;
          fill -= h;
          svg += rect(tx, fill, 18, h, C.status[k]);
        }
      });
      top += Math.ceil(images.length / cols) * 21 + 16;
    } else {
      const colW = (width - 2 * GAP) / 3;
      const nameW = Math.max(...images.map((t) => textWidth(t.name, 12))) + 10;
      const barRoom = colW - nameW - 82;
      const peak = Math.max(...images.map((t) => t.code.bytes), 1);
      const lines = Math.ceil(images.length / 3);
      images.forEach((target, i) => {
        const [cx, cy] = [x + Math.floor(i / lines) * (colW + GAP), top + (i % lines) * 20];
        svg += text(cx, cy, target.name, 12, C.ink)
          + codeBar(
            cx + nameW,
            cy + 2,
            Math.max((target.code.bytes / peak) * barRoom, 2),
            11,
            target.code,
          )
          + text(
            cx + colW,
            cy,
            `${number(target.code.exact)} of ${number(target.code.functions)}`,
            12,
            C.mute,
            {
              anchor: "end",
            },
          );
      });
      top += lines * 20 + 16;
    }
  }
  return { svg, bottom: top - 16 };
}

function libraryPanel(model: Model, x: number, y: number, width: number) {
  const libs = model.libraries.filter((lib) => lib.count > 2);
  let svg = text(x, y, "PsyQ libraries and versions", 24, C.ink);
  const peak = Math.max(...libs.map((lib) => weightOf(lib.functions)), 1);
  const nameW = Math.max(
    ...libs.map((lib) => textWidth(lib.name === "assembly" ? "split assembly" : lib.name, 14)),
  ) + 12;
  const barW = width - nameW - 96;
  libs.forEach((lib, i) => {
    const top = y + 40 + i * 36;
    const assembly = lib.name === "assembly";
    const versions = Object.entries(lib.versions).map(([v, n]) => `${v} ×${n}`).join(" · ");
    svg += text(x, top, assembly ? "split assembly" : lib.name, 14, C.ink)
      + bar(
        x + nameW,
        top + 1,
        Math.max((weightOf(lib.functions) / peak) * barW, 2),
        14,
        STATUSES.map((k) => [lib.statuses[k].functions, C.status[k]]),
        lib.count,
      )
      + text(
        x + width,
        top,
        assembly
          ? `${number(lib.count)} split assembly`
          : `${number(lib.tiers.object)} of ${number(lib.count)}`,
        13,
        C.mute,
        { anchor: "end" },
      )
      + text(
        x + nameW,
        top + 18,
        assembly ? "" : versions ? `from PsyQ ${versions}` : "linked",
        11,
        C.mute,
      );
  });
  const s = model.sdk.statuses;
  svg += text(
    x,
    y + 40 + libs.length * 36,
    `${number(s.object.functions)} linked from PsyQ objects · ${
      number(s.assembly.functions)
    } split assembly`,
    13,
    C.mute,
  );
  return { svg, bottom: y + 40 + libs.length * 36 + 22 };
}

export function renderPoster(model: Model): string {
  const { code, hand, game, sdk } = model;
  const top = cards(model, MARGIN + 70);
  const y = top.bottom + GAP + 6;
  const left = domainPanel(model, MARGIN, y, GAME_WIDTH);
  const right = MARGIN + GAME_WIDTH + GAP;
  const side = sdkPanel(
    `PsyQ SDK: ${percent(sdk.done, sdk.count)}% library objects (${number(sdk.done)} of ${
      number(sdk.count)
    })`,
    model.libraries.map((lib) => ({ name: lib.name, rows: sorted(lib.functions) })),
    right,
    y,
    SIDE_WIDTH,
  );

  const keyY = side.bottom + GAP;
  const legendRows: [keyof typeof C.status, string][] = [
    ["pure", `${plural(code.exact, "function")} · ${bytes(code.exactBytes)}`],
    ["nonmatching", plural(code.draft, "function")],
    ["open", plural(code.functions - code.exact - code.draft, "function")],
  ];
  let keySvg = text(right, keyY, "Status of game code", 24, C.ink);
  legendRows.forEach(([k, sub], i) => {
    const ky = keyY + 40 + i * 38;
    keySvg += rect(right, ky + 2, 20, 20, C.status[k])
      + text(right + 30, ky - 2, STATUS[k].label, 16, C.ink)
      + text(right + 30, ky + 17, sub, 12, C.mute);
  });

  const libs = libraryPanel(model, right, keyY + 40 + legendRows.length * 38 + GAP, SIDE_WIDTH);
  const qy = Math.max(left.bottom, libs.bottom) + 2 * GAP;
  const qItems: [string, string, string][] = [
    ["Rebuilt in C", number(code.exact), "game functions, byte for byte"],
    ["Drafts in C", number(code.draft), "game functions that do not match yet"],
    [
      "Not started",
      number(code.functions - code.exact - code.draft),
      "game functions still the original assembly",
    ],
    ["Fuzzy match", `${game.fuzzy.toFixed(1)}%`, "how close the game code is, by size"],
    [
      "Hand-written",
      `${number(hand.done)} of ${number(hand.count)}`,
      "assembly units that match exactly",
    ],
  ];
  let qSvg = text(MARGIN, qy, "Match quality", 24, C.ink);
  const qw = (WIDTH - 2 * MARGIN - 4 * GAP) / 5;
  qItems.forEach(([name, value, sub], i) => {
    const x = MARGIN + i * (qw + GAP);
    const qt = qy + 40;
    qSvg += rect(x, qt, qw, 70, C.card) + frame(x + 0.5, qt + 0.5, qw - 1, 69, C.line)
      + text(x + 14, qt + 8, value, 30, C.ink, { weight: "bold" })
      + text(x + 14 + textWidth(value, 30) * 1.18 + 12, qt + 10, name, 15, C.ink)
      + text(x + 14, qt + 46, sub, 12, C.mute);
  });

  const height = Math.ceil(qy + 110 + MARGIN);
  const body = text(MARGIN, MARGIN - 4, TITLE, 34, C.ink, { weight: "bold" })
    + text(MARGIN, MARGIN + 38, "from the objdiff report", 15, C.mute)
    + top.svg + left.svg + side.svg + keySvg + libs.svg + qSvg;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WIDTH} ${height}" width="${WIDTH}" height="${height}"`
    + ` font-family="${FONT}" role="img" aria-label="${escapeText(TITLE)}">`
    + `<rect width="${WIDTH}" height="${height}" fill="${C.bg}"/>${body}</svg>`
  );
}
