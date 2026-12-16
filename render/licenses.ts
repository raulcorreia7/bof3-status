import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

if (process.argv.includes("--help") || process.argv.includes("-h")) {
  console.log("Usage: node render/licenses.ts");
  process.exit(0);
}

const policy: { allowed: string[]; packages: Record<string, string> } = JSON.parse(
  readFileSync(fileURLToPath(new URL("../licenses.json", import.meta.url)), "utf8"),
);
const rootPkg: { name?: string; version?: string; license?: string | string[] } = JSON.parse(
  readFileSync(fileURLToPath(new URL("../package.json", import.meta.url)), "utf8"),
);
const lockfile: {
  packages?: Record<string, { version?: string; license?: string | string[] }>;
} = JSON.parse(
  readFileSync(fileURLToPath(new URL("../package-lock.json", import.meta.url)), "utf8"),
);

const refused: string[] = [];
const counts = new Map<string, number>();

function checkEntry(id: string, name: string, licenses?: string | string[]): void {
  const license = [licenses ?? "UNKNOWN"].flat().join(" OR ");
  counts.set(license, (counts.get(license) ?? 0) + 1);
  if (!policy.allowed.includes(license) && policy.packages[name] !== license) {
    refused.push(`${id}: ${license}`);
  }
}

for (const [key, entry] of Object.entries(lockfile.packages ?? {})) {
  if (key === "") {
    const name = rootPkg.name ?? "root";
    const version = rootPkg.version ?? "0.0.0";
    checkEntry(`${name}@${version}`, name, entry.license ?? rootPkg.license);
    continue;
  }
  if (!existsSync(fileURLToPath(new URL(`../${key}`, import.meta.url)))) continue;
  const marker = "node_modules/";
  const idx = key.lastIndexOf(marker);
  const name = idx >= 0 ? key.slice(idx + marker.length) : key;
  const id = `${name}@${entry.version ?? ""}`;
  checkEntry(id, name, entry.license);
}

for (const [license, count] of [...counts].sort()) console.log(`${license}: ${count}`);
if (refused.length > 0) {
  console.error(`Licences not in licenses.json:\n${refused.join("\n")}`);
  process.exit(1);
}
