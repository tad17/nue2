
import { createDocument } from './fakedom.js'
import { parseNue } from '../compiler/document.js'
import { createNode } from './node.js'

function renderAST(ast, opts={}) {
  const context = opts.context || { views: new Set(), pending: [] }
  const document = opts.document || createDocument()
  context.views.clear()
  context.pending.length = 0

  mountAST(ast, { ...opts, context, document })

  const html = document.body.innerHTML
  context.views.clear()
  context.pending.length = 0
  if (typeof window != 'object') globalThis.document = null
  return html
}

export function renderNue(template, opts={}) {
  if (typeof template != 'string') return renderAST(template, opts)
  const { lib } = parseNue(template)
  const { deps=[] } = opts
  opts.deps = [...lib.slice(1), ...deps]
  return renderAST(lib[0], opts)
}

// exported for testing purposes only
export function mountAST(ast, opts={}) {
  const document = opts.document || createDocument()
  const dep = opts.deps?.find(c => ast.tag == (c.is || c.tag))

  if (ast.is_custom && (!dep && !ast.mount || ast == dep)) {
    ast = Object.assign({}, ast)
    delete ast.is_custom;
    ast.tag = 'div'
  }

  globalThis.document = document
  const node = createNode(ast, opts.data, { ...opts, document })
  node.mount(document.body)
  return node
}

