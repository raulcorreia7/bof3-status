import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { bytes, escapeText, percent } from "../src/model/format.ts";
import { groupKey } from "../src/model/groups.ts";
import { modelFromReport } from "../src/model/report.ts";

const measures = { fuzzy_match_percent: 0 };
const fn = (name: string, size: string, fuzzy?: number) => ({
  name,
  size,
  address: "0",
  ...(fuzzy === undefined ? {} : { fuzzy_match_percent: fuzzy }),
});
const unit = (
  name: string,
  category: string,
  functions: ReturnType<typeof fn>[],
  sdk?: object,
) => ({
  name,
  functions,
  metadata: { source_path: `${name}.c`, progress_categories: [category], ...(sdk ? { sdk } : {}) },
});
const report = {
  categories: ["game", "sdk", "hand-asm"].map((id) => ({ id, measures })),
  units: [
    unit("exe/slus_004_22/main", "game", [
      fn("func_80010000", "16", 100),
      fn("func_80010010", "16", 50),
      fn("func_80010020", "16"),
      fn("func_80010030", "16", 99),
    ]),
    unit("exe/slus_004_22/start", "hand-asm", [
      fn("func_80020000", "8", 100),
      fn("func_80020008", "8", 10),
    ]),
    unit("exe/slus_004_22/psyq_a", "sdk", [fn("func_80030000", "8", 100)], {
      library: "libgpu",
      member: "a",
      linkage: "object",
    }),
    unit("exe/slus_004_22/psyq_b", "sdk", [fn("func_80030008", "8", 100)], {
      library: "libgpu",
      member: "b",
      linkage: "split-assembly",
    }),
    unit("exe/slus_004_22/psyq_c", "sdk", [fn("func_80030010", "8", 100)], {
      library: "libspu",
      member: "c",
      linkage: "matching-c",
    }),
  ],
};

test("a function's status follows its category, match share and SDK linkage", () => {
  const model = modelFromReport(report);
  const status = (name: string) => model.functions.find((f) => f.name === name)?.status;
  assert.deepEqual(
    ["func_80010000", "func_80010010", "func_80010020", "func_80010030"].map(status),
    ["pure", "nonmatching", "open", "nonmatching"],
  );
  assert.deepEqual(["func_80020000", "func_80020008"].map(status), ["asm", "assembly"]);
  assert.deepEqual(["func_80030000", "func_80030008", "func_80030010"].map(status), [
    "object",
    "assembly",
    "pure",
  ]);
});

test("a share is truncated, text is escaped, sizes use binary units", () => {
  assert.equal(percent(999999, 1000000), "99.999");
  assert.equal(percent(12256, 12256), "100.000");
  assert.equal(percent(0, 0), "0.000");
  assert.equal(escapeText(`<a href="x">&</a>`), "&lt;a href=&quot;x&quot;&gt;&amp;&lt;/a&gt;");
  assert.deepEqual([512, 1024, 1536 * 1024].map(bytes), ["512 B", "1.0 KB", "1.5 MB"]);
});

test("an image id selects its part", () => {
  const parts: [string, string][] = [
    ["exe/slus_004_22", "main"],
    ["emi/etc/bate/00", "battle"],
    ["emi/etc/start/09", "system"],
    ["emi/world03/area001/1", "world"],
    ["emi/unknown/00", "other"],
  ];
  assert.deepEqual(parts.map(([id]) => groupKey(id)), parts.map(([, key]) => key));
});

test("mobile layout enforces safe-area viewport, vertical pan, and 44px touch targets", () => {
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const css = readFileSync(new URL("../src/styles/app.css", import.meta.url), "utf8");
  assert.match(html, /viewport-fit=cover/);
  assert.match(css, /touch-action:\s*pan-y/);
  assert.match(css, /min-height:\s*44px/);
  assert.match(css, /overflow-x:\s*clip/);
});
