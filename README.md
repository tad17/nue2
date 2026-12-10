# Nue2 fork — `tad17/nue2`

A maintained fork of [nuejs/nue](https://github.com/nuejs/nue): a DOM-first web
framework for content sites, single-page apps, and server routes. Upstream is
effectively abandoned, so this fork is the authoritative source for our projects.

Nue is **not** Vue/React: there is no virtual DOM, no hooks, no refs, and no
component lifecycle. HTML is the component model; JavaScript stays in plain modules.

## Requirements

- [Bun](https://bun.sh) `>= 1.4.4` (the test runner uses `--isolate`)
- Node.js `>= 20` only for packages that still ship Jest-based scripts

## Quick start from this checkout

```sh
bun install

# serve a site (CLI uses the current directory as site root)
cd packages/www
bun ../nuekit/src/cli.js

# production build / preview
bun ../nuekit/src/cli.js build
bun ../nuekit/src/cli.js preview
```

Install the fork globally so every project uses it:

```sh
cd packages/nuekit
bun link
nue3 -v        # nue3 3.4.1-tad17 • Bun ...
```

## Packages

| Directory | Package | Purpose |
| --- | --- | --- |
| `packages/nuedom` | `nuedom` | HTML-first DOM compiler and runtime |
| `packages/nuekit` | `nue3-kit` (bin `nue3`) | Build, server, HMR, CLI |
| `packages/nuemark` | `nuemark` | Markdown/content parser and renderer |
| `packages/nueglow` | `nue-glow` | Syntax highlighter |
| `packages/nueserver` | `nue-edgeserver` | HTTP server and router |
| `packages/nuestate` | `nuestate` | URL-first state management |
| `packages/nueyaml` | `nueyaml` | YAML parser |
| `packages/templates` | — | `minimal`, `blog`, `spa`, `full` starters |
| `packages/www` | — | nuejs.org website and docs |

## Create a project

Run the interactive wizard with no arguments:

```sh
nue3 create
```

It asks for the project name, project type (minimal / content site / SPA /
full-stack), data layer, design strategy, page transitions, and extras, then
scaffolds and configures the project.

You can also pass everything explicitly:

```sh
# architecture shortcuts
nue3 create my-app --spa
nue3 create my-site --mpa

# explicit template
nue3 create my-app --template full

# Bun-style: template first, project name second
nue3 create spa my-app

# explicit local template directory
nue3 create my-app --spa --dir path/to/nue2/packages/templates
```

`--mpa` uses the `blog` starter (a content-focused multi-page site). Use
`--template full` for the full MPA + admin/login stack. If the project name is
omitted, the template name is used as the directory name. `--force` overwrites
an existing project directory.

The fork's templates are used by default. Do not scaffold from the upstream
`nuejs/nue` template URL - it is stale.

## Tests

```sh
bun test --isolate                # full suite
bun test --isolate packages/nuekit/test
bun test --isolate --coverage
```

On Windows the test suite is sensitive to file cleanup, so run it from the repo
root and avoid running two suites against the same `test_dir` at once.

## Fork changes

- Windows path normalization at input boundaries (`packages/nuekit/src/`).
- Windows `ENOENT`/`.TMP` handling in `fswatch` (Far Manager, editors).
- Self-closing tags (`/>`) preserved by the `nuedom` tokenizer.
- Package renamed to `nue3-kit` with the `nue3` binary to avoid collisions with
  the abandoned `nue` 2.x install.
- `nue3 create` defaults to this fork's templates.
- `serve --serve` opens the development server in the browser.
- Windows/Far Manager notes and on-demand skills in `AGENTS.md` and
  `.opencode/skills/`.

See [CHANGELOG.md](CHANGELOG.md) for details.

## Breaking changes (3.4.1)

These changes affect apps that relied on the 3.4.0 runtime:

- **`<view>` is DOM-transparent.** It is rendered as a comment placeholder and
  replaced by the component root after mount. There is no wrapper `<div>` and no
  `display: contents` anymore. `data-nue-view` is now on the component root:
  replace `div[data-nue-view]` selectors with `[data-nue-view]`. Because there is
  no wrapper, `<view>` can be used inside `ul`/`table`/`select` when the
  component root is valid there.
- **One teardown hook.** `onunmount()` is the component teardown hook.
  `dispose()` on a component is deprecated and warns; `handle.dispose()` remains
  the way to unmount a view from its parent.
- **`key` is not serialized.** The diff key is stored on the DOM node, not
  written as a `key="..."` attribute. Do not target `[key]` in CSS/JS.
- **SSR escaping.** Text expressions `{ x }` and attribute values are escaped.
  `{{ x }}` / `{{{ x }}}` remain raw HTML. Missing values in mixed attributes
  render as empty strings instead of `undefined`.
- **`exec()` no longer strips the word "undefined".** If a template relied on
  that hack, use `?? ''` in the expression.
- **SPA fallback honors `site.spa`.** The dev server no longer serves
  `index.html` for every extensionless URL; set `site.spa: true`. Build writes
  `404.html` for static hosts.
- **`state.on()` listener identity.** Listeners are keyed by function reference;
  two callbacks with identical source are independent. `renderQuery` keeps `0`
  and `false`; defaults are visible through `state.data`; popstate re-applies the
  last `init()` defaults/valid/canonical.
- **Autolink** ignores external origins, `target`, `download`, `rel=external`,
  modifier keys and non-primary buttons; route matching requires the exact
  number of path segments.

After upgrading the framework runtime, run `nue3 build --init` to refresh
`.dist/@nue/*`; a plain `nue3 build` keeps the existing runtime bundle.

## Documentation

- Local docs source: `packages/www/docs/`
- Published docs: <https://nuejs.org/docs/>
- Agent/contributor context: [AGENTS.md](AGENTS.md)
- Contribution workflow: [CONTRIBUTING.md](CONTRIBUTING.md)
- Publishing notes and npm name status: [PUBLISHING.md](PUBLISHING.md)

## License

MIT — see [LICENSE](LICENSE).
