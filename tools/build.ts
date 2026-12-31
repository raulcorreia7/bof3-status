// Clears site/ once and runs the Vite app build and static snapshot renderer in parallel.
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

type OutputChunk = [stream: "stdout" | "stderr", chunk: Buffer];

interface BuildTask {
  name: string;
  command: string;
  args: string[];
}

interface BuildResult {
  name: string;
  code: number;
  signal: NodeJS.Signals | null;
  output: OutputChunk[];
}

const root = fileURLToPath(new URL("..", import.meta.url));
const siteDir = join(root, "site");
const localBin = (name: string): string => {
  const file = join(
    root,
    "node_modules",
    ".bin",
    process.platform === "win32" ? `${name}.cmd` : name,
  );
  return existsSync(file) ? file : name;
};

rmSync(siteDir, { recursive: true, force: true });
mkdirSync(siteDir, { recursive: true });

const tasks: BuildTask[] = [
  { name: "vite", command: localBin("vite"), args: ["build", "--emptyOutDir", "false"] },
  { name: "snapshot", command: process.execPath, args: ["render/snapshot.ts", "site"] },
];

const run = (task: BuildTask): Promise<BuildResult> =>
  new Promise((resolve) => {
    const output: OutputChunk[] = [];
    let settled = false;
    const finish = (code: number, signal: NodeJS.Signals | null = null): void => {
      if (settled) return;
      settled = true;
      resolve({ name: task.name, code, signal, output });
    };
    const child = spawn(task.command, task.args, { cwd: root, env: process.env });
    child.stdout.on("data", (chunk: Buffer) => output.push(["stdout", chunk]));
    child.stderr.on("data", (chunk: Buffer) => output.push(["stderr", chunk]));
    child.on("error", (error: Error) => {
      output.push(["stderr", Buffer.from(`${error.message}\n`)]);
      finish(1);
    });
    child.on("close", (code, signal) => finish(code ?? (signal ? 1 : 0), signal));
  });

const results = await Promise.all(tasks.map(run));

let exitCode = 0;
for (const result of results) {
  for (const [stream, chunk] of result.output) {
    (stream === "stderr" ? process.stderr : process.stdout).write(chunk);
  }
  if (result.code !== 0 && exitCode === 0) exitCode = result.code;
}

if (exitCode !== 0) process.exitCode = exitCode;
