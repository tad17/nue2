---
name: Nue build pipeline
description: Nue build, server, and HMR pipeline in nuekit — asset parsing, component discovery, renderHTML/renderDHTML, browser mount, file watching, and this fork's Windows/Far Manager fixes. Use for page builds, HMR, asset components, CLI usage, or local development.
---

# Nue build pipeline (nuekit)

Current package: `packages/nuekit`, published as `nue3-kit`, bin `nue3`, version
`3.1.0-beta-tad17`. Older notes describe `nuekit 2.1.1-beta.3` and a global `nue`
command — that may be a stale install, not this source tree.

## Page pipeline

```text
nuekit
  -> asset.parse()
  -> compiler/parser
  -> asset.components()
  -> createWrapper(...)
  -> renderNue(root, { ..., deps: comps })
  -> renderPage(...)
```

DHTML:

```text
renderDHTML(asset)
  -> parse()
  -> components(true)
  -> createWrapper()
  -> server-side wrapper/content
  -> renderPage()
  -> compileNue(...)
```

Important files: `packages/nuekit/src/render/*.js`, `packages/nuekit/client/mount.js`.
Build-time rendering and browser-side mounting are separate; check a rendering change in
both.

## Component discovery and `opts.deps`

`asset.components()` scans HTML assets and collects component libraries. It distinguishes
libraries from DHTML documents via parsed metadata/doctype; a library is not just "any HTML
file".

Browser libraries arrive via:

```html
<meta name="libs" content="...">
```

`mount.js` dynamically imports `/<path>.js`; modules may expose `{ lib }`, and those AST
entries become `deps`. `opts.deps` is the central runtime component registry.

## Browser mount

`packages/nuekit/client/mount.js`:

- `mountAll()` finds `document.querySelectorAll('[nue]')`;
- imports component libraries from `meta[name=libs]`;
- calls Nue `mount()` only when a dependency matches `name`:

```js
deps.find(a => [a.is, a.tag].includes(name))
```

An unknown custom element with no matching Nue dep is left alone, which is useful for Web
Components (see the `nue-internals` skill).

## Fork fixes (already applied — do not "re-fix")

### Windows path normalization (PR #652)

- Mixed `\` and `/` broke builds/HMR on Windows.
- Normalizes backslashes to forward slashes at input boundaries.
- Scattered across `packages/nuekit/src/`.

### Self-closing tags

- `<link ... />` was turned into `<link ... //>`, breaking attribute parsing.
- Fix in `packages/nuedom/src/compiler/tokenizer.js`:

```js
function toSelfClosing(tag) {
  if (tag.endsWith('/>')) return tag // added
  let name = tag.slice(1, -1)
  const i = name.indexOf(' ')
  if (i > 0) name = name.slice(0, i)
  return SELF_CLOSING.includes(name) ? tag.slice(0, -1) + '/>' : tag
}
```

### Far Manager temp files / Windows ENOENT

- Atomic saves create `index.md~RF4f503eb.TMP`; the watcher tried to read them, hit ENOENT
  (`-4058` on Windows), and spammed errors.
- Fix in `packages/nuekit/src/tools/fswatch.js`:

```js
export function isEditorBackup(path) {
  const lower = path.toLowerCase()
  return lower.endsWith('~') || lower.endsWith('.bck')
    || lower.endsWith('.tmp') || lower.includes('.tmp.')
}

// in catch:
if (error.code === 'ENOENT' || error.errno === -2 || error.errno === -4058) {
  if (onremove) await onremove(path)
} else {
  console.error('fswatch error:', error)
}
```

New ignore rules (`.swp`, `.bak`, etc.) belong in `isEditorBackup` or the `ignore` array.

## Local dev and tests

Run from the repo root; the CLI uses the current directory as the site root:

```sh
bun packages/nuekit/src/cli.js          # serve (default command)
bun packages/nuekit/src/cli.js build    # production build
bun packages/nuekit/src/cli.js preview  # preview build
bun packages/nuekit/src/cli.js --help
```

Install this source globally (bin name comes from `package.json`):

```sh
cd packages/nuekit
bun link
nue3 --version
```

Do not trust a globally installed `nue` - it may be an older release.

Tests, as CI does:

```sh
bun install
bun test
```

Focused package tests:

```sh
bun test packages/nuedom/test
bun test packages/nuekit/test
```

`packages/nuekit` also defines `"test": "cd test && bun test"`.

## Git workflow

- `upstream` = https://github.com/nuejs/nue.git
- `origin` = https://github.com/tad17/nue2.git
- Current work branch: `master` (former `fix-windows-paths` work is merged).
- Start bugfix branches from `master`.
- Pull upstream updates:

```sh
git fetch upstream
git merge upstream/master   # or rebase, per preference
```

## Architecture notes

- `packages/nuekit/src/tools/fswatch.js` — file watching; add ignore filters here.
- `packages/nuedom/src/compiler/tokenizer.js` — HTML tokenizer; check `addTag` and
  `toSelfClosing` on valid-HTML parse bugs.
- `packages/nuekit/src/nuekit.js` — core build, routing, page generation.

## Build/page files

```text
packages/nuekit/src/render/html.js
packages/nuekit/src/render/head.js
packages/nuekit/src/system.js
packages/nuekit/client/mount.js
packages/nuekit/src/asset.js
packages/nuekit/src/cli.js
packages/nuekit/src/nuekit.js
```

Related content/Markdown: `packages/nuemark/src/parse-blocks.js`,
`parse-inline.js`, `render-blocks.js`, `render-inline.js`.

Related: the `nue-internals` skill for nuedom parsing/rendering and Web Components.
