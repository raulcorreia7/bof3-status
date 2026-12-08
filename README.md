# bof3-status

[![CI](https://github.com/raulcorreia7/bof3-status/actions/workflows/deploy.yml/badge.svg?branch=main)](https://github.com/raulcorreia7/bof3-status/actions/workflows/deploy.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![C match](https://raulcorreia7.github.io/bof3-status/badge.svg)](https://raulcorreia7.github.io/bof3-status/)

The live progress site for the *Breath of Fire III* PlayStation decompilation:
**<https://raulcorreia7.github.io/bof3-status/>**

`bof3-status` turns the `objdiff` report from
[bof3-decomp](https://github.com/raulcorreia7/bof3-decomp) into an interactive treemap of every
executable and overlay, a searchable function list, and shareable progress graphics (`progress.png`,
`progress.svg`, and `badge.svg`). This repository holds the web app, the image renderer, and a
committed copy of `data/report.json` for local development and pull-request checks.

**No game data is included.** This is a fan project, not affiliated with or endorsed by Capcom.
*Breath of Fire* is Capcom's trademark.

## How it fits in the Breath of Fire III ecosystem

```mermaid
flowchart LR
  decomp["bof3-decomp (CMake + Ninja + objdiff-cli)"] --> report["report.json (progress release asset)"]
  report --> site["bof3-status (Vite + Solid + ECharts)"]
  site --> pages["GitHub Pages (treemap, search, badges, PNG/SVG)"]
```

## How progress is measured

- A function counts as rebuilt in C only when its `objdiff` fuzzy match is 100%, meaning the
  compiled C produces the exact same bytes as the original PlayStation binary.
- A C draft compiles but still differs in bytes. It does not count as rebuilt.
- Totals track both function count and code bytes. PsyQ SDK code and hand-written assembly stay out
  of every game-code progress figure.

See [docs/site.md](docs/site.md#data-file) for the exact report fields and status rules.

## Requirements

| Tool                                               | Version              | Install                                        |
| -------------------------------------------------- | -------------------- | ---------------------------------------------- |
| Git                                                | any                  | Your package manager                           |
| GNU make                                           | any (optional)       | Your package manager                           |
| [Node.js](https://nodejs.org/en/download) with npm | 26 (`.node-version`) | The official installer or your package manager |

## Set up and run locally

From the [bof3 workspace](https://github.com/raulcorreia7/bof3#choose-a-goal), run
`make init-status` and work in `status/`. To clone and run it on its own:

```sh
git clone https://github.com/raulcorreia7/bof3-status.git
cd bof3-status
make setup
npm run dev
```

`npm run dev` starts a local Vite dev server against `data/report.json`. `make build` (or
`npm run build`) writes the production site, `report.json`, `progress.png`, `progress.svg`, and
`badge.svg` into `site/`.

## Test and check

```sh
make check
```

`make check` (alias for `npm run check`) runs the full gate:

1. `dprint check` (formatting)
2. `npm run lint` (`tsc -p .` type check)
3. `npm run licenses` (dependency license check; reviewed exceptions live in `licenses.json`)
4. `npm run build` (Vite build and PNG/SVG snapshot generation)
5. `npm test` (unit tests)

Run `make help` to list all Makefile targets.

## Publish fresh progress

`.github/workflows/deploy.yml` builds and publishes the site on every code push to `main` and on
manual or dispatched runs. A deploy downloads the `report.json` asset from the
[`progress` release](https://github.com/raulcorreia7/bof3-status/releases/tag/progress) when it
exists, or falls back to the committed `data/report.json`.

To publish fresh progress from the [bof3 workspace](https://github.com/raulcorreia7/bof3):

```sh
make publish
```

`make publish` builds the checked-out decompilation with CMake, Ninja, Python, and `objdiff-cli`
(using your disc and matching `bof3-tools`), uploads `decomp/build/report.json` to the `progress`
release with `gh`, and dispatches `deploy.yml`. No clean worktree is required.

Commit an updated `data/report.json` (`npm run report`) whenever the report schema changes so pull
requests test the new shape.

## Documentation and related projects

- [docs/site.md](docs/site.md): page structure, routing, and report format.
- [CONTRIBUTING.md](CONTRIBUTING.md), [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md), and
  [SECURITY.md](SECURITY.md): contribution flow and policies.
- [AGENTS.md](AGENTS.md): guide for coding agents.
- Related: [bof3-decomp](https://github.com/raulcorreia7/bof3-decomp) produces `report.json`, and
  the [bof3 workspace](https://github.com/raulcorreia7/bof3) ties all projects together.

## License

MIT. See [LICENSE](LICENSE). The progress snapshot uses DejaVu Sans, shipped in
[render/fonts/](render/fonts/) under its own license.
