
# HTML syntax
Nue extends standard HTML with expressions, control flow, and components. Everything works on both server and client unless marked **client-only**.

## Standard HTML
Every HTML document is a valid Nue document:

```html
<!doctype html>

<html>
  <head>...</head>

  <body>
    <article>
      <button onclick="history.go(-1)">Back</button>
      <button popovertarget="confirm-delete">Delete</button>
    </article>

    <dialog id="confirm-delete">
      <h2>Delete user?</h2>
    </dialog>
  </body>
</html>
```


## Expressions
Insert dynamic values with curly brackets:

```html
<!-- text content -->
<span>{ username }</span>

<!-- JavaScript expressions -->
<p>{ username.toUpperCase() }</p>

<!-- unescaped HTML -->
<div>{{ markdown(description) }}</div>
<div>{{ renderContent(article) }}</div>

<!-- triple brackets also supported -->
<div>{{{ userSubmittedContent }}}</div>

```




## Attributes
Dynamic attributes use the same expression syntax:

```html
<!-- attribute values -->
<time datetime="{ date.toISOString() }">

<!-- boolean attributes (falsy values remove the attribute) -->
<button disabled="{ is_disabled }">

<!-- class name interpolation -->
<div class="gallery { type }">

<!-- conditional classes -->
<div class="[ is-active: isActive, has-error: hasError ]">

<!-- combine static and dynamic -->
<div class="gallery { type } [ is-active: isActive ]">
```


## Loops
Render lists with `:each`:

```html
<!-- basic loop -->
<li :each="item in items">{ item.name }</li>

<!-- with index -->
<li :each="item, i in items">
  { i }: { item.name }
</li>

<!-- destructuring -->
<li :each="{ name, price } in products">
  { name } costs { price }
</li>

<!-- loop objects -->
<li :each="[key, val] in Object.entries(data)">
  { key } = { val }
</li>

<!-- template loops (no wrapper element) -->
<dl>
  <template :each="term in glossary">
    <dt>{ term.word }</dt>
    <dd>{ term.definition }</dd>
  </template>
</dl>
```

Use `key` when a list can reorder or when its items own observers, state
listeners, or focus. Keyed children keep their DOM nodes across updates:

```html
<li :each="item in items" key="{ item.id }">{ item.name }</li>
```

Without keys, children are matched by position. See
[declarative views](#declarative-views) for component-level stable mounting.

### `key` vs `:key`

- `key` (plain, including `key="{ expr }"`) is **DOM identity**. It tells the
  diff which node to move/reuse and marks a managed view boundary. It is not
  written to HTML as an attribute.
- `:key` is a regular **data prop named "key"** on a static component. It is not
  a boundary key.

```html
<li :each="item in items" key="{ item.id }">{ item.name }</li>
<item-card key="card" :key="item.id"/>
```

In the second line `key="card"` is the boundary and `:key="item.id"` is data.
That is legal but easy to misread; prefer a different data prop name
(`itemKey`, `id`) and pass it with `:itemKey`.

> **Legacy quirk:** on `<view>`, `:key` is currently treated as the boundary key
> (and dev mode warns). Use `key` for the view boundary and `:data` for data.
> Do not use both `key` and `:key` on the same `<view>`: the winner becomes
> attribute-order-dependent.


## Conditionals
Control rendering with `:if`:

```html
<p :if="count > 100">Too many!</p>
<p :else-if="count > 10">Getting there</p>
<p :else>{ count } items</p>

<!-- combine with loops (condition evaluated first) -->
<ul :if="items.length">
  <li :each="item in items">{ item }</li>
</ul>
<p :else>No items</p>
```


## Components
Reusable pieces of UI:

```html
<!-- define a component -->
<product-card>
  <h3>{ name }</h3>
  <p>{ price }</p>

  <script>
    // default values
    this.name = 'Untitled'
    this.price = 0
  </script>
</product-card>

<!-- use the component -->
<product-card/>

<!-- pass properties -->
<product-card :name="Coffee" :price="12"/>

<!-- pass data variables -->
<product-card :name="productName" :price="productPrice"/>

<!-- shorthand (passes the name and price variables) -->
<product-card :name :price/>

<!-- regular attributes (no colon prefix) are rendered -->
<product-card id="featured" class="highlight"/>

<!-- loop components -->
<product-card :each="item in products" :bind="item"/>
```

### Component root element
Components default to `<div>` wrapper. Change with `:is`:

```html
<!-- this component renders as <figure> -->
<image-card •:is="figure"•>
  <img src="{ url }">
  <figcaption>{ caption }</figcaption>
</image-card>
```


## Event handlers
**Client-only** - Handle user interactions:

```html
<counter>
  <button :onclick="count++">{ count }</button>

  <script>
    this.count = 0
  </script>
</counter>

<!-- method handlers -->
<counter>
  <button :onclick="increment">+</button>
  <button :onclick="decrement">-</button>
  <p>Count: { count }</p>
  <p>Double: { double }</p>

  <script>
    this.count = 0

    increment() {
      this.count++
    }

    decrement() {
      if (this.count > 0) this.count--
    }

    // getter methods are supported
    get double() {
      return this.count * 2
    }
  </script>
</counter>

<!-- event object -->
<form :onsubmit="handleSubmit">
  <script>
    handleSubmit(e) {
      // forms automatically call e.preventDefault()
      console.log('Submitted:', e.target)
    }
  </script>
</form>
```


## Lifecycle methods
**Client-only** - Run code at specific moments:

```html
<user-profile>
  <h2>{ user.name }</h2>

  <script>
    // before mounting to DOM
    onmount() {
      console.log('About to mount')
    }

    // after mounting to DOM
    mounted() {
      console.log('Mounted!')
    }

    // before updating
    onupdate() {
      console.log('About to update')
    }

    // after updating
    updated() {
      console.log('Updated!')
    }
  </script>
</user-profile>
```


### Manual updates
**Client-only** - Trigger component re-render with new data:

```javascript
this.update(data)
```

Event handlers update automatically, but async operations or external events (like web socket messages) need manual updates:


```html
<script>
  async mounted() {
    const data = await fetch('/api/user')
    const user = await data.json()

    // Manual update required after async operations
    this.update({ user })
  }
</script>
```


## Dynamic mounting
**Client-only** - Mount components programmatically inside a single-page app:

```javascript
const view = this.mount(name, target, data, options)
```

**name** - Component name

**target** - DOM element or CSS selector. After the first mount the target is
optional: when the original target was replaced, the previous view root is used.

**data** - Optional data to pass to the component

**options** - `{ reuse, key, transition }`:
- `reuse: true` updates the existing view instead of remounting it
- `key` allows several views of the same component under one parent
- `transition: true` wraps the mount in `document.startViewTransition`

`this.mount()` returns a view handle:

```javascript
view.root      // component root element
view.self      // component data and methods
view.update(data, { transition: true })
view.call('layout')       // imperative parent → child command
view.dispose()            // run onunmount + cleanup, remove root
```

```html
<my-app>

  <article/>

  <script>
    state.on('id', ({ id }) => {
      this.view = this.mount(id ? 'user-details' : 'user-list', 'article')
    })
  </script>

</my-app>
```

Repeated mounts can update in place:

```js
this.mount('gallery', 'article', { catalogs })
this.mount('gallery', { images }, { reuse: true })
```

`this.child(name)` returns the handle of a mounted view without keeping the
original return value:

```js
this.child('gallery')?.call('layout')
```

Imperative calls are for commands (focus, open, layout, scroll), not for data
flow. Data flows down through props; changes flow up through `state` or
callbacks. There is no general `ref` system for static children.

See [single-page apps](/docs/single-page-apps) for routing patterns.


## Declarative views
`<view>` is a stable mount point for a dynamic component. It is the declarative
counterpart of `this.mount()`:

```html
<view :is="gallery" :catalogs :error transition/>
```

- `:is` names the component, or a data property that resolves to a component
  name (`<view :is="viewName"/>`).
- `:prop` attributes become component data. `:data="{ ... }"` spreads an object.
- `transition` wraps the mount/update in a view transition.
- `key` allows several views of the same component in a list.
- `<view>` is a DOM-transparent comment anchor. After mounting, the document
  contains only the component root (marked with `data-nue-view`); there is no
  wrapper element and no `display: contents`.
- `this.child('gallery')` returns the view handle with `call`, `update`, and
  `dispose`.

A static component with a plain `key` gets the same managed boundary:

```html
<gallery key="gallery" :catalogs/>
```

Use the plain attribute for the boundary; `:key` is component data.

`<view>` and keyed static components mount after the parent is inserted, update
in place when their data changes, and dispose when they are removed. Prefer
them over an unkeyed static child when the child owns observers, state
listeners, or other imperative resources:

```html
<main>
  <view :is="gallery" :catalogs/>
  <script>
    async mounted() {
      this.update({ catalogs: await get('/dirs') })
      state.init()
    }
  </script>
</main>
```

Unkeyed static children still use the normal inline path. Their `mounted()` now
runs after insertion, but the component instance is re-created when the parent
re-renders. Set `window.__NUE_DEBUG__ = true` to see warnings when a static
component is re-created or mounts with zero size.


## Shared scripts
Define functions and data for multiple components:

```html
<!-- top-level script -->
<script>
  // available to all components
  const TAX_RATE = 0.08

  function formatPrice(num) {
    return '$' + num.toFixed(2)
  }
</script>

<!-- use in components -->
<product-card>
  <p>{ formatPrice(price) }</p>
  <p>Tax: { formatPrice(price * TAX_RATE) }</p>

  <script>
    this.price = 10
  </script>
</product-card>

<!-- another component definition -->
<shopping-cart>
  <p>{ formatPrice(price) }</p>

  <script>
    // ...
  </script<
</shopping-cart>
```


## JavaScript imports
**Client-only** - Import external modules:

```html
<script>
  import { formatDistance } from './utils.js'
  import { store } from './store.js'
</script>

<!-- imported functions available in templates -->
<article>
  <time>{ formatDistance(date) }</time>
  <p>Cart items: { store.cart.length }</p>
</article>
```


## Passthrough scripts
**Server-only** - Scripts with `type` or `src` pass through unchanged:

```html
<!-- these render as-is to the client -->
<script src="/analytics.js"></script>

<script type="module">
  console.log('This runs on the client')
</script>
```


## Slots
Component composition pattern:

```html
<!-- component with slot -->
<card>
  <div class="card">
    <slot/>
  </div>
</card>

<!-- using the slot -->
<card>
  <h2>This goes inside the card</h2>
  <p>So does this</p>
</card>

<!-- multiple instances -->
<card :each="post in posts">
  <h2>{ post.title }</h2>
  <p>{ post.excerpt }</p>
</card>
```


## CSS variables
Pass design tokens without inline styles:

```html
<!-- renders as style="--spacing: 2rem" -->
<section --spacing="2rem">
  <style>
    section {
      padding: var(--spacing);
    }
  </style>
</section>

<!-- dynamic values -->
<div --columns="{ columnCount }">
```

No inline styles or class overloading. Your design system stays the single source of truth.
