import { renderNue } from '../src/dom/render.js'
import { createDocument } from '../src/dom/fakedom.js'

function targetElement() {
  const doc = createDocument()
  const el = doc.createElement('div')
  doc.body.appendChild(el)
  return el
}

beforeEach(() => {
  globalThis.__cleanups = 0
})

test('mount returns a reusable handle', () => {
  const target = targetElement()

  const html = renderNue(`
    <main>
      <p>{ init() }</p>
      <script>
        init() {
          const first = this.mount('child', this.target, { value: 1 })
          const second = this.mount('child', { value: 2 }, { reuse: true })
          second.update({ value: 3 }, { transition: true })

          return [
            second.self.value,
            first === second,
            this.child('child') === second,
            second.call('twice', 5),
            this.target.innerHTML,
          ].join('/')
        }
      </script>
    </main>

    <child>
      { value }
      <script>
        this.cleanup(() => globalThis.__cleanups++)
        this.twice = n => n * 2
      </script>
    </child>
  `, { data: { target } })

  expect(html).toInclude('3/true/true/10/&lt;div&gt;3&lt;/div&gt;')
  expect(target.innerHTML).toBe('<div>3</div>')
  expect(globalThis.__cleanups).toBe(0)
})

test('mount disposes the previous view and runs cleanup', () => {
  const target = targetElement()

  const html = renderNue(`
    <main>
      <p>{ init() }</p>
      <script>
        init() {
          const first = this.mount('child', this.target, { value: 1 })
          const second = this.mount('child', this.target, { value: 2 })

          const same = first === second
          const before = this.target.children.length
          second.dispose()
          const after = this.target.children.length

          return [same, before, after].join('/')
        }
      </script>
    </main>

    <child>
      { value }
      <script>
        this.cleanup(() => globalThis.__cleanups++)
      </script>
    </child>
  `, { data: { target } })

  expect(html).toInclude('false/1/0')
  expect(globalThis.__cleanups).toBe(2)
})

test('mount warns on a missing target', () => {
  const warn = jest.spyOn(console, 'warn').mockImplementation(() => {})

  const html = renderNue(`
    <main>
      <p>{ init() }</p>
      <script>
        init() {
          this.mount('child', this.missing, { value: 1 })
          return 'ok'
        }
      </script>
    </main>
    <child>{ value }</child>
  `)

  expect(html).toInclude('<p>ok</p>')
  expect(warn).toHaveBeenCalled()
  warn.mockRestore()
})
