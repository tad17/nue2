---
name: Nue internals
description: Nue compiler and runtime internals in nuedom — tokenizer, AST and is_custom, render dispatch, component resolution, client stubs, DOM diffing, fake DOM, slots, and Web Components interop. Use when analyzing or changing how Nue parses or renders HTML and components.
---

# Nue internals (nuedom)

Source-level map so the same repository archaeology is not repeated every session.

**Verify against the current repo before asserting something as fact.** These notes
originate from an older project dump; the repo has moved on (package metadata currently
says `nue3-kit 3.1.0-beta-tad17`). Treat "the dump said" and "the source says" as
different claims.

Package directory vs published name:

| Directory | Package |
| --- | --- |
| `packages/nuedom` | `nuedom` |
| `packages/nuekit` | `nue3-kit` (bin `nue3`) |
| `packages/nuemark` | `nuemark` |
| `packages/nueglow` | `nue-glow` |
| `packages/nueserver` | `nue-edgeserver` |
| `packages/nuestate` | `nuestate` |
| `packages/nueyaml` | `nueyaml` |

## Mental model

```text
HTML source
  -> tokenizer
  -> AST
  -> custom/native classification
  -> runtime render dispatch
  -> real DOM
  -> direct DOM diff
```

Nue is DOM-first ("HTML first UI assembly"), not VDOM-first. Never explain it with
React/Vue/Svelte concepts (refs, hooks, slots/emit, nextTick, component lifecycle).

## Start in the right layer

- "What does Nue do with an HTML tag?" -> `nuedom`, not `nuekit`.
- "How does an HTML file become a served page?" -> `nuekit` (see `nuekit-build` skill),
  then `nuedom`.
- Browser mounting -> `nuekit/client/mount.js` -> `/@nue/nue.js` -> `nuedom.mount()`.

Page trace:

```text
nuekit
  -> asset.parse()
  -> compiler/parser
  -> asset.components()
  -> renderHTML()
  -> renderNue()
  -> nuedom
```

## Tokenizer

`packages/nuedom/src/compiler/tokenizer.js`, entry `tokenize(template)`.

Recognizes: HTML comments, `<script>`, ordinary tags, `{...}` / `{{...}}` / `{{{...}}}`
expressions, text.

Tokenization does not decide native vs component. That happens in `createAST()`.

## AST and `is_custom`

`packages/nuedom/src/compiler/ast.js`, `createAST(block, imports)`; the opening tag is parsed
by `parseOpeningTag()`.

```js
if (SVG_TAGS includes tagName) {
  comp.svg = true
} else if (tagName.includes('-') || !HTML5_TAGS.includes(tagName)) {
  comp.is_custom = true
}
```

In this snapshot:

- any tag with `-` is "custom";
- any tag not in `HTML5_TAGS` is "custom";
- SVG is separate.

So "unknown HTML" and "custom component" collapse into one AST category. This is the root
of the Web Components question.

## Render dispatch

`packages/nuedom/src/dom/node.js`, inside `createNode()`:

```js
function render(_ast = ast, data = self) {
  return _ast.text || _ast.fn ? renderText(_ast, data) :
    _ast.some ? renderIf(_ast, data) :
    _ast.for ? renderLoop(_ast, data) :
    _ast.is_custom ? renderComponent(_ast, data) :
    _ast.tag ? renderTag(_ast, data) :
    createFragment()
}
```

Consequences: native tags -> `renderTag()`; `is_custom` -> `renderComponent()`; an unknown
`<foo-bar>` never naturally reaches `document.createElement('foo-bar')`.

## Native tag rendering

`renderTag()` does `document.createElement(ast.tag)` (or `createElementNS` for SVG), then
`setAttributes()`, event handlers, children, Nue slot handling, and returns a fragment.

This is exactly what a Web Component needs: original tag name, attributes, and children.

## Component resolution

`renderComponent()` (simplified):

```js
const attr_data = getAttrData(ast, self)

const fn = opts.fns && opts.fns[ast.tag]
if (fn) return renderHTML(fn({ ...attr_data, ...self }, opts))

const comp = findComponent(ast, self)
if (!comp) return renderHTML(renderClientStub(ast.tag, attr_data))

const tag = ast.mount && ast.tag != 'template' ? ast.tag
  : comp.is ? comp.tag : 'div'

const block = createNode(
  { ...comp, tag, is_custom: false, is_child: true },
  attr_data, opts, createNode(ast, self, opts, parent)
)
```

```js
function findComponent(ast, self) {
  let { mount, tag } = ast
  if (mount) tag = mount.fn ? exec(mount.fn, self) : mount.val
  return opts.deps?.find(c => c != ast && tag == (c.is || c.tag))
}
```

The real criterion is membership in `opts.deps` (or a `mount` match), not "has a dash".
`is_custom` only routes into this path.

## Missing component -> client stub

```js
function renderClientStub(tag, self) {
  const json = JSON.stringify(self)
  const js = json != '{}'
    ? `<script type="application/json">${json}</script>` : ''
  return `<${tag} nue="${tag}"></${tag}>${js}`
}
```

It drops original attributes and children and adds a Nue `nue` marker. This is a Nue client
bootstrap protocol, not a transparent Web Component fallback.

## Root normalization (special case)

Unknown nested tags become stubs, but unresolved custom **roots** become `<div>`:

- `packages/nuedom/src/nue.js` `mount()`:

  ```js
  if (ast.is_custom) ast = { ...ast, is_custom: false, tag: 'div' }
  ```

- `packages/nuedom/src/dom/render.js` `mountAST()`:

  ```js
  const dep = opts.deps?.find(c => ast.tag == (c.is || c.tag))
  if (ast.is_custom && (!dep && !ast.mount || ast == dep)) {
    ast = Object.assign({}, ast)
    delete ast.is_custom
    ast.tag = 'div'
  }
  ```

Keep nested vs root behavior separate in any change.

## Fake/server DOM caveat

`packages/nuedom/src/dom/fakedom.js` is minimal: its `innerHTML` setter has a TODO and
treats HTML as text. `renderHTML()` relies on `frag.innerHTML = html`, and the serializer
emits text-node contents raw. So the stub string path is a serialization shortcut, not
proof of a full HTML parser. Test browser DOM and fake/server DOM separately.

## Web Components interop

Current chain: custom-looking tag -> `is_custom` -> `renderComponent()` -> `findComponent()`
-> `renderClientStub()` if absent.

Desired model:

```text
matching Nue component -> existing Nue machinery
otherwise              -> native DOM element, original tag
```

`renderTag()` already implements the needed operation, so the smallest change is in
`renderComponent()` (or in the custom-tag resolution policy), not a new renderer.

A correct fallback preserves: original tag, attributes, children, event/property handling,
and DOM identity across updates.

Pitfalls:

- **Diff identity:** `domdiff()` (`packages/nuedom/src/dom/diff.js`) reuses nodes with the
  same tag; converting to `div` or changing the tag destroys Custom Element lifecycle.
- **Attributes vs properties:** `setAttributes()` writes attributes. Do not silently map
  everything to JS properties; treat property bridging as a separate decision.
- **Slots:** Nue's `slot` in `renderTag()` is Nue machinery, not native `<slot>` semantics.
  Native light-DOM children should stay children of the custom element.
- **Upgrade timing:** `customElements.define()` can upgrade before or after element creation;
  behavior still depends on when libraries load and what they observe.
- **`nue="..."` marker:** an implementation detail of Nue's stub protocol; a clean fallback
  should not manufacture it.

Do **not** use these terms interchangeably:

- **Nue custom component** — resolves against `opts.deps`, uses Nue data/slots/mount.
- **Web Component** — browser Custom Element registered via `customElements.define`.
- **Unknown tag** — no Nue definition; currently becomes a client stub.

## Minimal experiment before a broad change

```html
<my-component answer="42"><span>Hello</span></my-component>
```

```js
class MyComponent extends HTMLElement {
  connectedCallback() {
    console.log(this.getAttribute('answer'), this.innerHTML)
  }
}
customElements.define('my-component', MyComponent)
```

Compare: current behavior; fallback to `renderTag()`; a real Nue component with the same tag.
Check final DOM, attributes, children, upgrade, updates, HMR/remount, server HTML, hydration.
Do not judge success by `outerHTML` alone.

## Where to investigate

```text
packages/nuedom/src/compiler/ast.js        is_custom assignment
packages/nuedom/src/dom/node.js            render, renderComponent, findComponent,
                                           renderTag, renderClientStub
packages/nuedom/src/dom/render.js          renderNue, mountAST
packages/nuedom/src/nue.js                 mount
packages/nuekit/client/mount.js            mountAll, importComponents
```

Likely smallest patch: `renderComponent()` — found -> Nue path, absent -> native element.
Check existing tests and call sites first.

## Architectural guardrails

- no VDOM;
- no React/Vue-style lifecycle;
- no large Web Components dependency;
- prefer `document.createElement()`;
- keep the AST simple;
- keep `opts.deps` as the component registry;
- preserve standard DOM semantics.

## Source-analysis checklist

1. Locate the package.
2. Locate the AST/compiler entry.
3. Trace render dispatch.
4. Trace the DOM operation.
5. Check browser and fake/server DOM.
6. Check `nuekit` only after `nuedom`.
7. Separate "source says" from "intended design".
8. Prefer the smallest existing mechanism.
9. Check tests and call sites before assuming safety.

## Compiler/runtime files

```text
packages/nuedom/src/compiler/tokenizer.js
packages/nuedom/src/compiler/ast.js
packages/nuedom/src/compiler/document.js
packages/nuedom/src/dom/node.js
packages/nuedom/src/dom/diff.js
packages/nuedom/src/dom/render.js
packages/nuedom/src/dom/fakedom.js
packages/nuedom/src/nue.js
```

## User context

- The user works with this fork (commonly "Nue2") and has deliberately dropped Web Awesome
  as an architectural dependency. Do not recommend Web Awesome by default.
- `oat ui` was tested with Nue and preserves reactivity/flow (popover, dialog); considered
  beta but promising.
- Code examples must use real Nue mechanisms; no invented APIs; prefer flat DOM, standard
  APIs, and Web Components where they fit; avoid unnecessary abstraction.
- Version caution: old notes cite nuedom 0.1.1, nuemark 0.7.0, nuekit 2.1.1-beta.3,
  nue-glow 0.2.5, local Nue 2.0.1-beta.3 / Bun 1.3.14. Current repo metadata differs.
  Verify before quoting versions.
