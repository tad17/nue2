# Changelog

All notable changes to this fork are recorded here. The fork is based on
`nuejs/nue` at `eb1dead` (2025-10-23).

## 3.3.0-tad17

### Added

- `nue3 create` with no arguments starts an interactive wizard built on
  `@clack/prompts`: project name, template, data layer, design strategy, page
  transitions, and extras.
- The wizard can configure `site.yaml`, scaffold a JSON data server, set a
  backend proxy, enable RSS/sitemap, and initialize git.
- `nue3 create <name>` starts the wizard with the project name prefilled.

## 3.2.0-tad17

### Added

- `nue3 create` now finds the fork's local templates automatically when running
  from a checkout or a `bun link` install, and falls back to this fork's
  templates on GitHub.
- `nue3 create` accepts an explicit project name and `--spa`, `--mpa`,
  `--template`, `--dir`, and `--force` options. Both `nue3 create my-app --spa`
  and Bun-style `nue3 create spa my-app` work.
- `nue3 create` with no arguments starts an interactive wizard
  (`@clack/prompts`) that collects the project type, data layer, design
  strategy, page transitions, and extras, then writes `site.yaml`.
- `nue3 create` extracts through a temp directory, so the project directory can
  have any name/path and is not tied to the template name.
- Root README, contributing guide, package scripts, and this changelog.
- Per-package `test` scripts using Bun's isolated test runner.
- `exports`, `bugs`, `engines`, and explicit `files` entries for every package,
  plus fixed extensionless `main` fields in `nue-edgeserver` and `nueyaml`.
- Regenerated `packages/templates/*.zip` from their source directories.
- `PUBLISHING.md` with the npm name status and release checklist.

### Fixed

- Windows test cleanup: `test-utils` resolves `test_dir` before removing it,
  because Bun on Windows does not delete paths that start with `./`.
- Stale tests: system-file render length and Bun minifier output assertions.
- CI no longer skips the fork (`github.repository_owner` guard removed) and
  runs test files isolated (`--isolate`) so shared globals such as `document`
  cannot leak between files.
- `nue3` help text and `create` usage now use the `nue3` command name.
- Root `README.md` is stored as a regular file, not a symlink that broke
  macOS checkouts.
- `nue3 push` no longer imports the unpublished `nuepush` package; it exits
  with a clear "not available yet" message.

### Changed

- Bumped the minor version to `3.2.0-tad17` so CLI output distinguishes
  this fork's releases.
- Dropped the `-beta-` marker from fork versions; the `-tad17` suffix remains
  the fork identifier.
- Documentation and skill command examples use `nue3` and install `nue3-kit`.
- Package metadata points at this fork.

## 3.0.0-tad17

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
