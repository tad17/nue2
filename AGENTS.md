# AGENTS.md — Nue fork (`tad17/nue2`)

## Start here

- Fork of `nuejs/nue`; upstream is effectively abandoned, **`master` is authoritative**.
- Checkout root = the directory containing this file, `packages/`, and `package.json`.
- Version: **`3.4.1-tad17`**. CLI bin: **`nue3`**. Bun: **`>= 1.4.4`** for the test scripts.
- Paths in this file and in `.opencode/skills` are relative to the checkout root.
  Do not hardcode drive letters or machine-specific paths.
- Load a skill on demand from `.opencode/skills` when the task matches.

## Current state (2026-12-06)

- `master` is the default branch; the old `fix-windows-paths` work is merged.
- Full suite: `bun install --frozen-lockfile && bun test --isolate`
  → last run **534 pass, 7 skip, 0 fail** (541 tests).
- CI: Ubuntu 22.04, macOS, Windows — all green. Runs were started with
  `workflow_dispatch`; GitHub push events do not currently create runs for this
  fork, so check/enable Actions in the repo settings if that changes.
- Packages have `exports`, `engines`, `files`, fork `repository` metadata, and
  per-package `test` scripts. `npm pack --dry-run` was verified for all.
- Only `nue3-kit` is free on npm; the other package names are taken upstream.
  See `PUBLISHING.md` before publishing.
- `push` command is removed. Deployment is roadmap-only.
- `nue3 create` supports an interactive wizard and non-interactive flags/names.
- Template zips in `packages/templates` were regenerated from their sources.
- Docs/skills use `nue3`/`nue3-kit`; root `README.md` is a regular file, not a symlink.

## What changed on 2026-12-06

- Merged `fix-windows-paths` into `master`; added repo-relative paths.
- Fixed Windows test cleanup (`fs.rm('./test_dir')` is broken in Bun; resolve first).
- Made tests isolated (`--isolate`), enabled CI for the fork, fixed the README
  symlink and stale assertions.
- Added package exports/engines/files, isolated test scripts, template zips,
  README/CONTRIBUTING/PUBLISHING/CHANGELOG.
- Replaced dead `nue` command names with `nue3` in docs and skills.
- Rebuilt `nue3 create`: named projects, `--spa`/`--mpa`/`--template`/`--dir`/`--force`,
  Bun-style `nue3 create spa my-app`, safe temp-dir extraction.
- Added interactive `nue3 create` wizard (`@clack/prompts`): name, title,
  template, data layer/proxy, design strategy, view transitions, sitemap/RSS/git.
  It writes `site.yaml` and can scaffold a JSON server (`server/index.js`,
  `server/data/items.json`).
- Bumped versions: `3.0.0` → `3.1.0` → `3.2.0` → `3.3.0-tad17` → `3.4.0-tad17` → **`3.4.1-tad17`**; dropped `-beta-`.
- Added managed views (`this.mount` handles, cleanup, `onResize`/`busy`,
  update transitions), `<view>`, keyed diff and keyed static boundaries,
  `state.navigate`/`href`/canonical `init`, and `site.spa` preview fallback.
- Removed the unused `push` command and all `nuepush` references.

## What changed on 2026-12-07

- Fixed `renderHTML()` to use `<template>.content`; browser client stubs and
  `{{ html }}` now parse real HTML. The fake-DOM path keeps the old fallback.
- Registered custom elements now render through the native `renderTag()` path
  instead of `renderClientStub()`, preserving attributes, children and browser
  upgrade without a `nue="..."` marker.
- Added `packages/nuedom/test/custom-element.test.js`; full suite is now
  **534 pass, 7 skip, 0 fail** (541 tests).
- Bumped the patch version to `3.4.1-tad17`.

## Architecture

| Directory | Package | Purpose |
| --- | --- | --- |
| `packages/nuedom` | `nuedom` | HTML-first DOM compiler/runtime |
| `packages/nuekit` | `nue3-kit` (bin `nue3`) | Build, server, HMR, CLI |
| `packages/nuemark` | `nuemark` | Markdown/content |
| `packages/nueglow` | `nue-glow` | Syntax highlighter |
| `packages/nueserver` | `nue-edgeserver` | HTTP server/router |
| `packages/nuestate` | `nuestate` | URL-first state |
| `packages/nueyaml` | `nueyaml` | YAML parser |
| `packages/templates` | — | `minimal`, `blog`, `spa`, `full` starters |
| `packages/www` | — | Website/docs |

`nue3 create` uses local zips when run from a checkout/`bun link`, otherwise the
fork's GitHub templates. Never use the upstream template URL.

## Commands

```sh
bun install --frozen-lockfile
bun test --isolate
bun test --isolate packages/nuekit/test

bun packages/nuekit/src/cli.js          # serve current directory
bun packages/nuekit/src/cli.js build
bun packages/nuekit/src/cli.js preview

cd packages/nuekit && bun link         # global nue3
nue3 -v                                 # nue3 3.4.1-tad17 • Bun ...
```

Create:

```sh
nue3 create                    # interactive wizard
nue3 create my-app --spa
nue3 create my-site --mpa
nue3 create my-app --template full
nue3 create spa my-app         # Bun-style
```

`--mpa` maps to the `blog` template. `--force` overwrites an existing project.

## Invariants — do not regress

- Nue is DOM-first, not VDOM-first: no refs, hooks, `nextTick`, virtual DOM, or
  React/Vue/Svelte lifecycle.
- Windows path normalization, self-closing `/>` handling, and `fswatch`
  `.TMP`/`ENOENT -4058` handling are already fixed — add a test instead of
  reapplying old patches.
- Verify behavior against this repo's source; old Nue 2.x notes may be stale.
- Use repo-relative paths in docs and skills.
- Keep tests isolated and run from the repo root.

## Known caveats

- Interactive `nue3 create` needs a TTY; in pipes/CI it exits with an error.
- The wizard's "database" is local JSON models, not a production database;
  use the proxy option for an existing backend.
- On Windows, Bun does not delete `./`-prefixed paths reliably; use `resolve()`.
- `nue3 push` is not a command; it exits with `Unknown command: push`.
- npm publication is blocked for everything except `nue3-kit` (see `PUBLISHING.md`).

## Git and context

- `origin` = `tad17/nue2`, `upstream` = `nuejs/nue`. Branch bugfixes from `master`.
- Reference apps: `../full` (MPA + admin/login/contact) and `../spa` (SPA).
- Deeper skills: `nue2-new-project`, `nue2-framework`, `nue2-patterns`,
  `nue-internals`, `nuekit-build`.
