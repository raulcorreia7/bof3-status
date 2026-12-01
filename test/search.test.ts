import assert from "node:assert/strict";
import { test } from "node:test";
import { browse } from "../src/model/browse.ts";
import { modelFromReport } from "../src/model/report.ts";
import { HOME } from "../src/model/route.ts";

test("a displayed 0x address finds its function", () => {
  const model = modelFromReport({
    categories: ["game", "sdk", "hand-asm"].map((id) => ({ id, measures: {} })),
    units: [{
      name: "exe/slus_004_22/example",
      functions: [{ name: "func_80100000" }, { name: "DrawPanel@0x80100010" }],
      metadata: { progress_categories: ["game"] },
    }],
  });
  for (const fn of model.functions) {
    assert.ok(fn.addr);
    const found = browse(model, { ...HOME, q: fn.addr });
    assert.deepEqual(found.map(({ id }) => id), [fn.id]);
  }
});
