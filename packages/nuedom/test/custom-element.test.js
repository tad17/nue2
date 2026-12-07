import { renderNue } from '../src/dom/render.js'

afterEach(() => {
  delete globalThis.customElements
})

test('registered custom elements render as native elements', () => {
  globalThis.customElements = {
    get: tag => tag == 'my-widget' ? class MyWidget {} : undefined,
  }

  const html = renderNue('<div><my-widget answer="42"/></div>')
  expect(html).toBe('<div><my-widget answer="42"></my-widget></div>')
  expect(html).not.toInclude('nue=')
})

test('registered custom elements keep their children', () => {
  globalThis.customElements = {
    get: () => class MyWidget {},
  }

  const html = renderNue('<div><my-widget answer="42"><b>Hi</b></my-widget></div>')
  expect(html).toBe('<div><my-widget answer="42"><b>Hi</b></my-widget></div>')
})

test('unregistered custom tags keep the client stub path', () => {
  globalThis.customElements = {
    get: () => undefined,
  }

  const html = renderNue('<div><my-widget answer="42"/></div>')
  expect(html).toInclude('nue="my-widget"')
  expect(html).not.toInclude('answer="42"')
})
