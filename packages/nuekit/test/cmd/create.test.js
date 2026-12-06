import { rm, readdir } from 'node:fs/promises'

import {
  create, unzip, getLocalZip, fetchZip, getDefaultTemplateDir, resolveCreate
} from '../../src/cmd/create'

const testdir = import.meta.dirname
const created = ['minimal', 'my-app', 'my-spa', 'my-mpa']

// suppress console messages
jest.spyOn(console, 'log').mockImplementation(() => {})
jest.spyOn(console, 'error').mockImplementation(() => {})

beforeEach(async () => {
  await Promise.all(created.map(name => rm(name, { recursive: true, force: true })))
})

afterEach(async () => {
  await Promise.all(created.map(name => rm(name, { recursive: true, force: true })))
})

test('getLocalZip', async () => {
  const zip = await getLocalZip('minimal', testdir)
  expect(await zip.exists()).toBeTrue()
})

test('getDefaultTemplateDir finds the fork templates', async () => {
  const dir = await getDefaultTemplateDir()
  expect(dir).not.toBeNull()
  expect(await Bun.file(`${dir}/minimal.zip`).exists()).toBeTrue()
})

test.skip('fetchZip', async () => {
  const zip = await fetchZip('minimal', 'https://nuejs.org')
  expect(zip.status).toBe(200)
})

test('unzip', async () => {
  const dir = 'minimal'
  const zip = await getLocalZip(dir, testdir)
  await unzip(dir, zip)
  const files = await readdir(dir)
  expect(new Set(files)).toEqual(new Set(["index.html", "index.css"]))
})

test('create keeps the legacy template-as-name form', async () => {
  expect(await create('minimal', { dir: testdir })).toBeTrue()
  expect(await Bun.file('minimal/index.html').exists()).toBeTrue()
})

test('create accepts an explicit project name', async () => {
  expect(await create('minimal', { name: 'my-app', dir: testdir })).toBeTrue()
  expect(await Bun.file('my-app/index.html').exists()).toBeTrue()
})

test('create --spa', async () => {
  const dir = await getDefaultTemplateDir()
  expect(await create('my-spa', { spa: true, dir })).toBeTrue()
  expect(await Bun.file('my-spa/site.yaml').exists()).toBeTrue()
})

test('create --mpa maps to the blog template', async () => {
  const dir = await getDefaultTemplateDir()
  expect(await create('my-mpa', { mpa: true, dir })).toBeTrue()
  expect(await Bun.file('my-mpa/layout.html').exists()).toBeTrue()
})

test('existing project requires --force', async () => {
  expect(await create('minimal', { name: 'my-app', dir: testdir })).toBeTrue()
  expect(await create('minimal', { name: 'my-app', dir: testdir })).toBeFalse()
  expect(await create('minimal', { name: 'my-app', dir: testdir, force: true })).toBeTrue()
})

test('resolveCreate: Bun-style template then name', () => {
  expect(resolveCreate('spa', { name: 'my-app' })).toMatchObject({
    template: 'spa',
    name: 'my-app',
  })
})

test('resolveCreate: legacy template as project name', () => {
  expect(resolveCreate('spa')).toMatchObject({ template: 'spa', name: 'spa' })
})

test('resolveCreate: --spa and --mpa', () => {
  expect(resolveCreate('my-app', { spa: true })).toMatchObject({ template: 'spa', name: 'my-app' })
  expect(resolveCreate('my-site', { mpa: true })).toMatchObject({ template: 'blog', name: 'my-site' })
})

test('resolveCreate: --template', () => {
  expect(resolveCreate('my-app', { template: 'full' })).toMatchObject({ template: 'full', name: 'my-app' })
  expect(resolveCreate('my-app', { template: 'mpa' })).toMatchObject({ template: 'blog', name: 'my-app' })
})

test('resolveCreate: rejects conflicting selectors', () => {
  expect(() => resolveCreate('my-app', { spa: true, mpa: true })).toThrow()
  expect(() => resolveCreate('my-app', { template: 'full', spa: true })).toThrow()
  expect(() => resolveCreate('spa', { template: 'full' })).toThrow()
  expect(() => resolveCreate('my-app')).toThrow()
})

test('resolveCreate: rejects unsafe project names', () => {
  expect(() => resolveCreate('.', { spa: true })).toThrow()
  expect(() => resolveCreate('..', { spa: true })).toThrow()
  expect(() => resolveCreate('', { spa: true })).toThrow()
})
