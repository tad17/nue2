# AGENTS.md — Nue fork (tad17/nue2)

## What this repo is

Fork of `nuejs/nue`, maintained as `tad17/nue2`. Bun monorepo (`packages/*`):

| Directory | Package |
| --- | --- |
| `packages/nuedom` | `nuedom` — HTML-first DOM compiler/runtime |
| `packages/nuekit` | `nue3-kit` (bin `nue3`) — build/server/HMR |
| `packages/nuemark` | `nuemark` — Markdown/content |
| `packages/nueglow` | `nue-glow` — syntax highlighter |
| `packages/nueserver` | `nue-edgeserver` — HTTP server/router |
| `packages/nuestate` | `nuestate` |
| `packages/nueyaml` | `nueyaml` |

Upstream `nuejs/nue` is effectively abandoned; this fork is authoritative. `nue3 create`
defaults to the upstream template URL — always pass the fork's local `packages/templates`
directory (see the `nue2-new-project` skill).

Current branch: `master` (the former `fix-windows-paths` work was merged into it). Package metadata currently says
`nue3-kit 3.1.0-beta-tad17`; older notes about Nue 2.x may be stale. Verify the source.

## Mental model

Nue is DOM-first, not VDOM-first. Treat it as Nue, not Vue/React/Svelte: no refs, hooks,
slots/emit, nextTick, or virtual DOM. Do not introduce a VDOM or a React/Vue-style lifecycle.

## Run and verify

Run from the repo root; the CLI uses the current directory as the site root.

```sh
bun packages/nuekit/src/cli.js          # serve (default command)
bun packages/nuekit/src/cli.js build    # production build
bun packages/nuekit/src/cli.js preview  # preview build
bun packages/nuekit/src/cli.js --help
```

- Install this source globally: `cd packages/nuekit && bun link`, then `nue3`.
- Verify the fork: `nue3 -v` should print `3.1.0-beta-tad17`. A global `nue` may be the
  abandoned 2.x install (`2.1.1-beta.3`) and will not have newer options such as `--serve`.
- Tests: `bun install && bun test --isolate`. Focused: `bun test --isolate packages/<pkg>/test`.
  Each package also has `bun run test` (isolated). Bun `>= 1.4.4` is required for
  the root test scripts.

## Already fixed in this fork — do not "fix" again

- **Windows paths (PR #652):** backslashes normalized to `/` at input boundaries across
  `packages/nuekit/src/`.
- **Self-closing tags:** `packages/nuedom/src/compiler/tokenizer.js` → `toSelfClosing` returns
  tags ending in `/>` unchanged.
- **Far Manager `.TMP` + Windows ENOENT (`-4058`):** `packages/nuekit/src/tools/fswatch.js`
  → `isEditorBackup` and the catch block.

## Answer rules

- Use real Nue mechanisms; never invent APIs or Vue/React patterns.
- Verify this repo's source before asserting behavior; the repo wins over old dumps.
- Prefer flat DOM, standard browser APIs, and Web Components where they fit.
- Do not recommend Web Awesome by default.
- Propose the smallest existing mechanism; check tests and call sites before changing behavior.

## Git

- `upstream` = `nuejs/nue`, `origin` = `tad17/nue2`.
- Branch bugfixes from `master`.

## Reference apps

- `../full` — MPA content site + DHTML admin/login/contact + server API.
- `../spa` — client-side SPA with `state` routing and JSON-backed server.
- Paths are relative to the checkout root.

## Deeper context (load on demand)

- `nue2-new-project` — bootstrap a new site/app from the fork's local templates.
- `nue-internals` — nuedom tokenizer/AST/render/diff/fake DOM and Web Components interop.
- `nuekit-build` — build/server/HMR, asset components, browser mount, fork ops, local dev.
- `nue2-patterns` — app idioms from `full` and `spa`: directives, components, `state`
  router/storage, server routes/models, Nuemark, and Vue/Svelte/React/REST contrasts.
- `nue2-framework` — condensed official docs: toolchain, CLI, `site.yaml`/`app.yaml`,
  build/HMR, CSS/JS/SVG rules, Nueyaml/Nueglow, and docs-vs-fork drift.
