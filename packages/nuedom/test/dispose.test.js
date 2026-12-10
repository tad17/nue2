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
