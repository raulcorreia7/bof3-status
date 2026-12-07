import assert from "node:assert/strict";
import { test } from "node:test";
import { formatHash, parseHash } from "../src/model/route.ts";

test("the selected function survives the URL", () => {
  const hash =
    "#fn/emi%2Fetc%2Fcommu02%2F08%2F794?f=emi%2Fetc%2Fcommu02%2F08%2F794%23func_801D3568";
  const route = parseHash(hash);
  assert.equal(route.f, "emi/etc/commu02/08/794#func_801D3568");
  assert.equal(formatHash(route), hash);
});
