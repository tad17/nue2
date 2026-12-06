---
name: Nue framework reference
description: Condensed official Nue documentation — toolchain (nuekit, nuedom, nuestate, nuemark, nueserver, nueglow, nueyaml), CLI, site.yaml and app.yaml configuration, build and HMR, CSS design-system rules, JS controllers, SVG processing, Nueyaml, and Nueglow. Use for framework-level questions beyond app code patterns.
---

# Nue framework reference (official docs)

Official docs: <https://nuejs.org/docs/>
Local copies of the same pages: `packages/www/docs/*.md` in this repo.
Read the local file when exact detail matters; it is the fastest source.

The website mixes Nue 2.x material with upcoming 3.0. This repo is
`nue3-kit 3.3.0-tad17`. Verify behavior in the source before promising it.

## 1. Toolchain

| Package | Role |
| --- | --- |
| `nuekit` | Full dev environment: CLI, dev server, build, HMR, pages, layouts, server |
| `nuedom` | HTML-first compiler/runtime, ~2KB in-browser compiler, no VDOM |
| `nuestate` | URL-first state management, <2KB, zero dependencies |
| `nuemark` | Markdown-based content, sections, collections, headings, custom tags |
| `nueserver` | Edge-first HTTP server, global route functions, local mock today |
| `nueglow` | CSS-first syntax highlighting, semantic HTML, no JS runtime |
| `nueyaml` | Predictable YAML subset, no surprising type coercion |

Nuekit is the entry point. The other packages can be used standalone. The system is
Bun-only and aims at a ~1MB ecosystem with zero external dependencies.

## 2. Install and CLI

Requires Bun 1.4.4+ for the root test scripts (`--isolate`); package runtime
engines are lower.

```bash
bun install --global nue3-kit
nue3 create            # interactive wizard
nue3 create my-app --spa
nue3 create my-site --mpa
nue3 create my-app --template full
nue3 create spa my-app  # Bun-style
nue3                    # serve/dev, default port 4000
nue3 dev                # same as serve
nue3 serve              # alias
nue3 --port 8080
nue3 build              # production build to .dist
nue3 build --clean      # remove .dist first
nue3 build --dry-run    # show what would be built
nue3 build --init       # emit .dist/@nue runtime (rare)
nue3 build --verbose
nue3 build --silent
nue3 preview --port 8080
nue3 build .md .css     # file-extension matching
nue3 -v                 # prints Nue + Bun versions
```

The fork's `package.json` exposes the binary as `nue3`; the CLI itself prints `nue3`
in help. Do not assume a global `nue` matches this source tree.

Commands in source: `serve`, `dev`, `build`, `preview`, `create`. The
`push` command is recognized only to report that deployment is not available yet.

## 3. Configuration cascade

Three levels; deeper overrides parent:

1. `site.yaml` — site-wide defaults
2. `app.yaml` — per-directory overrides
3. Page front matter — highest priority

### `site.yaml` keys

| Key | Purpose |
| --- | --- |
| `port` | Dev/preview port (default 4000) |
| `site.origin` | Origin for sitemap/RSS |
| `site.view_transitions` | Enable client view transitions |
| `site.skip` | Extra paths to ignore (appended to defaults) |
| `design.layers` | Emit `@layer a, b, c` in head |
| `design.max_class_names` | Class-name guardrail (default 3) |
| `design.inline_css` | Inline all CSS in production |
| `server.dir` | Server code directory (default `@shared/server`) |
| `server.reload` | Reload server routes on change |
| `server.url` + `server.routes` | Proxy to an existing backend |
| `collections.<name>` | `include`, `require`, `tags`, `skip`, `sort` |
| `sitemap.enabled` / `sitemap.skip` | Sitemap generation |
| `rss.enabled` / `collection` / `title` / `description` | RSS feed |
| `import_map` | Bare browser imports to URLs |
| `content.heading_ids` | Add IDs to headings |
| `content.sections` | Wrap content in sections |
| `meta.*` | Default title, description, favicon, og_image, language, etc. |
| `links` | Global Nuemark link definitions |
| `production` | Metadata overrides in production builds |

Metadata aliases: `desc` -> `description`, `og` -> `og_image`, `date` -> `pubDate`.

### `app.yaml` keys

- `meta`, `content`, `collections` — override/extend site config
- `include`, `exclude` — fuzzy asset patterns, override global arrays
- `svg.process` — process `.svg` files as templates
- `svg.fonts` — embed fonts into SVG

### Front matter

Flat properties override `meta` and `content`. Common fields: `title`, `description`,
`og_image`, `date`, `author`, `tags`, `sections`, `heading_ids`, `pagehead: false`,
`skip: true`, `draft: true`.

### Data cascade

1. `@shared/data/*.yaml|json`, then `*.js|ts` modifiers
2. Root YAML (`site.yaml` and other root files)
3. App YAML (`blog/app.yaml`, `blog/data.yaml`)
4. Page front matter

Configuration keys (`site`, `content`, `collections`, `server`, ...) are not exposed as
template data. Collections and `headings` are.

Collection items: `title`, `description`, `date`, `url`, `dir`, `slug`, `tags`, plus
front matter.

## 4. Build and HMR

Development serves files on request; there is no build step. Requesting
`/blog/post/` finds `blog/post.md`, parses content, applies layouts, CSS, and JS,
and serves complete HTML.

HMR by file type:

| Change | Behavior |
| --- | --- |
| Markdown | DOM diff; scroll/form/component state preserved |
| HTML components/layouts | Smart reload of affected components |
| CSS | Inject/cleanup styles without reload |
| SVG | Visual update |
| YAML, JS, TS | Full page reload |
| Server routes | Reload without restarting dev server |

Production build (`nue3 build`):

- Markdown + layouts -> HTML
- CSS minified, optionally inlined (`design.inline_css`)
- TypeScript -> JavaScript
- Reactive components -> minimal client code
- Assets copied/optimized
- Output in `.dist`

Other build facts: view transitions are built in; client runtime is ~2.5KB gzipped;
HTTP/2-friendly small files are preferred over one large bundle.

## 5. CSS and design-system constraints

Nue deliberately rejects component-scoped styling and utility-class sprawl.

Hard constraints:

- `<style>` blocks are stripped during processing.
- The `style` attribute is ignored completely.
- Maximum 3 class names per element by default (`design.max_class_names`).
- Class names must be valid CSS identifiers; no `:`/`[`/`]` etc.
- `--prop="value"` is the supported way to pass CSS custom properties.

Design rules:

- Style semantic elements first: `button`, `nav`, `ul`, `table`, `dialog`, `details`.
- Use classes for layout only: `.stack`, `.grid`, `.columns`, plus small modifiers
  (`.thin`, `.wide`, `.compact`).
- Use `@layer` for predictable cascade; configure order via `design.layers`.
- Keep the class vocabulary small (roughly 10-30 classes).
- App-level `include`/`exclude` in `app.yaml` tune which design files load.
- No CSS-in-JS, CSS modules, scoped styles, or Tailwind by default.

## 6. JavaScript enhancements

- Global controllers live in `@shared/ui/*.js` and auto-load on every page.
  Use them for keyboard shortcuts, analytics, tooltips, and other cross-cutting behavior.
- Third-party modules go in `@shared/lib/` and are exposed through `import_map`.
- Non-module scripts (analytics snippets) go in a `<head>` layout module or the
  `bottom` slot.
- Prefer native browser APIs before adding a library.

## 7. SVG development

SVG is served as a static file by default. Enable processing per directory:

```yaml
# visuals/app.yaml
svg:
  process: true
  fonts:
    Inter: @shared/design/inter.woff2
```

Then SVG becomes a Nue template:

- Full template syntax: `{ }`, `:each`, `:if`, `:on*`, data from YAML/front matter.
- `<html>` inside `<svg>` becomes `<foreignObject>` with the XHTML namespace.
- SVG and HTML namespaces are added automatically.
- `viewBox` defaults to `width`/`height` when omitted.
- Styles are not included by default; use `@include [base, graphics]`.
- Fonts: `@fonts [Inter]`, `@fonts false`; default is all configured fonts.
- Live reload: open `file.svg?hmr`.
- Interactive SVG: define a component with `:is` and use `:on*` handlers.

## 8. Nueyaml rules

Nueyaml is a strict YAML subset designed for predictability. Use it for `site.yaml`,
`app.yaml`, and front matter.

- Everything is a string by default. Quotes are optional and unwrapped.
- Only `true` and `false` are booleans. `yes`, `on`, `True`, `NO` stay strings.
- Only obvious integers/decimals become numbers. `1.2e3`, `0x10`, `1_000`, `08080`
  stay strings.
- Dates: only ISO `YYYY-MM-DD` or `YYYY-MM-DDTHH:MM:SSZ`.
- Root must be an object.
- Objects use block syntax only; no inline `{...}`.
- Arrays support inline `[a, b]` and block `- item`.
- Multi-line strings are indentation-based; `|` and `>` are not supported.
- Property names may contain any characters; the separator is `: ` (colon + space).
- Quoted property names are not supported.
- Comments use `#` preceded by whitespace; `secret#123` stays a value.
- Indentation is spaces only; tabs allowed only inside values.
- No anchors, aliases, merge keys, tags, multi-document files, sets, binary, or directives.

This avoids the classic YAML traps: `NO` -> false, `12:30` -> 750, `1.10` -> 1.1,
`08080` -> octal.

## 9. Nueglow (syntax highlighting)

Nueglow emits semantic HTML, not class-based tokens. Style it with element selectors.

| Element | Meaning |
| --- | --- |
| `<b>` | keywords |
| `<em>` | values (strings, numbers, booleans) |
| `<strong>` | emphasized identifiers |
| `<i>` | punctuation/operators |
| `<sup>` | comments |
| `<del>` / `<ins>` | removed/added lines |
| `<dfn>` | highlighted line |
| `<u>` | errors |
| `<mark>` | selected region |
| `<label>` | special token |

Markers in fenced code:

- `> line` — highlight line
- `+ line` — inserted
- `- line` — deleted
- `•text•` — selected region
- `••text••` — error region
- ` ```js numbered ` — line numbers
- ` ```js.twilight ` — custom class on `<pre>`

Styling example:

```css
pre {
  b { color: var(--keyword) }
  em { color: var(--value) }
  i { color: var(--punct) }
  sup { color: var(--comment) }
}
```

## 10. Universal data model status

- Today the server-side models are local mocks generated from `server/data/*.json`.
- `c.env.<name>` exposes `getAll`, `size`, `create`, `get` (with `update`/`remove`).
- The `users` model adds `login`, `authenticate`, `logout`.
- Production Cloudflare integration, payments, analytics, email, and CRM are roadmap,
  not current behavior.
- No schemas, query builders, or ORM. Don't promise production database semantics.

## 11. Philosophy (why the constraints exist)

Nue is standards-first and intentionally minimal:

- HTML, CSS, and JavaScript are the product; framework APIs are minimized.
- Separation of concerns: content, design, structure, business logic, backend.
- Design systems over component-scoped CSS; constraints act as guardrails.
- No VDOM, no hydration tree, no CSS-in-JS, no utility-class sprawl.
- "Less, but better": small focused tools that compose.

When a request pushes toward React/Vue/Svelte patterns, first look for the Nue-native
mechanism (semantic HTML, CSS, `state`, `this.update`, global server routes).

## 12. Docs vs fork drift (verify before trusting)

Known divergences between the published docs and this fork's source:

- `website-development.md` uses `collections.match`; source uses `include`.
- `css-development.md` mentions `design.base`; source reads `design.layers`,
  `max_class_names`, and `inline_css` only.
- `configuration.md` mentions `content.section_wrapper`; nuemark uses `content_wrapper`,
  and `renderMD` currently passes only `sections` and `heading_ids`.
- `interactive-components.md` mentions `@system/ui`; source auto-includes `@shared/ui`.
- Docs say a global `nue`; this fork's bin is `nue3`.
- Docs say URL state values are strings; `state` coerces numeric/boolean-looking values.
- Docs say `state.on` replaces listeners by property names; source dedupes by names plus
  function source. Different handlers accumulate; use `state.off`.
- Docs imply automatic component cleanup on `this.mount`; source replaces the target DOM
  but has no unmount hook or state-listener cleanup.
- SPA/server behavior is described as a local mockup; production edge deployment is
  roadmap.

## 13. Where to read what

Local files are in `packages/www/docs/`; URLs follow `https://nuejs.org/docs/<name>/`.

| Topic | Local file |
| --- | --- |
| File types | `html-file-types.md` |
| Template syntax | `html-syntax.md` |
| Layout slots | `layout-system.md` |
| Page dependencies | `page-dependencies.md` |
| Template data | `template-data.md` |
| Configuration | `configuration.md` |
| CLI | `cli.md` |
| Build/HMR | `build-system.md` |
| State | `state-api.md`, `nuestate.md` |
| Server | `server-api.md`, `nueserver.md` |
| SPA | `spa-development.md`, `single-page-apps.md` |
| Content | `nuemark-syntax.md`, `nuemark.md` |
| CSS/design | `css-development.md`, `design-systems.md` |
| JS controllers | `js-enhancements.md` |
| SVG | `svg-development.md` |
| YAML | `yaml-syntax.md`, `nueyaml.md` |
| Highlighting | `syntax-highlighting.md`, `nueglow.md` |
| Migration | `migration.md` |
| Roadmap | `roadmap.md` |
| Philosophy | `why-nue.md`, `minimalism.md`, `separation-of-concerns.md` |

## 14. Migration mapping from Next.js

Useful when translating familiar patterns:

| Next.js | Nue |
| --- | --- |
| `app/` routes + React components | file-based pages + HTML libraries |
| MDX | Nuemark `.md` + `[component]` tags |
| API routes | global `get/post/del/use` in `server/index.js` |
| Server actions / loaders | plain `fetch` + `this.update` |
| React state/hooks | `this` data + `this.update` + `state` |
| Next router | `state.setup({ route, autolink })` + `this.mount` |
| CSS-in-JS / Tailwind | CSS design system + semantic selectors |
| Hydration | build-time HTML + mount `[nue]` components |
