import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { configureProject } from '../../src/cmd/create-config'

let root

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'nue-config-'))
})

afterEach(async () => {
  await rm(root, { recursive: true, force: true })
})

test('writes meta, motion, design, and JSON server config', async () => {
  await configureProject({
    name: root,
    title: 'My App',
    template: 'minimal',
    data: 'json',
    design: 'inline',
    transitions: true,
    extras: [],
  })

  const config = await Bun.file(join(root, 'site.yaml')).text()

  expect(config).toContain('meta:\n  title: "My App"')
  expect(config).toContain('site:\n  view_transitions: true')
  expect(config).toContain('design:\n  inline_css: true')
  expect(config).toContain('server:\n  dir: server')
  expect(await Bun.file(join(root, 'server/index.js')).exists()).toBeTrue()
  expect(await Bun.file(join(root, 'server/data/items.json')).exists()).toBeTrue()
})

test('replaces server with a proxy and updates feeds/design', async () => {
  await writeFile(join(root, 'site.yaml'), `meta:
  title: Old

server:
  dir: server
  reload: true
`)

  await configureProject({
    name: root,
    title: 'Site',
    template: 'full',
    data: 'proxy',
    proxyUrl: 'http://localhost:5000',
    proxyRoutes: ['/api/', '/private/'],
    design: 'layered',
    transitions: false,
    extras: ['sitemap'],
  })

  const config = await Bun.file(join(root, 'site.yaml')).text()

  expect(config).toContain('server:\n  url: "http://localhost:5000"\n  routes: [ /api/, /private/ ]')
  expect(config).not.toContain('dir: server')
  expect(config).toContain('design:\n  inline_css: false\n  layers: [ settings, elements, components ]')
  expect(config).toContain('site:\n  view_transitions: false')
  expect(config).toContain('sitemap:\n  enabled: true')
  expect(config).toContain('rss:\n  enabled: false\n  collection: blog')
})

test('removes the server block when a SPA chooses no data layer', async () => {
  await writeFile(join(root, 'site.yaml'), `meta:
  title: SPA

server:
  dir: server
  reload: true
`)

  await configureProject({
    name: root,
    title: 'SPA',
    template: 'spa',
    data: 'none',
    design: 'template',
    transitions: true,
    extras: [],
  })

  const config = await Bun.file(join(root, 'site.yaml')).text()
  expect(config).not.toContain('server:')
  expect(config).toContain('site:\n  view_transitions: true')
})
