import { clickable } from './event.util.js'

test('update() is ignored after dispose()', () => {
  const root = clickable(`
    <main>
      <p>{ count }</p>
      <script>this.count = 0</script>
    </main>
  `)
  const { self } = root.block

  root.block.dispose()
  self.update({ count: 5 })

  expect(self.count).toBe(0)
})

test('onunmount wins over dispose and warns', () => {
  const warn = jest.spyOn(console, 'warn').mockImplementation(() => {})
  globalThis.__unmount = 0
  globalThis.__dispose = 0

  const root = clickable(`
    <main>
      <script>
        this.onunmount = () => globalThis.__unmount++
        this.dispose = () => globalThis.__dispose++
      </script>
    </main>
  `)

  root.block.dispose()

  expect(globalThis.__unmount).toBe(1)
  expect(globalThis.__dispose).toBe(0)
  expect(warn).toHaveBeenCalled()
  warn.mockRestore()
})

test('dispose hook still runs with a deprecation warning', () => {
  const warn = jest.spyOn(console, 'warn').mockImplementation(() => {})
  globalThis.__dispose = 0

  const root = clickable(`
    <main>
      <script>this.dispose = () => globalThis.__dispose++</script>
    </main>
  `)

  root.block.dispose()

  expect(globalThis.__dispose).toBe(1)
  expect(warn).toHaveBeenCalled()
  warn.mockRestore()
})
