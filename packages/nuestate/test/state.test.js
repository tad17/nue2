
import { getPathData, getQueryData, renderPath, renderQuery, api, state, canAutolink } from '../src/state.js'

beforeAll(() => global.window = null)

describe('internal methods', () => {

  test('get path data', () => {
    const route = '/app/:type/:id'
    expect(getPathData(route, '/app/leads/389/bang')).toBeUndefined()
    expect(getPathData(route, '/app/users/89')).toEqual({ type: 'users', id: '89' })
    expect(getPathData(route, '/admin/users')).toBeUndefined()
    expect(getPathData('', '/app/users')).toBeUndefined()
  })


  test('get query data', () => {
    const params = ['start', 'length']
    expect(getQueryData(params, '?start=10&length=20&foo=bar'))
      .toEqual({ start: '10', length: '20' })
  })

  test('renderPath', () => {
    const route = '/app/:view/:id'
    expect(renderPath(route, {})).toBe('/app/')
    expect(renderPath(route, { id: 100 })).toBe('/app/')
    expect(renderPath(route, { view: 'people', id: null })).toBe('/app/people/')
    expect(renderPath(route, { view: 'people', id: 30 })).toBe('/app/people/30')
  })


  test('renderQuery', () => {
    const data = { q: 'john', start: 10, foo: 1 }
    expect(renderQuery(['q', 'start'], data)).toBe('?q=john&start=10')
    expect(renderQuery([], data)).toBe('')
    expect(renderQuery(['page'], { page: 0 })).toBe('?page=0')
    expect(renderQuery(['flag'], { flag: false })).toBe('?flag=false')
  })

})

describe('autolink guards', () => {
  beforeAll(() => { global.location = { origin: 'https://app.test' } })

  const link = (extra = {}) => ({ pathname: '/x', origin: 'https://app.test', ...extra })

  test('plain same-origin link', () => {
    expect(canAutolink(link(), { button: 0 })).toBe(true)
  })

  test('external origin', () => {
    expect(canAutolink(link({ origin: 'https://evil.test' }), { button: 0 })).toBe(false)
  })

  test('target and download', () => {
    expect(canAutolink(link({ target: '_blank' }), { button: 0 })).toBe(false)
    expect(canAutolink(link({ target: '_self' }), { button: 0 })).toBe(true)
    expect(canAutolink(link({ hasAttribute: () => true }), { button: 0 })).toBe(false)
    expect(canAutolink(link({ rel: 'nofollow external' }), { button: 0 })).toBe(false)
  })

  test('modifier keys and non-primary buttons', () => {
    for (const key of ['metaKey', 'ctrlKey', 'shiftKey', 'altKey']) {
      expect(canAutolink(link(), { button: 0, [key]: true })).toBe(false)
    }
    expect(canAutolink(link(), { button: 1 })).toBe(false)
    expect(canAutolink(link(), { button: 0, defaultPrevented: true })).toBe(false)
  })
})

describe('event emitting', () => {

  beforeEach(() => api.clear())

  test('on', () => {
    api.setup({ memory: ['foo', 'bar'] })

    let count = 0
    api.on('foo', () => count++)
    api.on('foo bar', () => count++)
    api.on('bar', () => count++)

    api.set({ foo: true })
    api.set({ bar: true })

    expect(count).toBe(4)
    expect(api.data).toEqual({ foo: true, bar: true })
  })

  test('on returns unsubscribe', () => {
    api.setup({ memory: ['foo'] })

    let count = 0
    const off = api.on('foo', () => count++)

    api.set({ foo: 1 })
    off()
    api.set({ foo: 2 })

    expect(count).toBe(1)
  })

  test('unsubscribe keeps a newer same-source listener', () => {
    api.setup({ memory: ['foo'] })

    let count = 0
    const make = () => () => count++
    const off = api.on('foo', make())
    api.on('foo', make())

    off()
    api.set({ foo: 1 })

    expect(count).toBe(1)
  })

  test('same-source listeners are independent', () => {
    api.setup({ memory: ['foo'] })

    let first = 0
    let second = 0
    const off = api.on('foo', () => first++)
    api.on('foo', () => second++)

    api.set({ foo: 1 })
    expect([first, second]).toEqual([1, 1])

    off()
    api.set({ foo: 2 })
    expect([first, second]).toEqual([1, 2])
  })

  test('data includes setup defaults', () => {
    api.setup({ query: ['page'], defaults: { page: 1 } })
    expect(api.data.page).toBe(1)
  })

  test('init call-site defaults are visible in state', () => {
    api.setup({})
    global.location = { pathname: '/app', search: '' }

    api.init({ defaults: { page: 1 } })

    expect(api.data.page).toBe(1)
  })

  test('duplicates', () => {
    api.setup({ memory: ['foo'] })

    let count = 0
    api.on('foo', () => count++)
    api.on('foo', () => count++)
    api.on('foo bar', () => count++)

    api.set({ foo: true })
    api.set({ foo: true })

    expect(count).toBe(3)
  })

  test('emit', () => {
    api.setup({ emit_only: ['foo'] })

    let count = 0
    api.on('foo', () => count++)
    api.set({ foo: true })

    expect(count).toBe(1)
  })

  test('batch', () => {
    api.setup({ memory: ['foo', 'bar'] })

    let count = 0
    api.on('foo bar', () => count++)
    api.set({ foo: true, bar: true })

    expect(count).toBe(1)
  })

  test('state', () => {
    state.setup({ emit_only: ['foo'], memory: ['bar'] })

    let count = 0
    state.on('foo', () => count++)
    state.foo = true
    state.bar = true
    state.on = false

    expect(count).toBe(1)
    expect(state.data).toEqual({ bar: true })
  })


})
