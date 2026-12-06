import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { test } from "node:test";

test("the README Commands table names the targets of make help", () => {
  assert.doesNotThrow(() => execFileSync("scripts/check-commands.sh", { stdio: "pipe" }));
});
