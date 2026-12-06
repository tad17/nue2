
import { expandArgs, getArgs } from '../src/cli'

test('expandArgs', () => {
  expect(expandArgs(['--silent', '-pve'])).toEqual([ "--silent", "-p", "-v", "-e" ])
})

test('getArgs', () => {
  const args = getArgs([
    'build', '--silent', '--port', '2000', '-ni', '--', 'index.md', '.css'
  ])

  expect(args).toMatchObject({
    cmd: 'build',
    paths: [ 'index.md', '.css' ],
    silent: true,
    dryrun: true,
    init: true,
    port: 2000,
  })
})

test('bad option', () => {
  expect(() => getArgs(['-k'])).toThrow('Unknown option: "-k"')
})

test('--serve opens the browser', () => {
  expect(getArgs(['--serve'])).toMatchObject({ open_browser: true })
})

test('push is parsed but not executed', () => {
  expect(getArgs(['push'])).toMatchObject({ cmd: 'push' })
})

test('create options', () => {
  expect(getArgs(['create', 'my-app', '--spa'])).toMatchObject({
    cmd: 'create', paths: ['my-app'], spa: true,
  })
  expect(getArgs(['create', 'my-app', '--mpa'])).toMatchObject({
    cmd: 'create', paths: ['my-app'], mpa: true,
  })
  expect(getArgs(['create', 'my-app', '--template', 'full', '--dir', 'templates', '--force'])).toMatchObject({
    cmd: 'create', paths: ['my-app'], template: 'full', dir: 'templates', force: true,
  })
})