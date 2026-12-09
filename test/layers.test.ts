import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

const ROOT = new URL("../src/", import.meta.url).pathname;
const IMPORT_RE = /\b(?:import|export)\b[^"']*["']([^"']+)["']/g;

function importsIn(dir: string): { file: string; spec: string }[] {
  const out: { file: string; spec: string }[] = [];
  for (const name of readdirSync(join(ROOT, dir))) {
    if (!/\.[mc]?[jt]sx?$/.test(name)) continue;
    const text = readFileSync(join(ROOT, dir, name), "utf8");
    for (const match of text.matchAll(IMPORT_RE)) {
      if (match[1]) out.push({ file: `${dir}/${name}`, spec: match[1] });
    }
  }
  return out;
}

test("pure layers do not import solid-js", () => {
  for (const dir of ["model", "charts", "snapshot"]) {
    for (const { file, spec } of importsIn(dir)) {
      assert.ok(
        spec !== "solid-js" && !spec.startsWith("solid-js/"),
        `${file} must not import ${spec}`,
      );
    }
  }
});

test("views do not import data/report.json", () => {
  for (const { file, spec } of importsIn("views")) {
    assert.ok(
      !spec.endsWith("data/report.json") && !spec.endsWith("/report.json"),
      `${file} must not import ${spec}`,
    );
  }
});
