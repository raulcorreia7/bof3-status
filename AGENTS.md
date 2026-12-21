# Agent guide

bof3-status is the progress site for the *Breath of Fire III* decompilation. Read [README.md](README.md) and [docs/site.md](docs/site.md).

- Keep `data/report.json` as `bof3-decomp` produces it; never hand-edit it or add game data.
- Run `make check` before committing.
- Follow the [project standard](https://github.com/raulcorreia7/bof3/blob/main/docs/standard.md) for commits, writing, and comments.

## Workspace, branches, and mods

- Work in your own topic branch and worktree; never edit a shared `main` or `enhanced` checkout
  as a workspace.
- Retail game fixes go to `bof3-decomp` `main` by pull request first, then sync through
  `enhanced` into the ports.
- Follow [CONTRIBUTING.md](CONTRIBUTING.md) for engineering and site rules.
