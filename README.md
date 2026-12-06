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
nue3 -v        # nue3 3.3.0-tad17 • Bun ...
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

## Documentation

- Local docs source: `packages/www/docs/`
- Published docs: <https://nuejs.org/docs/>
- Agent/contributor context: [AGENTS.md](AGENTS.md)
- Contribution workflow: [CONTRIBUTING.md](CONTRIBUTING.md)
- Publishing notes and npm name status: [PUBLISHING.md](PUBLISHING.md)

## License

MIT — see [LICENSE](LICENSE).
