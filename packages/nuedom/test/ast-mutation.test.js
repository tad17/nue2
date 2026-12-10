import { parseNue } from '../src/compiler/document.js'
import { mountAST } from '../src/dom/render.js'
import { createDocument } from '../src/dom/fakedom.js'

test('view mount does not mutate the shared component AST', () => {
  const { lib } = parseNue(`
    <main><view :is="child"/></main>
    <child><p>v</p></child>
  `)
  const comp = lib.find(ast => ast.tag == 'child')

  expect(comp.is_custom).toBe(true)
  mountAST(lib[0], { deps: lib.slice(1) })

  expect(comp.tag).toBe('child')
  expect(comp.is_custom).toBe(true)
})

test('imperative mount does not mutate the shared component AST', () => {
  const document = createDocument()
  const target = document.createElement('div')
  document.body.appendChild(target)

  const { lib } = parseNue(`
    <main>
      <p>{ init() }</p>
      <script>
        init() { this.mount('child', this.target) }
      </script>
    </main>
    <child><p>v</p></child>
  `)
  const comp = lib.find(ast => ast.tag == 'child')

  expect(comp.is_custom).toBe(true)
  mountAST(lib[0], { deps: lib.slice(1), data: { target }, document })

  expect(comp.tag).toBe('child')
  expect(comp.is_custom).toBe(true)
})
