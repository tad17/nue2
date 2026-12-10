# Changelog

All notable changes to this fork are recorded here. The fork is based on
`nuejs/nue` at `eb1dead` (2025-10-23).

## 3.4.1-tad17

> Detailed release notes: [release-notes/3.4.1-tad17.md](release-notes/3.4.1-tad17.md)

### Fixed

- `renderHTML()` now uses a `<template>` element in browsers. `DocumentFragment`
  is not an `Element`, so assigning `innerHTML` did not parse HTML; client stubs
  and `{{ html }}` rendered empty or wrong. The fake-DOM fallback is unchanged.
- Registered custom elements now render through the native `renderTag()` path
  when no Nue component matches, instead of `renderClientStub()`. This preserves
  attributes, children and browser custom-element upgrade, and avoids a
  `nue="..."` marker. Added `packages/nuedom/test/custom-element.test.js`.

### Changed

- Bumped the patch version to `3.4.1-tad17`.

## 3.4.0-tad17

> Detailed release notes: [release-notes/3.4.0-tad17.md](release-notes/3.4.0-tad17.md)

### Added

- `this.mount()` returns a view handle with `root`, `self`, `update`, `call`,
  and `dispose`; supports `{ reuse, key, transition }` and a target fallback
  for repeated mounts.
- `this.child(name)` returns a mounted view handle by name.
- `this.cleanup(fn)` plus the `onunmount` hook for managed views; `dispose` is
  reserved for handles.
- `this.onResize(fn, target?)` and `this.busy(flag)` component helpers.
- `update(data, { transition: true })` and
  `mount(..., { transition: true })` for view transitions.
- `state.on()` returns an unsubscribe function.
- `state.navigate()`, `state.href()`, and `state.init({ canonical, defaults,
  valid })`; `state.setup()` accepts `defaults` and `history`.
- `site.spa: true` serves `index.html` for extensionless routes in
  `nue3 preview`.
- `<view :is="..." :data="..." transition/>` — a declarative stable mount point
  with in-place updates, lifecycle cleanup, view transitions, and a
  `this.child(name)` handle.
- Keyed lists now move existing DOM nodes instead of recreating them, preserving
  observers, focus, and component state.
- Keyed static components get the managed `<view>` boundary automatically.
- `mounted()` for static children now runs after the parent is inserted.
  `window.__NUE_DEBUG__` enables warnings for re-created static components and
  zero-size mounts.

### Changed

- Page asset resolution now honors the site ignore list, so `@shared/server`
  and skipped test directories no longer leak into SPA page scripts.
- `self.root` is now set in server/fake DOM as well; `mounted()` itself remains
  browser-only. `renderNue()` reads the rendered page from the fake document body.
- `update()` now handles the root element directly in both browser and fake DOM.
- Bumped the minor version to `3.4.0-tad17`.

## 3.3.0-tad17

### Added

- `nue3 create` with no arguments starts an interactive wizard built on
  `@clack/prompts`: project name, template, data layer, design strategy, page
  transitions, and extras.
- The wizard can configure `site.yaml`, scaffold a JSON data server, set a
  backend proxy, enable RSS/sitemap, and initialize git.
- `nue3 create <name>` starts the wizard with the project name prefilled.

### Changed

- Removed the unused `push` command. Deployment remains a roadmap item; there
  is no `nuepush` dependency or CLI stub.
- Bumped the minor version to `3.3.0-tad17`.

## 3.2.0-tad17

### Added

- `nue3 create` now finds the fork's local templates automatically when running
  from a checkout or a `bun link` install, and falls back to this fork's
  templates on GitHub.
- `nue3 create` accepts an explicit project name and `--spa`, `--mpa`,
  `--template`, `--dir`, and `--force` options. Both `nue3 create my-app --spa`
  and Bun-style `nue3 create spa my-app` work.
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
