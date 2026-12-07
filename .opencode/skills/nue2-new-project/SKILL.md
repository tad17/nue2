---
name: Nue2 new project
description: Bootstrap a new Nue2 project with the maintained tad17/nue2 fork — choose minimal/blog/spa/full, scaffold from the fork's local templates instead of the abandoned upstream, configure site.yaml, set up @shared, run, and verify. Use when starting a new Nue site, app, SPA, or admin.
---

# Nue2 new project playbook

Upstream `nuejs/nue` is effectively abandoned. This fork (`tad17/nue2`) is the
source of truth. The default template source is this fork (local zips when
available, otherwise the fork's GitHub templates); never replace it with the
upstream `nuejs/nue` URL, which can produce stale code.

Fork location: the **checkout root** — the directory containing `AGENTS.md`,
`packages/`, and this skill. All paths below are relative to that root unless a
command explicitly says otherwise. Do not hardcode drive letters.

## 0. Preconditions

- Bun 1.4.4+ recommended (root tests use `--isolate`; runtime engines are lower).
- Link the fork's CLI once (run from the checkout root):

  ```sh
  cd packages/nuekit
  bun link
  nue3 -v
  ```

  The bin is `nue3` (not the old `nue`). If `nue3` is not on PATH, run the CLI
  directly from the checkout root: `bun packages/nuekit/src/cli.js -v`.

- Make sure a global `nue` is not an old upstream install. Prefer `nue3` from this fork.
- Troubleshooting: if a newer option is missing (for example `--serve`), check which
  binary is running. `nue -v` may report `2.1.1-beta.3` (old global upstream); `nue3 -v`
  should report `3.4.1-tad17`. If `nue3` is missing, run `bun link` in
  `packages/nuekit`.

## 1. Choose the starting template

| Template | Use when | Contains |
| --- | --- | --- |
| `minimal` | blank page / prototype | `index.html`, `index.css` |
| `blog` | content site | `site.yaml`, `layout.html`, `index.md`, `posts/` |
| `spa` | dashboard / client app | `index.html` (dhtml), `ui/`, `server/`, `css/`, `site.yaml` |
| `full` | real product, MPA + apps | `@shared/`, `admin/`, `login/`, `contact/`, `docs/`, `blog/` |

Default choice:

- Marketing/content site -> `blog` or `full`.
- App/dashboard with client routing -> `spa`.
- Mixed site + admin + auth -> `full`.
- Never start from zero when a template is close; trim `full` or `spa` instead.

## 2. Scaffold from the fork's local templates

`nue3 create` uses the fork's local templates when running from a checkout or a
`bun link` install; otherwise it downloads them from
`https://github.com/tad17/nue2/raw/master/packages/templates`. Use `--dir` to
point at an explicit template directory.

With no arguments it starts the interactive wizard:

```sh
nue3 create
```

The wizard collects the project name, template, data layer, design strategy,
page transitions, and extras, then writes the configuration.

Non-interactive examples:

```sh
nue3 create my-app --spa
nue3 create my-site --mpa
nue3 create my-app --template full

# Bun-style: template first, project name second
nue3 create spa my-app
```

`--mpa` maps to the `blog` template. If the project name is omitted, the
template name is used as the directory name. `--force` overwrites an existing
directory.

Without a linked `nue3`, run the CLI from the checkout, but create the project in
the target directory:

```sh
cd <projects-dir>
bun <checkout>/packages/nuekit/src/cli.js create my-app --spa
```

Alternative (copy the unzipped template directory, no zip step):

```sh
Copy-Item -Recurse <checkout>/packages/templates/full ./my-app
```

Template names are fixed: `minimal`, `blog`, `spa`, `full`. `mpa` is an alias
for `blog`.

## 3. First run

```sh
cd my-app
nue3              # serve, default command, http://localhost:4000
nue3 build        # production build to .dist
nue3 preview      # serve the built site
nue3 --port 8080
```

If `nue3` is unavailable, use the direct CLI path from step 0.

## 4. Baseline configuration

Edit `site.yaml` before adding features:

- `meta.title`, `meta.description`, `meta.author`, `meta.favicon`.
- `site.origin` (needed for sitemap/RSS absolute URLs).
- `site.view_transitions` (usually `true`).
- `server.dir` (default `@shared/server`) and `server.reload: true`.
- `sitemap.enabled` / `rss.enabled` if the project publishes content.
- `collections` for blog/docs areas.
- `import_map` for `app`, `lib`, and other bare browser imports.

Use Nueyaml rules: strings by default, only `true`/`false` booleans, `: ` separator,
spaces for indentation (see `nue2-framework`).

For SPA or full:

- `server/data/*.json` becomes `c.env.<name>` models.
- `server/index.js` holds global `get/post/del/use` routes.
- `@shared/server/` is the default backend directory.

## 5. Keep the intended structure

```text
@shared/
├── design/     # CSS design system, auto-loaded
├── ui/         # HTML components + JS controllers, auto-loaded
├── data/       # YAML/JSON data, auto-merged
├── lib/        # third-party modules, exposed via import_map
├── app/        # business logic, exposed via import_map
└── server/     # backend routes and JSON models, not a frontend asset
```

- Only `data`, `design`, and `ui` are auto-included.
- `lib` and `app` need `import_map` entries.
- `server` is ignored as a frontend asset.
- Pages are files; directories are URLs. `index.html` under a directory handles
  all routes for that directory when it uses `<!doctype dhtml>` + `<body>`.

Before real work, remove template demo content that does not belong to the project
(blog posts, placeholder images, demo admin data), but keep the structure and design
system.

## 6. Verify the scaffold

1. `nue3` starts on port 4000 without errors.
2. The home page renders; CSS is applied.
3. HMR: edit a `.md`, a `.css`, and a component; the browser updates.
4. `nue3 build` writes `.dist`; `nue3 preview` serves it.
5. Server routes respond (SPA/full).
6. SPA: `/:id` routes, back/forward, and `autolink` work.
7. Windows: file watching does not spam errors on editor temp files.
   The fork already fixes path normalization, self-closing tags, and Far Manager
   `.TMP`/ENOENT; do not reapply those patches.

## 7. Do not repeat these mistakes

- Do not run `nue3 create <name>` against the upstream templates; use the fork's
  local templates (auto-detected from a checkout, or pass the directory).
- Do not rely on a global `nue`; it may be an abandoned upstream build.
- Do not add Vite, Webpack, React, Vue, JSX, SFC, Tailwind, a router library, or a
  store library.
- Do not put CSS in `<style>` blocks or `style=""` attributes; Nue strips/ignores them.
  Put design in CSS files and use `--prop` for variables.
- Do not edit `.dist`; it is generated.
- Do not assume the dev server model layer is production-ready; it is a local mock.
- Do not treat the published docs as newer than the fork source. Check the
  "Docs vs fork drift" section in `nue2-framework`.

## 8. New project checklist

- [ ] Template chosen and scaffolded from `packages/templates`.
- [ ] Directory renamed, git initialized, `.gitignore` covers `.dist`, `node_modules`, `.nue`.
- [ ] `site.yaml` metadata, origin, server, collections, import map set.
- [ ] Demo content removed or kept intentionally.
- [ ] `@shared` structure confirmed.
- [ ] `nue3` dev server and HMR verified.
- [ ] `nue3 build` + `nue3 preview` verified.
- [ ] Server routes and JSON models verified (if used).
- [ ] Baseline committed before feature work.

## 9. Which skill to use next

- `nue2-patterns` — app code idioms (`:is`, `:each`, `state`, `this.update`, `this.mount`).
- `nue2-framework` — CLI, config cascade, build/HMR, CSS/JS/SVG, Nueyaml, docs drift.
- `nue-internals` — nuedom compiler/runtime and Web Components.
- `nuekit-build` — build/server internals and fork-specific fixes.
