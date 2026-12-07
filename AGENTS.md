# Agent guide

bof3-status is the progress site of the *Breath of Fire III* decompilation: a Vite and Solid page
over the decompilation's objdiff report. Read [README.md](README.md), then [docs/site.md](docs/site.md)
(file layout, data file, where to change what).

## Changes

- Write only paths granted by the task.
- Keep `data/report.json` as bof3-decomp produces it; never hand-edit it.
- Do not add game data.
- Format with dprint.
- Add only dependencies whose license `npm run licenses` allows.
- Run `make check` (or `npm run check`) before committing.

## Commits

No amends or force-pushes. CI rejects a pull request title or body that breaks the [template](.github/PULL_REQUEST_TEMPLATE.md) or names a tool.

## Writing

Docs, comments, commit messages and pull requests follow the [project standard](https://github.com/raulcorreia7/bof3/blob/main/docs/standard.md#writing): present tense, what and why instead of how, in the game developer's own terms, and Orwell's six rules.
Comments say what, never how: one line, only where a name cannot say it ([standard](https://github.com/raulcorreia7/bof3/blob/main/docs/standard.md#comments)).
