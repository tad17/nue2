import { renderNue } from '../src/dom/render.js'
import { focusAutofocus } from '../src/dom/node.js'
import { clickable } from './event.util.js'

beforeEach(() => {
  globalThis.__created = 0
  globalThis.__cleaned = 0
  globalThis.__ping = 0
})

test('renders a declarative view', () => {
  const html = renderNue(`
    <main>
      <view :is="gallery" :catalogs/>
    </main>

    <article :is="gallery">
      <p>{ catalogs.length }</p>
      <script>this.catalogs ||= []</script>
    </article>
  `, { data: { catalogs: [1, 2] } })

  expect(html).toInclude('data-nue-view="gallery"')
  expect(html).toInclude('<article data-nue-view="gallery"><p>2</p></article>')
})

test('view updates in place instead of remounting', () => {
  const root = clickable(`
    <main>
      <button :onclick="change">change</button>
      <view :is="gallery" :catalogs/>
      <script>
        this.catalogs = [1]
        change() { this.catalogs = [1, 2] }
      </script>
    </main>

    <article :is="gallery">
      <p>{ catalogs.length }</p>
      <script>
        this.catalogs ||= []
        globalThis.__created++
      </script>
    </article>
  `)

  expect(root.html).toInclude('<p>1</p>')
  expect(globalThis.__created).toBe(1)

  root.click('button')

  expect(root.html).toInclude('<p>2</p>')
  expect(globalThis.__created).toBe(1)
})

test('view disposes when removed', () => {
  const root = clickable(`
    <main>
      <button :onclick="show = !show">toggle</button>
      <view :is="gallery" :if="show"/>
      <script>this.show = true</script>
    </main>

    <article :is="gallery">
      <p>gallery</p>
      <script>
        this.cleanup(() => globalThis.__cleaned++)
      </script>
    </article>
  `)

  expect(root.html).toInclude('data-nue-view="gallery"')
  expect(globalThis.__cleaned).toBe(0)

  root.click('button')

  expect(root.html).not.toInclude('data-nue-view="gallery"')
  expect(globalThis.__cleaned).toBe(1)
})

test('keyed static component gets a managed view boundary', () => {
  const root = clickable(`
    <main>
      <button :onclick="change">change</button>
      <gallery key="gallery" :catalogs/>
      <script>
        this.catalogs = [1]
        change() { this.catalogs = [1, 2] }
      </script>
    </main>

    <article :is="gallery">
      <p>{ catalogs.length }</p>
      <script>
        this.catalogs ||= []
        globalThis.__created++
      </script>
    </article>
  `)

  expect(root.html).toInclude('data-nue-view="gallery"')
  expect(root.html).toInclude('<p>1</p>')
  expect(globalThis.__created).toBe(1)

  root.click('button')

  expect(root.html).toInclude('<p>2</p>')
  expect(globalThis.__created).toBe(1)
})

test('view resolves dynamic :is from data', () => {
  const root = clickable(`
    <main>
      <button :onclick="next">next</button>
      <view :is="viewName"/>
      <script>
        this.viewName = 'one'
        next() { this.viewName = 'two' }
      </script>
    </main>

    <article :is="one">one</article>
    <article :is="two">two</article>
  `)

  expect(root.html).toInclude('data-nue-view="one"')
  expect(root.html).toInclude('<article data-nue-view="one">one</article>')

  root.click('button')

  expect(root.html).toInclude('data-nue-view="two"')
  expect(root.html).toInclude('<article data-nue-view="two">two</article>')
})

test('parent can call a declarative view method', () => {
  const root = clickable(`
    <main>
      <button :onclick="ping">ping</button>
      <view :is="gallery"/>
      <script>
        ping() {
          this.child('gallery')?.call('ping')
        }
      </script>
    </main>

    <article :is="gallery">
      <p>gallery</p>
      <script>
        this.ping = () => globalThis.__ping++
      </script>
    </article>
  `)

  root.click('button')
  expect(globalThis.__ping).toBe(1)
})

test('focusAutofocus focuses the first autofocus element', () => {
  let focused = false
  const target = { focus: () => { focused = true } }
  const root = { querySelector: selector => selector == '[autofocus]' ? target : null }

  expect(focusAutofocus(root)).toBe(target)
  expect(focused).toBe(true)
})

test('view renders its component root without a wrapper', () => {
  const html = renderNue(`
    <ul><view :is="row"/></ul>
    <li :is="row">x</li>
  `)

  expect(html).toInclude('<ul><li data-nue-view="row">x</li></ul>')
  expect(html).not.toInclude('<div')
  expect(html).not.toInclude('nue-view:')
})
