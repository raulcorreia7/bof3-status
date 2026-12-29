# Changelog

All notable changes to the progress site are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/2.0.0/), and release versions follow
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

The `progress` release is a rolling mutable data channel for `report.json`, not a versioned
software release.

## [Unreleased]

### Added

- Added the shared git-cliff configuration and changelog baseline.

### Changed

- Documented the rolling `progress` release and its stable tag/asset contract.
- Removed the links to the private workspace from `README.md`, `AGENTS.md`, `CONTRIBUTING.md` and
  `docs/develop.md`. Setup now starts from a plain clone, and publishing fresh progress uses
  `make report` in `bof3-decomp` plus `gh`.
- Removed a duplicated `progress` release paragraph from `docs/develop.md`.
