// Runs the check steps that do not write the same output concurrently, then reports each step in
// declaration order so failures stay readable and the exit code matches the first failure.
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const localBin = (name) => {
  const file = join(root, "node_modules", ".bin", process.platform === "win32" ? `${name}.cmd` : name);
  return existsSync(file) ? file : name;
};

const steps = [
  { name: "format", commands: [[localBin("dprint"), ["check"]]] },
  { name: "lint", commands: [[localBin("tsc"), ["-p", "."]]] },
  { name: "licenses", commands: [[process.execPath, ["render/licenses.ts"]]] },
  {
    name: "build",
    commands: [
      [localBin("vite"), ["build"]],
      [process.execPath, ["render/snapshot.ts", "site"]],
    ],
  },
  { name: "test", commands: [[process.execPath, ["--test", "test/*.test.ts"]]] },
];

const run = (command, args, write) =>
  new Promise((resolve) => {
    let settled = false;
    const finish = (result) => {
      if (settled) return;
      settled = true;
      resolve(result);
    };
    const child = spawn(command, args, { cwd: root, env: process.env });
    child.stdout.on("data", (chunk) => write("stdout", chunk));
    child.stderr.on("data", (chunk) => write("stderr", chunk));
    child.on("error", (error) => {
      write("stderr", Buffer.from(`${error.message}\n`));
      finish({ code: 1 });
    });
    child.on("close", (code, signal) => finish({ code: code ?? (signal ? 1 : 0), signal }));
  });

const runStep = async (step) => {
  const output = [];
  const write = (stream, chunk) => output.push([stream, chunk]);
  let code = 0;
  let signal = null;
  for (const [command, args] of step.commands) {
    const result = await run(command, args, write);
    code = result.code;
    signal = result.signal ?? null;
    if (code !== 0) break;
  }
  return { code, signal, output };
};

console.log(`check: ${steps.map(({ name }) => name).join(", ")} in parallel`);
const results = await Promise.all(steps.map(runStep));

const failures = [];
for (const [index, step] of steps.entries()) {
  const result = results[index];
  const status = result.code === 0 ? "ok" : `failed (${result.signal ?? result.code})`;
  process.stdout.write(`\n== ${step.name}: ${status} ==\n`);
  for (const [stream, chunk] of result.output) {
    (stream === "stderr" ? process.stderr : process.stdout).write(chunk);
  }
  if (result.code !== 0) failures.push({ name: step.name, code: result.code });
}

if (failures.length > 0) {
  process.stderr.write(`\ncheck failed: ${failures.map(({ name }) => name).join(", ")}\n`);
  process.exitCode = failures[0].code;
}
