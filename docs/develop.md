# Develop and publish

How to check a change and how fresh progress reaches the live site. Set up first as in the
[README](../README.md#set-up).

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

## README preview image

The README preview is `docs/assets/progress-preview.webp`, a 1280 px WebP render of the progress
treemap built from the committed `data/report.json`. Regenerate it after the report or poster
changes:

```sh
make build
cwebp -q 85 -resize 1280 0 site/progress.png -o docs/assets/progress-preview.webp
```

The image contains only repository data; it never reads local files or a live session.

## Release cadence

The `progress` release remains a rolling mutable data channel, not a versioned software release.
For versioned site releases, accumulate user-visible changes and cut substantial releases when a
meaningful batch is ready; avoid one-change minor or patch releases unless urgent (security, data
loss, or a critical regression). Keep versions and changelogs coherent per repository.

## Publish fresh progress

`.github/workflows/deploy.yml` builds and publishes the site on every code push to `main` and on
manual or dispatched runs. A deploy downloads the `report.json` asset from the
[`progress` release](https://github.com/raulcorreia7/bof3-status/releases/tag/progress) when it
exists, or falls back to the committed `data/report.json`.

Keep the `progress` tag name, release title, and `report.json` asset name stable, and do not enable
immutable releases for this repository. Versioned changes to the site itself are recorded in
`CHANGELOG.md` under `Unreleased` until the site adopts versioned releases.

To publish fresh progress, build the report in a [bof3-decomp](https://github.com/raulcorreia7/bof3-decomp)
checkout (your disc and `objdiff-cli` are required), upload it to the `progress` release, and start a
deploy:

```sh
make report    # in bof3-decomp: writes build/report.json
gh release upload progress build/report.json --clobber -R raulcorreia7/bof3-status
gh workflow run deploy.yml -R raulcorreia7/bof3-status
```

The upload replaces the `report.json` asset and `deploy.yml` rebuilds the site from it.

Commit an updated `data/report.json` (`npm run report`) whenever the report schema changes so pull
requests test the new shape.
