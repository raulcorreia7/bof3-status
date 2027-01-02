# Agent guide

## Repo scope, ownership, and entry points

- `bof3-status` is the progress site for the *Breath of Fire III* decompilation. It owns
  decompilation metrics and charts only; visual previews and galleries belong in
  [bof3-previews](https://github.com/raulcorreia7/bof3-previews), never here.
- Read [README.md](README.md), [CONTRIBUTING.md](CONTRIBUTING.md), and
  [docs/site.md](docs/site.md) before changing data, charts, or layout.
- `data/report.json` is generated from
  [bof3-decomp](https://github.com/raulcorreia7/bof3-decomp); never hand-edit it. Keep
  committed snapshots and generated site assets consistent with the source report.
- Entry points: `make setup`, `make dev`, `make build`, `make test`, `make lint`, and
  `make check`. `make check` runs `dprint`, `tsc`, license checks, `npm run build`, and
  the unit tests.
- Stack: SolidJS, ECharts, Tailwind v4, `zod`, `@resvg/resvg-js`, `dprint`, and `npm`
  scripts.

## Engineering and craft rules

- Fix root causes instead of adding workarounds, shims, or derived snapshots that are
  not produced by the pipeline; leave zero debt, slop, or duplication in touched areas.
- Design shallow interfaces over deep implementations. Keep functions and components
  cohesive and small, target CCN `<= 15`, and never exceed 25.
- **Physics-limit engineering on hot paths:** compute hardware floors (memory bandwidth,
  cycles per frame, core scaling, p99 latency) before optimizing; reject caches, timeouts,
  limits, and caps as crutches until the underlying code is fast; keep only paired measured
  wins.
- Ablate aggressively: enforce `ripwire --quality-delta` 0 gating and `ripwire --dead-code` 0
  without waivers, `ast-grep` structural invariants, and continuous deletion of dead code,
  redundant scripts or wrappers, duplicate tests, and low-value or tautological checks. Keep
  tests lean, deterministic, behavioral, and tied to real gates.
- Author all web code and scripts in strict TypeScript (zero `.js`, `.mjs`, or `.cjs`
  source files) and reuse SolidJS, ECharts, Tailwind v4, `zod`, `@resvg/resvg-js`,
  `dprint`, and `Makefile`/`npm` scripts instead of custom chart or SVG wrappers.
- Prefer native tools (`rg`, `fd`, `ast-grep`, `dprint`, `tsc`, `npm`) and explicit CLI
  flags or Make variables over new environment variables when adding configuration.
- Turn every escaped data, chart, or layout defect into a permanent `test/*.test.ts`
  regression test. Keep modules single-responsibility and data-driven from
  `data/report.json` with privacy-safe output.
- Keep prose present tense with sentence-case headings, one fact per home, and no
  changelog or last-updated sections.

## Previewing changes and PR previews

- Chart, progress, or visual layout changes that need before/after proof use the shared
  [bof3-previews](https://github.com/raulcorreia7/bof3-previews) workbench, never
  `bof3-status`.
- Add media under `public/previews/` and declare tracks in `public/previews/site.json`
  and `public/previews/catalog.json` (`schema: 1`, `share.summary`, `share.og`, and
  declarative `repro` steps). Preview changes are pure data with zero code edits to the
  workbench.
- In `bof3-previews`, run `make preview` for the local gallery and
  `make preview-pr PR=<N>` to inspect a pull request bundle. Link the live track and
  reproduction steps in the pull request.
- Preview MP4s are 6-12 second full-arc clips at `>= 1280x720`: Before lead-in, During
  effect and impact, then After with reaction and settle, `<= 8 MB`, `+faststart`
  H.264/AAC with real `--audio-out` audio.
- Keep retail game data, local paths, and private repository or runner names out of
  previews, docs, and commits.

## Worktrees, gates, privacy, and commits

- Work in a topic branch and worktree outside `/tmp` (`git worktree add
  ../bof3-status-<topic> -b <topic>`), set `core.fsmonitor=false`, and never edit shared
  `main` or `enhanced` checkouts as a workspace.
- Shift left with the narrowest local gates: `dprint check`, `npm run lint`, `npm test`,
  and `npm run check` before pushing; report caveats honestly and keep CI aligned with
  `make check`.
- Group related edits into one consolidated pull request. Use independent visual and adversarial QA.
- Public privacy boundary: never commit or name game data, retail assets, local
  filesystem paths, home directories, retail disc paths, or private repositories and
  runner names.
- Author commits naturally as the repository owner. Use no AI co-author trailers, no em
  or en dashes, and no spaced double-hyphen separators. Never amend, force-push, or
  rewrite history.
