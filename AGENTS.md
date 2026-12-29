# Agent guide

bof3-status is the progress site for the *Breath of Fire III* decompilation. Read [README.md](README.md) and [docs/site.md](docs/site.md).

- Keep `data/report.json` as `bof3-decomp` produces it; never hand-edit it or add game data.
- Keep `bof3-status` strictly status-only (decompilation progress and charts). All visual previews
  (`Shorts`, `Matrix`, `Tracks`, `<1.5 MB` silent `+faststart` H.264 shorts, shareable URLs, and
  one-click in-game repro snippets) belong in `bof3-previews`.
- Reuse the existing stack (`SolidJS`, `ECharts`, Tailwind v4, `zod`, `@resvg/resvg-js`, `dprint`,
  `Makefile`, and `npm` scripts) instead of custom chart/SVG code or standalone wrappers. Delete dead
  wrappers, duplicate tests, and unused files when touching an area.
- Turn every escaped data, chart, or layout defect into a permanent `test/*.test.ts` regression
  test. Run `npm test`, `npm run lint`, and `npm run check` before committing, and report caveats
  honestly.
- Keep commits and prose free of AI co-author trailers, em/en dashes, spaced double-hyphen
  separators, and private repo or runner names.
- Follow [CONTRIBUTING.md](CONTRIBUTING.md) for commits, writing, and comments.

## Workspace, branches, and mods

- Work in your own topic branch and worktree; never edit a shared `main` or `enhanced` checkout
  as a workspace.
- Retail game fixes go to `bof3-decomp` `main` by pull request first, then sync through
  `enhanced` into the ports.
- Follow [CONTRIBUTING.md](CONTRIBUTING.md) for engineering and site rules.
