# Contributing

Issues and pull requests are welcome under the [code of conduct](CODE_OF_CONDUCT.md). Ask questions in
[Discussions](https://github.com/raulcorreia7/bof3-status/discussions).

Set up as in the README ([requirements](README.md#requirements), [set up](README.md#set-up)).

## What to change

- The page and the picture: `src/` and `render/`. [docs/site.md](docs/site.md) describes the
  structure.
- The numbers: `data/report.json` is the objdiff report that bof3-decomp produces. Do not edit it by
  hand; `npm run report` updates the committed copy, and
  [docs/develop.md](docs/develop.md#publish-fresh-progress) describes uploading a fresh report to
  the live `progress` release.
- Dependencies: `npm run licenses` allows only the licenses listed in `licenses.json`.

No game data belongs in the repository.

## Submit a change

1. Create a branch and keep the change focused.
2. Run the gate: `npm run check` (format check, type check, license gate, build, tests). CI runs the same
   checks and builds the site.
3. Write the commit subject as `type(scope): subject`, for example `fix(page): label the match bar`.
4. Open a pull request. Describe the behavior and the checks you ran.

Writing rules: short, concrete sentences in the active voice, and no filler. Say what changed and why.

## License

Contributions are under the repository's [MITNC-1.0 license](LICENSE). Do not submit code you
did not write or cannot license.

## Worktrees, branches, and engineering rules

- Work in your own topic branch and Git worktree (`git worktree add ../bof3-status-<topic> -b <topic>`),
  not in a shared checkout of `main` or `enhanced`.
- Retail game fixes belong in `bof3-decomp` `main` via pull request first, then sync through
  `enhanced` into the ports.
- Keep data/site boundaries explicit, components shallow and composable, and modules small and
  cohesive. Model report/schema changes explicitly, use simple domain-facing names without
  unnecessary `Bof3`/`BOF3_` prefixes, and test rendering and links with small deterministic
  checks.
