# Site internals

`data/report.json` is the only input: the `objdiff` report version 2 from `bof3-decomp` ([Publish](../README.md#publish-fresh-progress)). `src/model/report.ts` validates it with `src/model/schema.ts` and builds `Model` (`src/types.ts`). Views read `Model` directly and never import `data/report.json`; `src/model/`, `src/charts/`, and `src/snapshot/` stay framework-free (both enforced by `test/layers.test.ts`).

## Data file

A unit name is `<image>/<source stem>` (`exe/<name>` or `emi/<family>/<archive>/<slot>`). A function counts as matched only at `fuzzy_match_percent` 100; SDK units and hand-written assembly stay out of game-code totals (`src/model/status.ts`, `src/model/groups.ts`).
