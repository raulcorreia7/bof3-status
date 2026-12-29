# Agent guide

bof3-status is the progress site for the *Breath of Fire III* decompilation. Read [README.md](README.md) and [docs/site.md](docs/site.md).

- Keep `data/report.json` as `bof3-decomp` produces it; never hand-edit it or add game data.
- Run `make check` before committing.
- Follow [CONTRIBUTING.md](CONTRIBUTING.md) for commits, writing, and comments.

## Visual previews (`/previews/`)

- Multi-page entry: `previews/index.html` and `src/previews/`.
- Static preview bundles live under `public/previews/` and are copied into `site/previews/` at build
  time (never copy raw disc blobs, copyrighted ROM assets, or `.zip` mod packs).
- `public/previews/catalog.json` (`schema: 1`) registers all preview tracks (`kind: "manifest"` or
  `kind: "viewer"`). Adding a new track such as `lighting-shadows`, `radiance-bleed`,
  `camera-interp`, `modern-font`, `spell-vfx`, `mods-ui`, or `dev-room` requires dropping its folder
  under `public/previews/<track>/` and adding one entry to `public/previews/catalog.json`.
- Frozen `schema: 1` `manifest.json` contract for tracks:
  `{ schema: 1, track, title, base_commit?, commit?, entries: [{ id, title, category, scene?, preset?, settings?, before?, after?, before_label?, after_label?, zoom?, clip?, poster?, metrics? }] }`.
  `zoom` accepts either a relative WebP path string or `{ x, y, scale?, label? }`.
- Wave multi-variant manifests (`{ schema: 1, wave, labels, pairs, scenes[] }`) are also supported
  directly by `src/previews/model.ts`.

## Workspace, branches, and mods

- Work in your own topic branch and worktree; never edit a shared `main` or `enhanced` checkout
  as a workspace.
- Retail game fixes go to `bof3-decomp` `main` by pull request first, then sync through
  `enhanced` into the ports.
- Follow [CONTRIBUTING.md](CONTRIBUTING.md) for engineering and site rules.
