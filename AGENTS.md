# Agent guide

`bof3-status` is the progress site for the *Breath of Fire III* decompilation. Read
[README.md](README.md) and [docs/site.md](docs/site.md).

## Rules

- Keep `data/report.json` as `bof3-decomp` produces it; never hand-edit it or commit game data,
  retail assets, local paths, or private repository references.
- **One fact per home:** `bof3-status` owns decompilation metrics and charts only. All visual
  previews belong in [bof3-previews](https://github.com/raulcorreia7/bof3-previews).
- **Strict TypeScript only:** Author all web code and scripts in strict TypeScript (zero `.js`,
  `.mjs`, or `.cjs` source files).
- **Zero sprawl (Boy Scout rule):** Reuse `SolidJS`, `ECharts`, Tailwind v4, `zod`,
  `@resvg/resvg-js`, `dprint`, `Makefile`, and `npm` scripts instead of custom chart/SVG code or
  standalone wrappers. Delete dead wrappers, duplicate tests, and unused files when touching an
  area.
- **Shift-left verification:** Turn every escaped data, chart, or layout defect into a permanent
  `test/*.test.ts` regression test. Run `dprint check`, `npm run lint`, `npm test`, and
  `npm run check` before pushing, and report caveats honestly.
- **Prose and commit hygiene:** Omit AI co-author trailers, em dashes, en dashes, and spaced double
  hyphens; use sentence-case headings and present tense. Follow [CONTRIBUTING.md](CONTRIBUTING.md).

## Workspace and branches

- Work in a topic branch and worktree outside `/tmp` (never edit a shared `main` or `enhanced`
  checkout, never put worktrees or build directories under `/tmp`, and set `core.fsmonitor=false`
  per worktree).
- Retail game fixes go to [bof3-decomp](https://github.com/raulcorreia7/bof3-decomp) `main` by pull
  request first, then sync through `enhanced` into the ports.
