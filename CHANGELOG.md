# Changelog

All notable changes to this fork are recorded here. The fork is based on
`nuejs/nue` at `eb1dead` (2025-10-23).

## Unreleased

### Added

- `nue3 create` now finds the fork's local templates automatically when running
  from a checkout or a `bun link` install.
- Root README, contributing guide, package scripts, and this changelog.

### Fixed

- Windows test cleanup: `test-utils` resolves `test_dir` before removing it,
  because Bun on Windows does not delete paths that start with `./`.
- Stale tests: system-file render length and Bun minifier output assertions.
- CI no longer skips the fork (`github.repository_owner` guard removed) and
  runs test files isolated (`--isolate`) so shared globals such as `document`
  cannot leak between files.
- `nue3` help text and `create` usage now use the `nue3` command name.

### Changed

- `nue3 create` defaults to `tad17/nue2` templates instead of upstream
  `nuejs/nue`.
- Package metadata points at this fork.

## 3.0.0-beta-tad17

### Added

- Browser launch option for `serve` (`--serve`).
- `AGENTS.md` source map and on-demand `.opencode` skills.
- Windows path normalization tests.

### Fixed

- Windows backslash normalization at input boundaries (PR #652 port).
- `.TMP` files and Windows `ENOENT -4058` in `fswatch`.
- Double slash (`//>`) on already self-closing tags in the `nuedom` tokenizer.
- Script quote handling in the compiler.

### Changed

- `nuekit` renamed to `nue3-kit`; binary renamed to `nue3`.

## Upstream baseline

- `eb1dead` — Merge pull request #639 from `nobkd/simpler-version`
  (2025-10-23).
