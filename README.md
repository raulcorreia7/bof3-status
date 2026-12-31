# bof3-status

[![CI](https://github.com/raulcorreia7/bof3-status/actions/workflows/deploy.yml/badge.svg?branch=main)](https://github.com/raulcorreia7/bof3-status/actions/workflows/deploy.yml)
[![License: MITNC-1.0](https://img.shields.io/badge/license-MITNC--1.0-blue.svg)](LICENSE)
[![C match](https://raulcorreia7.github.io/bof3-status/badge.svg)](https://raulcorreia7.github.io/bof3-status/)

**BOF3 projects:** [Decompilation](https://github.com/raulcorreia7/bof3-decomp) · [Classic](https://github.com/raulcorreia7/bof3-classic) · [Enhanced](https://github.com/raulcorreia7/bof3-enhanced) · [Downloads](https://github.com/raulcorreia7/bof3-downloads)
[Tools](https://github.com/raulcorreia7/bof3-tools) · [Player](https://github.com/raulcorreia7/bof3-player) · [Studio](https://github.com/raulcorreia7/bof3-studio) · [Mod packs](https://github.com/raulcorreia7/bof3-modpacks) · [Mod releases](https://github.com/raulcorreia7/bof3-mods) · [OpenBOF](https://github.com/raulcorreia7/openbof3) · [Wiki](https://github.com/raulcorreia7/bof3-wiki) · [Status](https://github.com/raulcorreia7/bof3-status) · [Previews](https://raulcorreia7.github.io/bof3-previews/)

The live progress site for the *Breath of Fire III* PlayStation decompilation:
**<https://raulcorreia7.github.io/bof3-status/>**

Fan project, not affiliated with or endorsed by Capcom. *Breath of Fire* is Capcom's trademark. No
game data is included.

[![Breath of Fire III decompilation progress treemap](docs/assets/progress-preview.webp)](https://raulcorreia7.github.io/bof3-status/)

## Gamers and modders

Open the [live site](https://raulcorreia7.github.io/bof3-status/) to see how much of the game is
rebuilt in C: a treemap of every executable and overlay, a searchable function list, and shareable
progress pictures (`progress.png`, `progress.svg`, `badge.svg`). Nothing here needs a disc.

A function counts as rebuilt only when its compiled C produces the exact bytes of the original
PlayStation code (a 100% `objdiff` match). PsyQ SDK code and hand-written assembly stay out of every
figure. [Site internals](docs/site.md#data-file) gives the exact rules.

## Developers

This repository holds the web app (Vite + Solid + ECharts), the image renderer, and a committed copy
of `data/report.json`, the `objdiff` report from
[bof3-decomp](https://github.com/raulcorreia7/bof3-decomp).

```mermaid
flowchart LR
  decomp["bof3-decomp (CMake + Ninja + objdiff-cli)"] --> report["report.json (progress release asset)"]
  report --> site["bof3-status (Vite + Solid + ECharts)"]
  site --> pages["GitHub Pages (treemap, search, badges, PNG/SVG)"]
```

### Requirements

| Tool                                               | Version              | Install                                        |
| -------------------------------------------------- | -------------------- | ---------------------------------------------- |
| Git                                                | any                  | Your package manager                           |
| GNU make                                           | any (optional)       | Your package manager                           |
| [Node.js](https://nodejs.org/en/download) with npm | 26 (`.node-version`) | The official installer or your package manager |

### Set up

```sh
git clone https://github.com/raulcorreia7/bof3-status.git
cd bof3-status
make setup     # install the locked npm dependencies
npm run dev    # local dev server against data/report.json
make check     # format, type check, licenses, build, tests
```

`make build` writes the site and the pictures into `site/`.

## Docs

- [Develop and publish](docs/develop.md): what does `make check` run, and how does fresh progress
  reach the site?
- [Site internals](docs/site.md): how are the pages built, and what does the report contain?
- [CONTRIBUTING.md](CONTRIBUTING.md): what to change and how to submit it.
- [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) and [SECURITY.md](SECURITY.md): policies.
- [AGENTS.md](AGENTS.md): rules for a coding agent.

## Provenance

This project and the underlying [bof3-decomp](https://github.com/raulcorreia7/bof3-decomp)
decompilation started over from a clean slate and contain no code from `loopyd`. Earlier work by
`loopyd` prior to that restart was limited in scope, consisting mainly of an EMI extractor
(`emi-ex`) alongside early code that required continuous cleanup and removal rather than being
carried forward.

Separately, [loopyd/bof3-decompilation](https://github.com/loopyd/bof3-decompilation) is an
unauthorized external project published from a snapshot of private `rebof3-simple` work (its
earliest 324 commits from April to July 2026 are authored by `raulcorreia7`) without permission. A
pull request to remove that private infrastructure
([loopyd/bof3-decompilation#2](https://github.com/loopyd/bof3-decompilation/pull/2)) was closed
without being merged. That repository is unaffiliated with this project.

## License

MITNC-1.0. See [LICENSE](LICENSE). The progress snapshot uses DejaVu Sans, shipped in
[render/fonts/](render/fonts/) under its own license.
