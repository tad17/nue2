import { renderNue } from '../src/dom/render.js'

test('SSR releases view handles after rendering', () => {
  const context = { views: new Set(), pending: [] }

  const html = renderNue(
    `<main><view :is="g"/></main><g><p>v</p></g>`,
    { context }
  )

  expect(html).toInclude('<p>v</p>')
  expect(context.views.size).toBe(0)
  expect(context.pending.length).toBe(0)
})

test('SSR context can be reused across renders', () => {
  const context = { views: new Set(), pending: [] }
  const tpl = `<main><view :is="g"/></main><g><p>v</p></g>`

  renderNue(tpl, { context })
  renderNue(tpl, { context })

  expect(context.views.size).toBe(0)
  expect(context.pending.length).toBe(0)
})
