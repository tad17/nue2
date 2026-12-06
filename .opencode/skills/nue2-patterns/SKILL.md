---
name: Nue2 app patterns
description: Practical Nue2 app patterns from the full (MPA) and spa (SPA) demos — dhtml/html libs, :is/:each/:if/:on* directives, this.update/mount, state router and storage, server routes and c.env models, Nuemark content, slots and collections, and how this differs from Vue/Svelte/React/REST. Use when writing or reviewing Nue2 application code.
---

# Nue2 app patterns (from `full` and `spa`)

Reference apps:

- `../full` — MPA content site + DHTML apps (admin, login, contact) + server API.
- `../spa` — client-side SPA with `state` routing and JSON-backed server.

Both are relative to the checkout root (a sibling of the `nue2` repository).

Canonical docs live in this repo: `packages/www/docs/`. Start with
`html-file-types.md`, `html-syntax.md`, `layout-system.md`, `state-api.md`,
`server-api.md`, `template-data.md`, `nuemark-syntax.md`, `project-structure.md`.

Version caution: `spa` depends on `nuekit ^2.0.0-beta.2`; the repo now ships
`nue3-kit 3.1.0-beta-tad17`. Verify APIs against the running version.

## 1. Mental model

Nue is a standards-first, file-based full-stack framework:

- HTML is the component format. No JSX, no SFC, no CSS-in-JS.
- Pages are files; the directory structure is the route table.
- CSS, components, and data are auto-included by location, not by imports.
- The runtime creates real DOM and diffs real DOM. No VDOM, no hydration tree.
- Logic is plain JS in `<script>` blocks and modules. No hooks or signals.
- The server is a thin Cloudflare-style router with JSON-backed dev models.

If a solution needs a VDOM, a router package, a store package, or a bundler config,
it is probably not the Nue way.

## 2. Choose the file type first

| Declaration | Meaning | Use for |
| --- | --- | --- |
| `.md` | Nuemark content | blog, docs, marketing pages |
| `<!doctype html>` | server-rendered HTML page | static HTML with full control |
| `<!doctype dhtml>` | client-rendered dynamic page | SPA shell, admin, forms |
| `<!html lib>` | server-side component library | header/footer/layout modules |
| `<!dhtml lib>` | client-side component library | interactive components |
| `<!html+dhtml lib>` | isomorphic library | shared design-system components |

- `<!html>` / `<!dhtml>` are shorthand for `<!doctype ...>`.
- A page with event handlers or `import` in its script is auto-detected as DHTML.
- A file whose top-level elements are all custom or carry `:is` is auto-detected as a library.
- Raw HTML: `<!doctype html>` with a root `<html>`/`<head>` is passed through untouched.
- Be explicit (`<!doctype dhtml>`) — auto-detection is convenient but fragile.

Routing is file-based:

```text
index.html       -> /
about.md         -> /about/
blog/index.md    -> /blog/
blog/post.md     -> /blog/post/
app/index.html   -> /app/  (DHTML app: handles all /app/* routes)
404.md           -> custom error page
```

## 3. Directives cheat sheet

```html
<!-- expressions -->
<span>{ username }</span>
<div>{{ markdown(description) }}</div>   <!-- raw HTML -->

<!-- attributes -->
<time datetime="{ date.toISOString() }">
<button disabled="{ is_disabled }">
<div class="gallery { type }">
<div class="[ is-active: isActive, has-error: hasError ]">

<!-- loops -->
<li :each="item in items">{ item.name }</li>
<li :each="item, i in items">{ i }: { item.name }</li>
<li :each="{ name, price } in products">{ name } = { price }</li>
<template :each="term in glossary">
  <dt>{ term.word }</dt><dd>{ term.definition }</dd>
</template>

<!-- conditionals -->
<p :if="count > 100">Too many</p>
<p :else-if="count > 10">Getting there</p>
<p :else>{ count } items</p>
<template :if="name"><dt>Name</dt><dd>{ name }</dd></template>

<!-- events (client only) -->
<button :onclick="increment">+</button>
<button :onclick>+</button>                 <!-- onclick($event) -->
<input :oninput="state.query = $event.target.value">
<form :onsubmit="submit">                   <!-- submit is auto-preventDefault'd -->

<!-- CSS variables -->
<section --spacing="2rem">                 <!-- style="--spacing:2rem" -->
<div --height="{ height }px"/>

<!-- slots -->
<card><h2>Title</h2></card>                <!-- fills <slot/> in card -->
```

Key mechanics:

- Bare identifiers in expressions are auto-prefixed with `_.` (`{ name }` = `this.name`).
  JS keywords, `state`, and imported names are left alone.
- `$event` is rewritten to `$e`; both work in inline handlers.
- `:foo="expr"` on a component is **data**, not a DOM attribute. Use plain `foo` for DOM.
- `--foo` becomes a CSS custom property, not an attribute.
- `:bind="obj"` spreads an object into component data.
- More than 3 class names triggers a warning (`max_class_names`, default 3).

## 4. Components

```html
<!-- definition in a library -->
<form :is="contact-form" :onsubmit="submit">
  <input name="email" type="email">
  <script>
    async submit(e) {
      const data = Object.fromEntries(new FormData(e.target))
      await post('/api/leads', data)
    }
  </script>
</form>

<!-- usage -->
<contact-form/>
<contact-form :email="user.email"/>
```

- `:is` **names** a component. The element tag remains the component's root tag.
- Use the name as a tag (`<contact-form/>`) or mount it with `this.mount(name, target)`.
- Hyphenated unknown tags are treated as components; an unresolved tag becomes a client
  stub (see the `nue-internals` skill).
- A component can define defaults in its `<script>`: `this.name = 'Untitled'`.
- Top-level `<script>` in a page/library is shared module scope (imports, constants).
  A component's own `<script>` runs per component instance.
- Imported functions and `const`s from the top-level script are available in templates.

## 5. Lifecycle and updates

```html
<script>
  onmount() {}   // before insertion (browser)
  mounted() {}   // after insertion (browser only)
  onupdate() {}  // before a diff
  updated() {}   // after a diff

  async mounted() {
    this.update(await fetch('/users').then(r => r.json()))
  }
</script>
```

- Event handlers re-render automatically after they run.
- Async work, sockets, and external events need an explicit `this.update(values)`.
- `this.update()` with no arguments re-renders current data (used by `state` handlers).
- `this.root` is the component's root element; use `this.root.querySelector(...)`.
- `this.mount(name, target, data)` mounts by component name. `target` is an element or
  CSS selector; the target element is **replaced** by the component root.
- There is no explicit unmount hook; replaced DOM is garbage-collected, but `state`
  listeners are not auto-removed.

## 6. State and routing (`state`)

```js
import { state } from 'state'

state.setup({
  route: '/admin/:id',
  query: ['type', 'query', 'start'],
  memory: ['ondelete'],
  emit_only: ['deleted'],
  autolink: true,
})

state.on('id', ({ id }) => this.mount(id ? 'detail' : 'list', 'article'))

state.id = 42                          // updates URL + listeners
state.set({ ondelete: null, deleted: 42 })  // batch
state.emit('deleted', 42)              // only for emit_only keys
state.init()                           // read current URL (call in mounted)
```

Storage buckets:

| Option | Where |
| --- | --- |
| `route` | URL path params (`/:id`) |
| `query` | URL search params |
| `session` | `sessionStorage` |
| `local` | `localStorage` |
| `memory` | in-memory only |
| `emit_only` | events only, never stored |

Notes:

- `state` is auto-mapped to `/@nue/state.js`; no import map entry needed.
- URL values are in the URL as strings, but `state` coerces numeric/boolean-looking
  values on read (`"2"` -> `2`, `"true"` -> `true`). Verify against the running version.
- `state.on('a b', fn)` listens to several keys; the callback gets only changed keys.
- The same key names plus the same function source replace the previous listener.
  Different functions accumulate. Use `state.off(names, fn)` when needed.
- `state.emit` only fires for `emit_only` keys; use `state.set` for normal keys.
- `autolink` intercepts clicks on `<a href>` matching the route pattern.
- Call `state.init()` after the app is mounted, or direct URL navigation won't populate state.
- Setting a route param to `null` removes it from the URL.

## 7. MPA composition (`full`)

Pages are content plus layout modules. Slots:

```text
banner, header, subheader, aside, article, beside,
pagehead, pagefoot, footer, bottom, head
```

- Fill a slot with a component whose tag or `:is` matches the slot name:
  `<header>`, `<footer>`, `<section :is="pagehead">`.
- `@shared/ui/*.html` is auto-included as component libraries.
- `@shared/design/*.css` is auto-included as styles.
- `@shared/data/*` is merged into template data.
- `@shared/lib/` and `@shared/app/` are **not** auto-included; map them in `import_map`.
- `@shared/server/` is the default backend directory and is not a frontend asset.
- `app.yaml` per directory merges config (`heading_ids`, `include`, `exclude`).
- `content.sections: true` wraps content in `<section>` instead of `<article>`.
- Front matter can disable a slot (`pagehead: false`) or exclude a page from collections
  (`skip: true`).
- Collections from `site.yaml` become arrays (`blog`, `design`, `dev`) usable in templates.
- Nuemark: `[component :prop="expr"]`, `[.class]` blocks, `---` section breaks,
  `[placeholder.blue height="450"]` classes/options.

## 8. SPA composition (`spa`)

```html
<!doctype dhtml>

<script>
  import { state } from 'state'
  state.setup({ route: '/:id', autolink: true })
</script>

<body>
  <main><article/></main>

  <script>
    state.on('id', ({ id }) => this.mount(id ? 'user' : 'users', 'article'))
    mounted() { state.init() }
  </script>
</body>
```

- `<!doctype dhtml>` + `<body>` root = handle every route in the directory.
- `index.html` is the shell; component libraries can live anywhere in the tree.
- `this.mount` swaps views; back/forward and bookmarks work through `state`.
- Fetch with plain `fetch`; call `this.update` after async data.
- Components are `<!dhtml lib>` files with `:is` names (`user`, `users`, `pretty-date`).
- Remounting gotcha: `this.mount(name, 'article')` replaces the matched element. If the
  mounted component's root tag is not `article`, the selector will not resolve on the
  next swap. Point the selector at a stable wrapper, or keep the root tag stable.

## 9. Server and REST

```js
get('/users', async (c) => c.json(await c.env.users.getAll()))

get('/users/:id', async (c) => {
  const user = await c.env.users.get(c.req.param('id'))
  return user ? c.json(user) : c.json({ error: 'Not found' }, 404)
})

post('/api/leads', async (c) => {
  const data = await c.req.json()
  const country = c.req.header('cf-ipcountry')
  return c.json(await c.env.leads.create({ ...data, country }))
})

use('/api/admin/*', async (c, next) => {
  const sid = c.req.header('Authorization')?.replace('Bearer ', '')
  if (await c.env.users.authenticate(sid)) await next()
  else return c.json({ error: 'Invalid session' }, 401)
})
```

- `get`, `post`, `del`, `use` are global route functions; no imports.
- Context: `c.req.param/query/header/json/text`, `c.json/text/status`.
- `c.env.<name>` models are generated from `server/data/<name>.json` (filename = key).
- Base model: `getAll()`, `size()`, `create(obj)`, `get(id)` -> item with
  `update(data)` and `remove()`.
- The `users` model adds `login(email, password)`, `authenticate(sessionId)`,
  `logout(sessionId)`; dev sessions persist in `.nue/sessions.json`.
- `server.dir` in `site.yaml` (default `@shared/server`), `server.reload: true` for HMR.
- The local server is a Cloudflare Workers-style mock. Production deployment is roadmap,
  not a guarantee.
- To keep an existing backend, set `server.url` + `server.routes` and let Nue proxy.

## 10. Data and configuration

Data cascade (lowest to highest):

1. `@shared/data/*.yaml|json`, then `*.js|ts` modifiers (default export mutates data)
2. root-level YAML (`site.yaml` and friends)
3. app-level YAML (`blog/app.yaml`, `blog/data.yaml`)
4. page front matter

- `site.yaml`: `meta`, `site`, `sitemap`, `rss`, `content.sections`, `collections`,
  `import_map`, `server`, `design`.
- Collection items get `title`, `description`, `date`, `url`, `dir`, `slug`, tags, plus
  front matter.
- `headings` (`{ id, text, level }`) and the `markdown()` helper are available in templates.
- Front matter flattens over `meta`; `title`, `description`, `author` are common.
- `import_map` maps bare browser imports (e.g. `crud`, `app`, `state`) to URLs.

## 11. CSS

- Plain CSS files are auto-loaded by location.
- Prefer element selectors; classes only for what HTML cannot express.
- Modern CSS is expected: nesting, `@layer`, custom properties.
- `--prop="value"` on an element injects an inline CSS variable.
- No scoped CSS, CSS modules, or Tailwind by default. The design system is the source
  of truth.

## 12. How this differs from Vue / Svelte / React / REST

| Concept | Vue / Svelte / React | Nue |
| --- | --- | --- |
| Component | `.vue` / `.svelte` / `.jsx` | `.html` library + `:is` name |
| Props | `defineProps` / `props` | `:prop="expr"`, `:prop`, `:bind` |
| Local state | `ref` / `let` / `useState` | `this.foo` in `<script>` |
| Reactivity | proxies / signals / hooks | explicit `this.update()` + `state` events |
| Conditional | `v-if` / `{#if}` / ternary | `:if` / `:else-if` / `:else` |
| Loop | `v-for` / `{#each}` / `.map` | `:each` + optional `key` |
| Events | `@click` / `on:click` / `onClick` | `:onclick`, bare `:onclick` |
| Global state | Pinia / Redux / stores | `state` + storage buckets |
| Router | vue-router / SvelteKit / Next | `state.setup({ route, autolink })` + `this.mount` |
| Fetching | loaders / react-query | plain `fetch` + `this.update` |
| Styling | scoped CSS / CSS-in-JS | plain CSS, element selectors, `@layer` |
| SSR | hydration | build-time HTML + mount `[nue]` |
| API | Express / Fastify / Next routes | global `get/post/del/use`, `c.env` models |
| Content | MDX / Astro | Nuemark `.md` + `[component]` tags |

Architectural differences:

- **No VDOM.** Updates diff real DOM nodes, so DOM identity matters.
- **No hydration tree.** The server renders HTML; the client mounts only marked components.
- **No file imports for assets.** Location determines dependencies.
- **No framework runtime for state.** `state` is a small module, not a store ecosystem.
- **No REST client.** Use `fetch`; the server is a thin router, not an ORM.

## 13. Gotchas and do-not-do

1. `:foo` is component data, not a DOM attribute. Use plain `foo` for DOM.
2. `:is` names a component; it does not switch the element tag.
3. `this` is the component data object, not a class instance. No constructor.
4. Top-level `<script>` is shared; component `<script>` is per instance.
5. Async data requires `this.update(...)`; event handlers update automatically.
6. `mounted` is browser-only; `onmount` runs before insertion in the browser.
7. Forms auto-call `preventDefault()` on submit.
8. `$event` is aliased to `$e`.
9. Use `this.root.querySelector`, not `this.querySelector` (docs examples sometimes mislead).
10. `this.mount` replaces the target element; use a stable container for repeated swaps.
11. `state.on` does not auto-unsubscribe; use `state.off` for long-lived handlers.
12. `state.emit` works only for `emit_only` keys.
13. `state.init()` is required for direct URL navigation.
14. Server `get(id)` returns an item with `update`/`remove` methods; `remove` is not on the
    model itself.
15. `@shared` auto-includes only `data`, `design`, `ui`; map `lib`/`app` via `import_map`.
16. SPA `index.html` includes its whole tree; MPA pages include only nearby dependencies.
17. `skip: true` removes a page from collections; `pagehead: false` disables that slot.
18. `.dist/` is generated output; never edit it.
19. Keep component names unique in a page's dependency tree; lookup uses the first match.
20. Do not add Vite/Webpack, Vue/React, JSX/SFC, a router library, or a store library.

## 14. Demo map

`full` (MPA):

- `index.md` — homepage with `[.columns]`, `[.blocks]`, `[placeholder]`, `---` sections.
- `@shared/ui/header.html`, `footer.html` — fill the `header`/`footer` slots.
- `@shared/ui/components.html` — `placeholder` (`--height`) and `logo`.
- `@shared/ui/isomorphic.html` — `pretty-date` for server + client.
- `@shared/design/*.css` — auto-loaded design system; `admin/app.yaml` excludes one file.
- `blog/components.html` — `pagehead` and `blog-entries` components.
- `docs/layout.html` — `contents` and `anchors` components; `anchors` filters `headings`.
- `contact/contact.html` + `contact/index.md` — DHTML form used from Markdown.
- `admin/index.html` — DHTML app: `state.setup`, `onmount`, `this.mount`.
- `admin/ui/leads.html`, `lead.html` — list/detail, search, pagination, delete dialog.
- `@shared/lib/crud.js` — plain `fetch` wrapper with Bearer token.
- `@shared/server/index.js` — login/logout/leads + auth middleware.
- `site.yaml` — collections, sitemap, RSS, import map, sections, view transitions.

`spa` (SPA):

- `index.html` — shell: `state.setup({ route: '/:id', autolink: true })`, `state.on('id')`,
  `this.mount`, `mounted() { state.init() }`.
- `entry.html` — `user` component: props (`:date`), `state.on('id')`, fetch, `this.update`.
- `table.html` — `users` table + `pretty-date`; `async mounted()` fetches two endpoints.
- `server/index.js` — `get('/users')`, `get('/images')`, `get('/users/:id')`.
- `server/data/*.json` — models exposed as `c.env.users` / `c.env.images`.
- `css/base.css`, `components.css` — nesting, `@layer`, status classes.

## 15. Workflow for a new feature

1. Decide the page type (`.md`, `<!doctype html>`, or `<!doctype dhtml>`).
2. Decide where the data comes from (front matter, YAML/JSON, collection, API).
3. For UI, create a library component with `:is`; use plain HTML structure first.
4. Add directives only where needed (`:each`, `:if`, `:on*`, `:prop`).
5. For interactivity, put logic in the component `<script>` and call `this.update` after
   async work.
6. For navigation, use `state` + `autolink`; mount views with `this.mount`.
7. For backend, add global routes in `server/index.js` and JSON models in `server/data/`.
8. Verify with the local CLI and the browser; check both server HTML and client mount.

## 16. Related

- `nue2-framework` — CLI, configuration cascade, build/HMR, CSS/JS/SVG rules,
  Nueyaml/Nueglow, and official-docs drift.
- `nue-internals` — nuedom source-level compiler/runtime details and Web Components.
- `nuekit-build` — build/server/HMR internals and fork-specific fixes.
