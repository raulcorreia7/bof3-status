import { percent, round, share } from "../model/format.ts";
import type { Model } from "../types.ts";

export const FONT = "'DejaVu Sans', Verdana, Arial, sans-serif";
export const BADGE_LABEL = "C match";

export function textWidth(text: string, size: number): number {
  let em = 0;
  for (const c of text) {
    em += c === " "
      ? 0.32
      : /[il.,:;'|!]/.test(c)
      ? 0.3
      : /[mwMW]/.test(c)
      ? 0.92
      : /[A-Z0-9_@%]/.test(c)
      ? 0.7
      : 0.6;
  }
  return em * size;
}

export function badge(model: Model): string {
  const { exact, functions } = model.code;
  const value = `${percent(exact, functions, 3)}%`;
  const [kw, vw] = [textWidth(BADGE_LABEL, 11) + 14, textWidth(value, 11) + 14];
  const high = share(exact, functions);
  const color = high >= 66 ? "#2ea043" : high >= 33 ? "#d29922" : "#b3402f";
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${round(kw + vw)}" height="20"`
    + ` role="img" aria-label="${BADGE_LABEL}: ${value}" font-family="${FONT}" font-size="11">`
    + `<rect width="${round(kw)}" height="20" fill="#555"/>`
    + `<rect x="${round(kw)}" width="${round(vw)}" height="20" fill="${color}"/>`
    + `<g fill="#fff" text-anchor="middle"><text x="${round(kw / 2)}" y="14">${BADGE_LABEL}</text>`
    + `<text x="${round(kw + vw / 2)}" y="14">${value}</text></g></svg>`
  );
}
