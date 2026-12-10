
if (typeof global == 'object') global.window = null

const CONTEXTS = ['path_params', 'query', 'session', 'local', 'emit_only', 'memory']

let memory = {}
let fns = []
let opts
let autolinkOff

export const api = {

  setup(args={}) {
    const { route='', query=[], memory=[], defaults={} } = args
    opts = {...args, path_params: getRouteParams(route), route, query, memory, defaults }
    if (window) {
      autolinkOff?.()
      autolinkOff = opts.autolink ? autolink() : null
      globalThis.removeEventListener?.('popstate', onpopstate)
      globalThis.addEventListener?.('popstate', onpopstate)
    }
  },

  get data() {
    const defaults = opts?.defaults || {}
    return translate(!window ? { ...defaults, ...memory } : {
      ...defaults,
      ...getStoreData(sessionStorage),
      ...getStoreData(localStorage),
      ...getURLData(location),
      ...memory
    })
  },

  on(names, fn) {
    const i = getFnIndex(names, fn)
    const entry = { names, fn }
    if (i >= 0) fns[i] = entry
    else fns.push(entry)
    return () => api.off(names, fn)
  },

  off(names, fn) {
    const i = getFnIndex(names, fn)
    if (i >= 0) fns.splice(i, 1)
  },

  emit(name, val) {
    if (opts.emit_only?.includes(name)) {
      fire({ [name]: val })
    }
  },

  set(data, is_popstate, options={}) {
    const { changes, at } = getChanges(this.data, data)

    if (at.size) {
      save(changes)
      fire(changes)
      if (window && !is_popstate) pushURLState(at, { ...api.data, ...changes }, options)
    }
  },

  navigate(data, options={}) {
    api.set(data, false, options)
    return api.data
  },

  href(values={}) {
    const data = translate({ ...opts.defaults, ...api.data, ...values })
    const path = opts.route ? renderPath(opts.route, data) :
      (typeof location != 'undefined' ? location.pathname : '')
    const search = opts.query[0] ? renderQuery(opts.query, data) : ''
    return (path || '/') + search
  },

  init(options={}) {
    opts ||= {}
    if (options.defaults) opts.defaults = { ...opts.defaults, ...options.defaults }
    if (options.valid) opts.valid = { ...opts.valid, ...options.valid }
    if (options.canonical != null) opts.canonical = options.canonical

    const data = getURLData(location)
    const defaults = opts.defaults || {}
    const valid = opts.valid || {}

    for (const key in defaults) {
      if (data[key] == null) data[key] = defaults[key]
    }

    for (const key in valid) {
      const allowed = valid[key]
      if (data[key] != null && !allowed.some(val => val == data[key])) {
        if (defaults[key] == null) delete data[key]
        else data[key] = defaults[key]
      }
    }

    if (opts.canonical && typeof history != 'undefined' && typeof location != 'undefined') {
      const url = api.href(data)
      const current = location.pathname + location.search
      if (url && url != current) history.replaceState(null, '', url)
    }

    fire(data)
  },

  clear() {
    memory = {}
    fns = []
    if (window) {
      autolinkOff?.()
      autolinkOff = null
      globalThis.removeEventListener?.('popstate', onpopstate)
    }
  },
}


// proxy
export const state = new Proxy(api, {
  get(api, prop) {
    return api[prop] || api.data[prop]
  },

  set(api, prop, val) {
    if (api[prop]) console.error(`(fail) cannot override state.${prop}`)
    api.set({ [prop]: val })
    return true
  }
})


function translate(obj) {
  for (const key in obj) {
    const val = obj[key]
    if (val == null) delete obj[key]
    else if (val == 'true') obj[key] = true
    else if (val == 'false') obj[key] = false
    else if (typeof val == 'string' && val != '' && !isNaN(+val)) obj[key] = +val
  }
  return obj
}

function pushURLState(at, data, options={}) {
  const search = opts.query[0] ? renderQuery(opts.query, data) : ''
  const auto = at.has('path_params') ? 'push' : 'replace'
  const mode = [options.history, opts.history].find(mode => mode == 'push' || mode == 'replace') || auto

  if (at.has('path_params')) {
    const url = renderPath(opts.route, data) + search
    mode == 'push' ? history.pushState(true, 0, url) : history.replaceState(true, 0, url)

  } else if (at.has('query')) {
    const url = search || './'
    mode == 'push' ? history.pushState(true, 0, url) : history.replaceState(true, 0, url)
  }
}

function onpopstate() {
  api.init()
}


// start automatic linking
export function canAutolink(link, e={}) {
  if (e.defaultPrevented) return false
  if (e.button != null && e.button !== 0) return false
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return false
  if (link.target && link.target != '_self') return false
  if (link.hasAttribute?.('download')) return false
  if (link.rel?.split(/\s+/).includes('external')) return false
  if (link.origin && link.origin != location.origin) return false
  return true
}

function autolink(root=document) {
  const handler = e => {
    const link = e.target?.closest?.('a[href]')
    if (!link || !canAutolink(link, e)) return
    if (!getPathData(opts.route, link.pathname)) return

    api.set(getURLData(link))
    e.preventDefault()
  }

  root.addEventListener('click', handler)
  return () => root.removeEventListener?.('click', handler)
}

function getChanges(orig, data) {
  const at = new Set()
  const changes = {}

  for (const key in data) {
    for (const ctx of CONTEXTS) {
      if (opts[ctx]?.includes(key) && orig[key] !== data[key]) {
        changes[key] = data[key]
        at.add(ctx)
      }
    }
  }
  return { changes, at }
}

function fire(changes) {
  for (const el of fns) {
    if (el.names.split(' ').some(name => name in changes)) {
      el.fn(changes)
    }
  }
}


function save(changes) {
  for (const key in changes) {
    const val = changes[key]

    if (opts.session?.includes(key)) {
      setStoreValue(sessionStorage, key, val)

    } else if (opts.local?.includes(key)) {
      setStoreValue(localStorage, key, val)

    } else if ([...opts.memory, ...opts.path_params, ...opts.query].includes(key)) {
      memory[key] = val
    }
  }
}


function getFnIndex(names, fn) {
  return fns.findIndex(el => el.names == names && el.fn === fn)
}

function getRouteParams(route) {
  return route.split('/').filter(el => el[0] == ':').map(el => el.slice(1))
}

export function getPathData(route, pathname) {
  if (!route) return

  const tokens = route.split('/')
  const els = pathname.split('/')
  if (tokens.length != els.length) return

  const data = {}

  for (let i = 1; i < tokens.length; i++) {
    const token = tokens[i]
    const el = els[i]

    if (token[0] == ':') { data[token.slice(1)] = el || null }
    else if (token != el) return
  }
  return data
}

export function getQueryData(params, search) {
  const args = new URLSearchParams(search)
  const data = {}

  params.forEach(key => {
    data[key] = args.get(key) || null
  })
  return data
}

function getURLData({ pathname, search }) {
  return {
    ...getPathData(opts.route, pathname),
    ...getQueryData(opts.query, search),
  }
}


export function renderPath(route, data={}) {
  const els = route.split('/').map(token => token[0] == ':' ? data[token.slice(1)] : token)
  const i = els.indexOf(undefined)
  return (i > 0 ? els.slice(0, i + 1) : els).join('/').replace('//', '/')
}

export function renderQuery(params, data={}) {
  const query_data = {}

  params.forEach(function(key) {
    const val = data[key]
    if (val !== undefined && val !== null && val !== '') query_data[key] = val
  })

  const query = new URLSearchParams(query_data)
  return query.size ? '?' + query : ''
}


// storage
const KEY = '$state'

function getStoreData(store) {
  return JSON.parse(store[KEY] || '{}')
}

function setStoreValue(store, key, val) {
  const data = getStoreData(store)
  if (data[key] != val) {
    data[key] = val
    store[KEY] = JSON.stringify(data)
    return true
  }
}
