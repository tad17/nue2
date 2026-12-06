import { join } from 'node:path'

import { getFile } from '../../src/cmd/preview'
import { testDir, write, removeAll } from '../test-utils'

const dist = join(testDir, 'dist')

beforeEach(async () => {
  await removeAll()
  await write('dist/index.html', 'SPA')
})

afterAll(removeAll)

test('serves index.html for extensionless SPA paths', async () => {
  const file = await getFile(dist, '/gallery/103/1', { site: { spa: true } })
  expect(await file.text()).toBe('SPA')
})

test('does not fallback without site.spa', async () => {
  const file = await getFile(dist, '/gallery/103/1', {})
  expect(file).toBeUndefined()
})

test('serves real files before the fallback', async () => {
  await write('dist/foo.js', 'console.log(1)')
  const file = await getFile(dist, '/foo.js', { site: { spa: true } })
  expect(await file.text()).toBe('console.log(1)')
})
