---
name: Nue2 mounted views
description: State-driven SPA views in Nue2 — thin state-routed shell, this.mount view lifecycle, view-owned data, ResizeObserver/BiggerPicture cleanup, DOM-diff stability, stale handler closures, and data-aware view transitions. Use when building or fixing mounted views, galleries, observers, or SPA navigation in Nue2.
---

# Nue2 mounted views

Lessons from `../nue2-layout-masonry` (state-routed masonry gallery) and the
`spa` / `full` demos. The short version: **the shell routes, the mounted view
owns its data and lifecycle, and `state` is the source of truth.**

This is the pattern for a feature view that changes with route/filter state
(catalog/page, search/pagination, list/detail), not for a static child declared
in the page template.

## 1. Why not a static child

A static `<gallery :images>` is re-created by the parent's `renderComponent()`
on every parent render. `mounted()` fires **before** the fragment is inserted
(`packages/nuedom/src/dom/node.js:178-203`), so the component sees a detached
root and `clientWidth === 0`. The parent also owns the data, so every filter
change goes through the parent's `this.update()` and the child's DOM identity
is at the mercy of positional diffing.

A mounted view is different:

- `this.mount(name, target, data)` replaces the target with the view root and
  calls `mounted()` **after** insertion (`node.js:47-65`), so layout can measure.
- The view can subscribe to `state` and update only itself; the shell never
  re-renders.
- The view owns its `ResizeObserver`, BiggerPicture, listeners and in-flight
  requests.

## 2. Shell recipe

Keep the shell as small as `spa/index.html`:

```html
<!dhtml>

<script>
  import { state } from 'state'
  import { get } from 'crud'

  state.setup({
    route: '/gallery/:catalog/:page',
    autolink: true,
  })
</script>

<main>
  <h1>masonry layout</h1>
  <article/>

  <script>
    async mounted() {
      const catalogs = await get('/dirs')
      // canonical URL: route does not match "/"
      if (!state.catalog) history.replaceState(null, '', '/gallery/103/1')

      this.mount('gallery', 'article', { catalogs })
      state.init()
    }
  </script>
</main>
```

Rules:

- The shell must not call `this.update()` after mounting. It is a router.
- Fetch only global data (catalogs, current user, config). The view fetches its
  own feature data.
- `state.init()` must run **after** `this.mount()`, because the view registers
  its `state.on()` listener in `mounted()`.
- If the route is `/gallery/:catalog/:page`, `/` does not match and
  `state.init()` fires an empty change set. Canonicalize with
  `history.replaceState` before `state.init()`, or mount a view that handles
  the empty state itself.
- `history.replaceState` also clears the `{ path }` state that
  `@nue/transitions.js` puts on the first history entry, so `popstate` is
  handled by `state` alone.

## 3. View recipe

```html
<article :is="gallery">
  <action-panel :catalogs :current="catalog" :page :max/>

  <div class="status">
    <p class="error" :if="error">{ error }</p>
  </div>

  <div id="gallery" --gallery-h="{galleryHeight}px">...</div>

  <script>
    import { state } from 'state'
    import { get } from 'crud'
    import { masonry } from 'masonry'

    let active

    mounted() {
      active?.dispose()
      active = this

      this.galleryEl = this.root.querySelector('#gallery')
      this.ro = new ResizeObserver(([e]) => this.layout(e.contentRect.width))
      this.ro.observe(this.galleryEl)

      this.applyState = changes => this.load(changes)
      state.on('catalog page', this.applyState)
    }

    async load({ catalog = state.catalog, page = state.page } = {}) {
      const cat = this.catalogs.find(c => c.text == catalog)
      if (!cat) return this.update({ error: 'Unknown catalog' })

      const req = ++this.req
      this.update({ loading: true, error: '', catalog: cat.text, page })

      const files = await get(`/images?dir=${encodeURIComponent(cat.dir)}&page=${page}`)
      if (this.disposed || req !== this.req) return

      const { items, height } = masonry(files.images, this.galleryEl.clientWidth, 4)
      this.update({ loading: false, images: files.images, pictures: items, galleryHeight: height })
    }

    layout(width = this.galleryEl.clientWidth) {
      if (this.disposed || !width || !this.images?.length) return
      if (Math.abs(width - (this.lastWidth || 0)) < 1) return
      this.lastWidth = width
      const { items, height } = masonry(this.images, width, 4)
      this.update({ pictures: items, galleryHeight: height })
    }

    dispose() {
      this.disposed = true
      if (this.applyState) state.off('catalog page', this.applyState)
      this.ro?.disconnect()
      this.ro = null
    }
  </script>
</article>
```

## 4. Mount contract

- `this.mount(name, target, data, options)` **replaces** `target` with the
  component root and returns a view handle:
  `{ root, self, update, call, dispose }`.
- `view.call('layout', ...args)` (or `view.self.layout()`) is the supported way
  for a parent to run an imperative child command. Use it for commands
  (focus, open, layout, scroll), not for data flow. There is no general `ref`
  system for static children.
- `this.child(name)` returns a mounted view handle by name, so the parent does
  not have to keep the original return value.
- `{ reuse: true }` updates the existing view instead of remounting it.
  After the first mount the target is optional: if the target was replaced,
  the previous view root is used.
- `{ key }` allows multiple views of the same component under one parent;
  `{ transition: true }` wraps the mount in a view transition.
- A string target is resolved against the component's cached `root`.
  Pass an element when in doubt.
- The target survives repeated mounts only if the view root tag matches the
  target tag. `article` → `article` is the safe pattern used by
  `full/admin` and `spa`. With the managed view registry, the target is only
  needed for the first mount.
- `this.mount` mutates a custom-root AST to a `div` on first use. Style
  components by class, not by custom tag.

## 5. DOM stability under `this.update()`

`domdiff()` matches children **positionally** unless every next child has a
`key`. Keyed lists now move existing nodes instead of recreating them, so
observers, focus, and component state survive reorder. Conditional unkeyed
siblings before a measured node still shift it and replace it:

```html
<!-- BAD: loading/error insert before #gallery -->
<p :if="loading">Loading...</p>
<p :if="error">{ error }</p>
<div id="gallery">...</div>
```

When `loading` toggles, the `#gallery` node is replaced. A cached
`this.galleryEl` becomes detached, `clientWidth` is 0, and the
`ResizeObserver` observes the old node. This is the classic
"masonry is empty until resize" bug.

Fix: keep the measured node at a stable position.

```html
<!-- GOOD: stable wrapper, conditional children inside -->
<div class="status">
  <p class="error" :if="error">{ error }</p>
</div>
<div id="gallery">...</div>
```

Or keep the nodes always present and hide them with `hidden` / CSS. Do not
re-query and re-observe after every update unless the node really changed.

For a dynamic component boundary, prefer the declarative `<view>`:

```html
<view :is="gallery" :catalogs :transition/>
```

`<view>` is a DOM-transparent comment anchor. The runtime mounts the component
after insertion, updates it in place when data changes, disposes it when the
view is removed, and registers a handle for `this.child('gallery')`. After
mounting, the document contains only the component root (marked with
`data-nue-view`) — no wrapper element.
It is the safest way to keep an observer/state-heavy child alive across parent
updates. `:is` can be a static component name or a data property resolving to
one (`<view :is="viewName"/>`).

A static component with a plain `key` gets the same managed boundary without
`<view>` (`:key` is component data, not the boundary key):

```html
<gallery key="gallery" :catalogs/>
```

> On `<view>`, `:key` is currently treated as the boundary key and dev mode
> warns. Use `key` for the boundary and `:data` for data; never set both.

Unkeyed static children still use the inline path. Their `mounted()` now runs
after insertion, but the instance is re-created when the parent re-renders. Use
`<view>` or `key` for observers/state listeners; set
`window.__NUE_DEBUG__ = true` to see re-creation and zero-size warnings.

## 6. Event handlers are closures

`renderTag()` attaches event listeners with the **component self at render
time** (`node.js:95-103`). `domdiff` reuses the DOM node, so the old listener
survives even when a newer render has newer props. Reading changing props from
`this` inside a root handler can therefore use stale data.

Symptoms and fixes:

- `next` button clamps to an old `max` → keep `maxPage` in module scope, or read
  the live value from `state` / `e.target` / current DOM.
- Gallery item click opens the wrong index after page changes → loop handlers
  capture the item self; resolve the live view via a module-level `active`
  instance and query current `.item` nodes.
- Range thumb does not follow `state` → after `this.update()`, sync the input's
  `value` property from its `value` attribute in `updated()`.

Prefer `e.target` (current DOM) or module-level live values over `this.prop`
inside handlers attached to long-lived nodes.

## 7. Lifecycle and cleanup

Managed views get a real cleanup contract:

```js
mounted() {
  this.cleanup(state.on('catalog page', () => this.load()))
  this.cleanup(() => this.ro?.disconnect())
}

onunmount() {
  // optional imperative cleanup
}
```

- `this.mount()` calls the old view's `onunmount` when it replaces or disposes
  it, then runs every `this.cleanup(fn)` callback and removes the root.
  `dispose()` is reserved for handles.
- `state.on()` returns an unsubscribe function. Register it with
  `this.cleanup(off)`, or call it from `onunmount`.
- `this.onResize(fn, target?)` sets up a `ResizeObserver` and registers its
  disconnect automatically. It passes `{ width, height, entry }` and skips
  duplicate dimensions.
- Static child components declared directly in a template are still not
  tracked. If a static child owns an observer or state listener, make it a
  mounted view or clean up manually.
- Guard in-flight requests: `if (this.disposed || req !== this.req) return`.
- `state.on` dedupes by names + function source; `state.off` must receive the
  same function reference. With the returned `off`, this is no longer
  error-prone.
- A page unload hook is usually unnecessary; browser GC handles the final DOM.
  Do not disconnect observers on `pagehide` if bfcache restore matters.
- BiggerPicture has no public `destroy()`; keep one shared instance and call
  `close()` when the view is replaced or a route changes while it is open.

## 8. State routing details

- `state.navigate({ catalog, page: 1 })` batches two changes into one `fire`
  and one URL update. Prefer it to two setters.
- `state.href(values)` builds a route/query URL for `<a href>` and deep links.
- `route` params use `history.pushState` (back/forward works). `query` params
  use `history.replaceState` by default; pass `{ history: 'push' }` to
  `state.navigate` or set `history: 'push'` in `state.setup` for query history.
- `state` coerces numeric-looking URL strings to numbers (`"103"` → `103`).
  Compare catalog keys with `==` or normalize both sides.
- `state.init({ canonical: true, defaults, valid })` fills missing route
  values, rejects invalid values, and replaces the URL with the canonical
  route. This replaces the manual `history.replaceState` dance for `/`.
- If a view is mounted after `state.init()`, its listener misses the initial
  event. Mount first, then init, or load once from the view's `mounted()`.
- `autolink` and `site.view_transitions` add click interception for `<a>`.
  See the transition section before adding links to a state-driven view.
- Root `index.html` with no `.md` files is treated as an SPA and pulls the
  whole tree into the page asset graph. The runtime now honors the site ignore
  list, so `@shared/server` and skipped test dirs are not added to page
  scripts. Add `app.yaml` excludes only for custom non-browser assets.
- `site.spa: true` makes `nue3 preview` serve `index.html` for extensionless
  routes such as `/gallery/103/1`; without it preview returns 404 on a hard
  refresh while the dev server works.

## 9. View transitions

`site.view_transitions: true` adds `@nue/transitions.js`. Two different modes:

1. **MPA/link mode** — transitions.js intercepts `<a href>`, fetches the page,
   runs `startViewTransition`, pushes history, then the shell remounts and
   `state.init()` restores the view. This is why the `spa` demo works with
   links, but it is a full shell fetch/remount, not an in-place view update.
2. **State-driven view mode** — use buttons/select/range and call
   `document.startViewTransition()` yourself around the final DOM update.
   Avoid `<a>` for these controls unless you accept the full remount.

Managed views have a built-in option:

```js
this.update({ images, pictures, galleryHeight }, { transition: true })
this.mount('gallery', 'article', data, { transition: true })
```

The runtime handles `document.startViewTransition`, the reduced-motion check,
skipping an active transition, and `finished` rejection. `this.busy(true)` sets
`aria-busy="true"` on the view root; style it with a progress cursor:

```css
[aria-busy="true"],
[aria-busy="true"] * {
  cursor: progress !important;
}
```

If you need the manual form:

```js
async load() {
  const files = await get('/images?...')     // fetch first
  const { items, height } = masonry(...)     // layout before snapshot
  const apply = () => this.update({ images: files.images, pictures: items, galleryHeight: height })

  if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return apply()
  }

  this.vt?.skipTransition?.()
  this.vt = document.startViewTransition(apply)
  this.vt.finished.catch(() => {})
}
```

- Fetch **before** the transition so the old view stays visible and the new
  snapshot has real data.
- Compute layout synchronously before `update`, so the new snapshot has final
  coordinates.
- Do not add/remove a loading paragraph inside the transition; it changes the
  snapshot and can replace the measured node. Toggle a cursor class instead:

  ```css
  body.is-loading,
  body.is-loading * {
    cursor: progress !important;
  }
  ```

- Put `view-transition-name` on a stable container (`#gallery`), not on the
  nodes being diffed.
- Respect `prefers-reduced-motion`, skip an active transition, and catch
  `finished` rejections.

## 10. Debug checklist

| Symptom | Likely cause |
| --- | --- |
| Gallery empty until resize | `#gallery` was replaced by a conditional sibling; cached node/RO detached |
| `clientWidth === 0` in load | measured detached node; conditional siblings or `mounted` before insertion |
| `this.mount` target missing on second swap | view root tag differs from target tag |
| `this.mount` result is undefined | running an older runtime; use the returned handle or `this.child(name)` |
| Button uses old max/page | stale handler closure; use live state/module value |
| `state.on` runs after view replacement | missing `dispose` / `state.off` |
| `state.init()` does not load | route does not match current pathname; canonicalize first |
| Double fetch on navigation | `state.init` plus view `mounted` both load; choose one trigger |
| Deep link 404 in `nue3 preview` | set `site.spa: true` (or add a 404 fallback) |
| Dev console error `module specifier "bun"` | custom non-browser assets in the page graph; add `app.yaml` exclude |

## 11. Reference implementation

- `../nue2-layout-masonry/index.html` — shell, route setup, `/dirs`, mount,
  `state.init`, canonical URL.
- `../nue2-layout-masonry/component.html` — mounted gallery, state subscription,
  view-owned fetch, masonry, `ResizeObserver`, BiggerPicture, view transition,
  cursor loading state.
- `../nue2-layout-masonry/site.yaml` — `view_transitions: true`.
- `../nue2-layout-masonry/app.yaml` — server/test excludes.
- `../spa/index.html`, `../spa/table.html` — canonical shell and view fetch.
- `../full/admin/index.html`, `../full/admin/ui/leads.html` — shell mounts global
  data; view subscribes to `state` and updates itself.

Source refs:

- `packages/nuedom/src/dom/node.js` — `mount`, `renderComponent`, event handlers.
- `packages/nuedom/src/dom/diff.js` — positional and keyed child diffing.
- `packages/nuestate/src/state.js` — `pushURLState`, query vs route storage,
  `state.off`.
- `packages/nuekit/client/transitions.js` — link interception and
  `startViewTransition`.
- `packages/nuekit/src/cmd/preview.js` — static preview has no SPA fallback.
