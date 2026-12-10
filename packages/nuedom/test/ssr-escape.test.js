import { renderNue } from '../src/dom/render.js'
import { createDocument } from '../src/dom/fakedom.js'

test('SSR escapes text expressions', () => {
  const html = renderNue('<p>{ x }</p>', { data: { x: '<b>&"</b>' } })
  expect(html).toBe('<p>&lt;b&gt;&amp;"&lt;/b&gt;</p>')
})

test('SSR keeps raw HTML expressions unescaped', () => {
  const html = renderNue('<p>{{ x }}</p>', { data: { x: '<b>hi</b>' } })
  expect(html).toBe('<p><b>hi</b></p>')
})

test('SSR escapes attribute values', () => {
  const html = renderNue('<a title="{ x }" data-note="{ y }">t</a>', {
    data: { x: '" onmouseover="alert(1)', y: "a&b<c>d'e" },
  })
  expect(html).toBe(
    '<a title="&quot; onmouseover=&quot;alert(1)" data-note="a&amp;b&lt;c&gt;d&#39;e">t</a>'
  )
})

test('fake DOM distinguishes text nodes from raw markup', () => {
  const document = createDocument()
  const p = document.createElement('p')

  p.appendChild(document.createTextNode('<b>'))
  expect(p.innerHTML).toBe('&lt;b&gt;')

  p.innerHTML = '<b>'
  expect(p.innerHTML).toBe('<b>')
})

test('key is not serialized as an HTML attribute', () => {
  const html = renderNue('<ul><li key="a">A</li><li key="b">B</li></ul>')
  expect(html).not.toInclude('key=')
  expect(html).toInclude('<li>A</li>')
  expect(html).toInclude('<li>B</li>')
})

test('expressions preserve the word undefined in strings', () => {
  const html = renderNue('<p>{ x }</p>', { data: { x: 'undefined behavior' } })
  expect(html).toBe('<p>undefined behavior</p>')
  expect(renderNue('<p>{ missing }</p>')).toBe('<p></p>')
})

test('missing values in mixed attributes render as empty', () => {
  const html = renderNue('<div class="blue { missing }">x</div>')
  expect(html).toBe('<div class="blue">x</div>')
})
