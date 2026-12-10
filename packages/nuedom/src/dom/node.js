
// Nue • (c) 2025 Tero Piirainen & contributors, MIT Licensed

import { domdiff } from './diff.js'

const is_browser = typeof window == 'object'
const DISPOSED = Symbol('nue.disposed')
let activeTransition

function createRenderContext() {
  return { views: new Set(), pending: [], warned: new Set() }
}

function warnOnce(context, key, message) {
  const warned = context.warned || (context.warned = new Set())
  if (warned.has(key)) return
  warned.add(key)
  console.warn(message)
}

function transition(fn) {
  if (!is_browser || !document.startViewTransition) return fn()
  if (typeof matchMedia == 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches) return fn()

  activeTransition?.skipTransition?.()
  const vt = document.startViewTransition(fn)

  // the transitions.js fallback returns whatever fn() returns
  if (!vt?.finished) return vt

  activeTransition = vt
  vt.finished.catch(() => {}).finally(() => {
    if (activeTransition === vt) activeTransition = null
  })
  return vt
}


export function createNode(ast, data={}, opts={}, parent) {
  const { script } = ast
  const cleanups = []
  const context = opts.context || (opts.context = createRenderContext())
  const doc = opts.document || globalThis.document
  let root

  function update(values, options={}) {
    if (self[DISPOSED]) return
    if (values) Object.assign(self, values)

    const run = () => {
      if (fire('onupdate') !== false && root) {
        const next = render(ast, self).firstChild

        // Domino: cannot be swapped (TODO: check with fakedom)
        if (root.parentNode) domdiff(root, next, root.parentNode)
        else domdiff(root.firstChild, next, root)

        fire('updated')
        flushMounted(context)
        flushViews(root, context)
      }
    }

    return options.transition ? transition(run) : run()
  }

  // Object.assign(self, getAttrData(ast, self))
  const self = { ...data, ...opts.globals, ...getAttrData(ast, data), update, parent }

  self.cleanup = fn => {
    if (typeof fn == 'function') cleanups.push(fn)
  }

  self.busy = function(flag = true) {
    const el = self.root
    if (el?.setAttribute) el.setAttribute('aria-busy', flag ? 'true' : 'false')
  }

  self.onResize = function(fn, target) {
    if (typeof ResizeObserver != 'function') return
    if (typeof target == 'string') target = self.root?.querySelector(target)
    target ||= self.root
    if (!target) return

    let last
    const ro = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      if (last && last.width === width && last.height === height) return
      last = { width, height }
      fn({ width, height, entry })
    })

    ro.observe(target)
    self.cleanup(() => ro.disconnect())
    return ro
  }


  if (script) {
    try {
      if (typeof script == 'string') new Function(script).call(self)
      else script.call(self)

    } catch (e) {
      console.error('<script> error:', script, e)
    }
  }

  function fire(name, wrap) {
    const fn = self[name]
    if (wrap?.tagName) root = self.root = wrap
    if (is_browser && fn && typeof fn == 'function') return fn.call(self, self, update)
  }

  function mount(wrap) {
    fire('onmount', wrap)
    const frag = render(ast, self)
    const root = frag.firstChild
    is_browser ? wrap.replaceWith(root) : wrap.appendChild(root)
    fire('mounted', root)
    flushMounted(context)
    flushViews(root, context)
    return root
  }

  function dispose() {
    if (self[DISPOSED]) return
    self[DISPOSED] = true

    try {
      if (typeof self.onunmount == 'function') {
        self.onunmount.call(self)

        if (typeof self.dispose == 'function') {
          console.warn(`[nue] "${self.name || 'component'}" defines both onunmount() and dispose(); onunmount() wins — dispose() is reserved for handles.`)
        }
      } else if (typeof self.dispose == 'function') {
        console.warn(`[nue] "${self.name || 'component'}" uses dispose() as a teardown hook; use onunmount() — dispose() is reserved for handles.`)
        self.dispose.call(self)
      }
    } finally {
      self.busy?.(false)
      cleanups.splice(0).forEach(fn => fn())

      const el = root || self.root
      if (el) {
        const nested = new Set()
        walk(el, node => { if (node._nueHandle) nested.add(node._nueHandle) })
        Object.values(el._nueViews || {}).forEach(entry => nested.add(entry.handle))
        nested.forEach(handle => handle.dispose())
      }

      if (el?.parentNode) el.parentNode.removeChild(el)
    }
  }

  self.mount = function(name, wrap, data, options={}) {
    // mount(name, data, options) when the target is already registered
    if (wrap && typeof wrap == 'object' && !wrap.nodeType && !wrap.tagName && typeof wrap.querySelector != 'function') {
      options = data || {}
      data = wrap
      wrap = undefined
    }

    const key = options.key || name
    const host = root || self.root || self
    const views = host._nueViews || (host._nueViews = {})
    let prev = views[key]

    if (typeof wrap == 'string') wrap = host.querySelector?.(wrap)

    // A previous mount replaced its target. Reuse its root as the new target.
    if (!wrap && prev?.root?.parentNode) wrap = prev.root

    if (!wrap) {
      console.warn(`[nue] mount target not found: "${name}"`)
      return
    }

    if (prev && options.reuse) {
      if (prev.self[DISPOSED]) delete views[key]
      else {
        prev.self.update(data)
        return prev.handle
      }
    }

    let ast = opts.deps?.find(c => name == (c.is || c.tag))
    if (!ast) {
      console.warn(`[nue] component not found: "${name}"`)
      return
    }

    // Convert to <div> without mutating the shared component definition.
    if (ast.is_custom) {
      ast = { ...ast, is: ast.tag, tag: 'div' }
      delete ast.is_custom
    }

    const block = createNode(ast, data, opts, self)
    let mountedRoot

    const run = () => { mountedRoot = block.mount(wrap) }
    options.transition ? transition(run) : run()

    const dispose = () => {
      block.dispose()
      if (views[key]?.handle === handle) delete views[key]
    }

    const handle = {
      name,
      key,
      get root() { return mountedRoot },
      self: block.self,
      update: (values, updateOptions) => block.self.update(values, updateOptions),
      call: (method, ...args) => {
        const fn = block.self[method]
        if (typeof fn != 'function') {
          console.warn(`[nue] "${name}.${method}" is not a function`)
          return
        }
        return fn.apply(block.self, args)
      },
      dispose,
    }

    views[key] = { handle, self: block.self, root: mountedRoot }

    // Dispose the old view after the new one is mounted, so replacing the
    // old root keeps the new view in the same place.
    prev?.handle.dispose()

    return handle
  }

  self.child = function(name, key = name) {
    const host = root || self.root || self
    return host._nueViews?.[key]?.handle
  }


  function render(_ast=ast, data=self) {
    return _ast.text || _ast.fn ? renderText(_ast, data, doc) :
      _ast.some ? renderIf(_ast, data) :
      _ast.for ? renderLoop(_ast, data) :
      _ast.is_view ? renderView(_ast, data) :
      _ast.is_custom ? renderComponent(_ast, data) :
      _ast.tag ? renderTag(_ast, data) :
      createFragment(doc)
  }

  function renderTag(ast, self) {
    const tag = ast.svg ? doc.createElementNS('http://www.w3.org/2000/svg', ast.tag) :
      doc.createElement(ast.tag)

    setAttributes(tag, ast, self)
    if (parent && ast.is_child) setAttributes(tag, parent.ast, parent.self)

    const am = tag.classList.length
    if (am > (opts.max_class_names || 3)) {
      console.error(`More than ${am} class names in class="${tag.classList }"`)
    }

    const cls = tag.classList?.toString()
    if (/[:\[\]]/.test(cls)) {
      console.error(`Invalid characters in class name: ${cls}`)
    }


    ast.handlers?.forEach(h => {
      const name = h.name.slice(2) // onclick --> click

      tag.addEventListener(name, function(e) {
        if (name == 'submit') e.preventDefault()
        exec(h.h_fn, self, e)
        update()
      })
    })

    ast.children?.forEach((child, i) => {
      if (child.slot) {
        // slot content from opts
        if (opts.slot) return tag.appendChild(renderHTML(opts.slot, doc))

        parent?.ast.children?.forEach((node, i) => {
          tag.appendChild(render(node, parent.self))
          addSpace(tag, node, parent.ast.children[i + 1], doc)
        })
      } else {
        tag.appendChild(render(child, self))
      }
      addSpace(tag, child, ast.children[i+1], doc)
    })

    const frag = createFragment(doc)
    frag.appendChild(tag)
    return frag
  }


  function renderIf(ast, self) {

    const child = ast.some.find(el => {
      const fn = el.if || el['else-if']
      if (fn) {
        const ret = exec(fn, self)
        return ret && ret != '[Error]'
      } else if (el.else) {
        return true
      }
    })

    if (!child) return createFragment(doc)

    if (child.tag == 'template') {
      const frag = createFragment(doc)
      child.children.forEach(node => {
        frag.appendChild(render(node, self))
      })
      return frag
    } else {
      return render(child, self)
    }
  }

  function renderLoop(impl, self) {
    const ast = { ...impl }
    const { keys, is_entries, index, fn } = ast.for
    delete ast.for

    const items = exec(fn, self) || []
    const frag = createFragment(doc)
    const is_template = ast.tag == 'template'

    items.forEach((item, i) => {
      // set loop variables
      const child = { ...self }
      if (index) child[index] = i
      if (keys[1]) keys.forEach((key, i ) => child[key] = item[is_entries ? i : key])
      else child[keys[0]] = item

      if (is_template) {
        ast.children.forEach(node => {
          frag.appendChild(render(node, child))
        })
      } else {
        frag.appendChild(render(ast, child))
      }
    })
    return frag
  }

  function renderComponent(ast, self) {

    const attr_data = getAttrData(ast, self)

    // render function?
    const fn = opts.fns && opts.fns[ast.tag]
    if (fn) return renderHTML(fn({ ...attr_data, ...self }, opts), doc)

    // find component
    const comp = findComponent(ast, self)

    // A registered custom element is native browser UI, not a missing Nue
    // component. Render it through the normal tag path so it keeps its
    // attributes, children and custom-element upgrade.
    if (!comp) {
      const is_native = typeof customElements != 'undefined' && customElements.get(ast.tag)
      if (is_native) return renderTag({ ...ast, is_custom: false }, self)
      return renderHTML(renderClientStub(ast.tag, attr_data), doc)
    }

    // keyed static components get a managed view boundary
    if (ast.attr?.some(a => a.name == 'key' && !a.is_data)) {
      const name = ast.is || ast.tag
      return renderView({ ...ast, is: name, is_view: true }, self)
    }

    if (is_browser && 'key' in attr_data) {
      const name = ast.is || ast.tag
      warnOnce(context, `data-key:${name}`,
        `[nue] component "${name}" receives a data prop named "key"; this is easy to confuse with the boundary key. Rename it (id/itemKey) or pass it via :data.`)
    }

    const tag = ast.mount && ast.tag != 'template' ? ast.tag : comp.is ? comp.tag : 'div'

    const block = createNode(
      { ...comp, tag, is_custom: false, is_child: true },
      attr_data,
      opts,
      createNode(ast, self, opts, parent)
    )
    block.name = ast.is || ast.tag

    if (is_browser) {
      const warned = context.warned || (context.warned = new Set())
      const name = block.name

      if (!warned.has(name) && (block.self.mounted || block.self.onunmount || block.self.dispose)) {
        warned.add(name)
        console.warn(`[nue] "${name}" is a static component with mounted/cleanup; use <view> or key to keep its lifecycle across parent re-renders.`)
      }
    }

    const frag = block.render()
    block.fire('onmount', frag.firstChild)

    if (is_browser) context.pending.push(block)
    else block.fire('mounted')

    return frag
  }

  function renderView(ast, self) {
    const data = {}
    let name = ast.is
    let key
    let transition = false
    let has_key = false
    let has_data_key = false

    if (!opts.deps?.some(c => name == (c.is || c.tag))) {
      const dynamic = self[name]
      if (typeof dynamic == 'string' && dynamic) name = dynamic
    }

    ast.attr?.forEach(a => {
      const val = a.fn ? exec(a.fn, self) : a.val

      if (a.name == 'key') {
        if (a.is_data) has_data_key = true
        else has_key = true
        key = val
      } else if (a.name == 'transition') transition = a.is_data ? !!val : true
      else if (a.is_data) data[a.name] = val
    })

    if (is_browser) {
      if (has_data_key && has_key) {
        warnOnce(context, `view-key-both:${name}`,
          `[nue] <view :is="${name}"> has both key and :key; the boundary key becomes order-dependent. Use only key for the boundary.`)
      } else if (has_data_key) {
        warnOnce(context, `view-key:${name}`,
          `[nue] <view :is="${name}"> uses :key as the boundary key. Use key="..." for identity; :key is for data.`)
      }
    }

    const payload = data.data && typeof data.data == 'object' ? { ...data.data } : data
    delete payload.data
    delete payload.key
    delete payload.transition

    // A comment is a DOM-transparent boundary: it is valid in ul/table/select,
    // creates no box, and serializes identically on the server and the client.
    const placeholder = doc.createComment(`nue-view:${name}`)
    placeholder._nueKey = key
    placeholder._nueView = {
      name,
      key,
      data: payload,
      transition,
      opts,
      parent: self,
    }

    const frag = createFragment(doc)
    frag.appendChild(placeholder)
    return frag
  }

  function findComponent(ast, self) {
    let { mount, tag } = ast
    if (mount) tag = mount.fn ? exec(mount.fn, self) : mount.val
    return opts.deps?.find(c => c != ast && tag == (c.is || c.tag))
  }

  return {
    mount, update, render, ast, self, fire, dispose, get root() { return root },
  }
}

function mountView(node, view, context) {
  const ctx = context || view.opts.context || createRenderContext()
  const parent = node.parentNode
  if (!parent) return

  let ast = view.opts.deps?.find(c => view.name == (c.is || c.tag))
  if (!ast) {
    console.warn(`[nue] view component not found: "${view.name}"`)
    return
  }

  // Convert to <div> without mutating the shared component definition.
  if (ast.is_custom) {
    ast = { ...ast, is: ast.tag, tag: 'div' }
    delete ast.is_custom
  }

  const block = createNode(ast, view.data, view.opts, view.parent)
  const frag = block.render()
  const roots = Array.from(frag.childNodes)
  const root = roots.find(child => child.nodeType == 1)

  if (!root) {
    console.warn(`[nue] view "${view.name}" rendered no root`)
    parent.removeChild(node)
    return
  }

  if (roots.filter(child => child.nodeType == 1).length > 1) {
    console.warn(`[nue] view "${view.name}" has multiple roots; only the first is managed`)
  }

  block.fire('onmount', root)

  const run = () => {
    for (const child of roots) parent.insertBefore(child, node)
    parent.removeChild(node)
    block.fire('mounted', root)
  }

  view.transition ? transition(run) : run()
  flushMounted(ctx)

  root._nueView = view
  root._nueKey = view.key
  root.setAttribute?.('data-nue-view', view.name)
  if (is_browser) focusAutofocus(root)

  const handle = {
    name: view.name,
    key: view.key,
    get root() { return root },
    node: root,
    nodes: roots,
    self: block.self,
    wrapper: root,
    view,
    update: (data, options) => {
      block.self.update(data, options)
      root.setAttribute?.('data-nue-view', view.name)
    },
    call: (method, ...args) => {
      const fn = block.self[method]
      if (typeof fn != 'function') {
        console.warn(`[nue] "${view.name}.${method}" is not a function`)
        return
      }
      return fn.apply(block.self, args)
    },
    dispose: () => {
      block.dispose()

      for (const child of roots) {
        if (child.parentNode) child.parentNode.removeChild(child)
      }

      if (root._nueHandle === handle) root._nueHandle = null
      delete root._nueView
      delete root._nueKey
      ctx.views.delete(handle)

      const host = view.parent?.root || view.parent
      const views = host?._nueViews
      if (views?.[handle.key || handle.name]?.handle === handle) {
        delete views[handle.key || handle.name]
      }
    },
  }

  root._nueHandle = handle
  ctx.views.add(handle)

  const host = view.parent?.root || view.parent
  if (host) {
    const views = host._nueViews || (host._nueViews = {})
    views[handle.key || handle.name] = { handle, self: block.self, root }
  }

  return handle
}

export function focusAutofocus(root) {
  const target = root?.querySelector?.('[autofocus]')
  target?.focus?.()
  return target
}

function flushMounted(context) {
  if (!context) return
  const debug = is_browser && window.__NUE_DEBUG__

  for (const block of context.pending.splice(0)) {
    const el = block.root

    if (el?.isConnected) {
      if (debug && !el.clientWidth && !el.clientHeight) {
        console.warn(`[nue] "${block.name}" mounted with zero size`)
      }
      block.fire('mounted')

    } else {
      if (debug) {
        console.warn(`[nue] static component "${block.name}" was re-created; use <view> or key`)
      }
      block.dispose()
    }
  }
}

function flushViews(root, context) {
  if (!root || !context) return

  const nodes = []
  walk(root, node => { if (node._nueView) nodes.push(node) })

  for (const node of nodes) {
    if (!node._nueView) continue

    const view = node._nueView
    let handle = node._nueHandle

    if (handle && handle.view === view) continue

    if (handle && (handle.name != view.name || handle.key != view.key)) {
      handle.dispose()
      handle = null
    }

    if (handle) {
      handle.view = view
      handle.update(view.data, { transition: view.transition })
    } else {
      mountView(node, view, context)
    }
  }

  for (const handle of context.views) {
    const node = handle.node
    if (!node?._nueView || !node.parentNode) handle.dispose()
  }
}

function walk(el, fn) {
  fn(el)
  if (el.childNodes) for (const child of el.childNodes) walk(child, fn)
}

function renderText(ast, self, doc) {
  const val = ast.fn ? exec(ast.fn, self) : ast.text || ''
  return ast.html ? renderHTML(val, doc) : doc.createTextNode(val)
}

function getAttrData(ast, self) {

  const ret = {}
  ast.attr?.forEach(a => {
    const val = a.fn ? exec(a.fn, { ...self, $concat }) : a.val
    if (a.name == 'bind') {
      if (typeof val == 'object') Object.assign(ret, val)
    } else {
      ret[a.name] = val
    }
  })
  return ret
}

function setAttributes(el, ast, self) {
  const vars = []

  ast.attr?.forEach(a => {
    if (a.is_data) return
    let { name, val, fn } = a
    if (fn) val = exec(fn, { ...self, $concat })

    // key is diff metadata, not an HTML attribute
    if (name == 'key') {
      el._nueKey = val
      return
    }

    if (a.is_var) {
      vars.push({ name, val })
    } else if (a.bool) {
      if (val) el.setAttribute(name, '')
    } else if (name == 'class') {
      el.classList.add(...val.trim().split(/ +/))
    } else {
      el.setAttribute(name, val)
    }
  })

  if (vars.length) {
    el.setAttribute('style', vars.map(v => `--${v.name}:${v.val};`).join(''))
  }
}

function exec(fn, self, e) {
  try {
    if (typeof fn == 'string') fn = new Function('_', '$e', 'return ' + fn)
    const val = fn(self, e)

    return val == null ? '' : Number.isNaN(val) ? 'N/A' : val
  } catch (e) {
    console.error('Nue error:', e.message)
    return '[Error]'
  }
}

function renderHTML(html, doc = globalThis.document) {
  // DocumentFragment is not an Element: `frag.innerHTML = ...` is a plain
  // property assignment in browsers and does not parse HTML. Use a template
  // element so client stubs and `{{ html }}` render real nodes.
  if (typeof doc.createElement == 'function') {
    const template = doc.createElement('template')
    if (template.content) {
      template.innerHTML = html || ''
      return template.content
    }
  }

  // Minimal fake-DOM fallback: it serializes assigned HTML as a text node.
  const frag = doc.createDocumentFragment()
  frag.innerHTML = html || ''
  return frag
}

function $concat(obj) {
  return Object.keys(obj).map(key => obj[key] ? key : '').filter(key => !!key).join(' ')
}

function createFragment(doc = globalThis.document) {
  return doc.createDocumentFragment()
}

function addSpace(to, child, next, doc = globalThis.document) {
  if (child.tag && next?.tag || child.fn && next?.fn) {
    to.appendChild(doc.createTextNode(' '))
  }
}

function renderClientStub(tag, self) {
  const json = JSON.stringify(self)
  const js = json != '{}' ? `<script type="application/json">${json}</script>` : ''
  return `<${tag} nue="${tag}"></${tag}>${js}`
}

