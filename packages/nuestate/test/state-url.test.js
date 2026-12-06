import { api } from '../src/state.js'

function applyURL(url) {
  const [path, search] = url.split('?')
  if (path) location.pathname = path
  location.search = search ? `?${search}` : ''
}

beforeAll(() => {
  global.sessionStorage = {}
  global.localStorage = {}
  global.window = {}
  global.addEventListener = () => {}
  global.location = { pathname: '/', search: '' }
  global.history = {
    pushState(state, title, url) { applyURL(url) },
    replaceState(state, title, url) { applyURL(url) },
  }
})

beforeEach(() => {
  api.clear()
  location.pathname = '/'
  location.search = ''
})

test('href builds route and query URLs', () => {
  api.setup({ route: '/gallery/:catalog/:page', defaults: { catalog: '103', page: 1 } })

  expect(api.href()).toBe('/gallery/103/1')
  expect(api.href({ catalog: '104' })).toBe('/gallery/104/1')
  expect(api.href({ catalog: '104', page: 3 })).toBe('/gallery/104/3')

  api.setup({ query: ['q', 'page'], defaults: { page: 1 } })
  expect(api.href({ q: 'x' })).toBe('/?q=x&page=1')
})

test('init canonicalizes missing defaults', () => {
  api.setup({
    route: '/gallery/:catalog/:page',
    defaults: { catalog: '103', page: 1 },
  })

  let got
  api.on('catalog page', changes => got = changes)
  api.init({ canonical: true, valid: { catalog: ['103', '104'] } })

  expect(location.pathname).toBe('/gallery/103/1')
  expect(got).toEqual({ catalog: '103', page: 1 })
})

test('init replaces invalid route values with defaults', () => {
  location.pathname = '/gallery/999/1'

  api.setup({
    route: '/gallery/:catalog/:page',
    defaults: { catalog: '103', page: 1 },
  })

  let got
  api.on('catalog page', changes => got = changes)
  api.init({ canonical: true, valid: { catalog: ['103', '104'] } })

  expect(location.pathname).toBe('/gallery/103/1')
  expect(got).toEqual({ catalog: '103', page: '1' })
})

test('navigate pushes route params', () => {
  api.setup({ route: '/gallery/:catalog/:page' })

  let got
  api.on('catalog page', changes => got = changes)
  api.navigate({ catalog: '104', page: 2 })

  expect(location.pathname).toBe('/gallery/104/2')
  expect(got).toEqual({ catalog: '104', page: 2 })
})

test('navigate can push query state', () => {
  api.setup({ query: ['page'], history: 'push' })

  let got
  api.on('page', changes => got = changes)
  api.navigate({ page: 2 })

  expect(location.pathname).toBe('/')
  expect(location.search).toBe('?page=2')
  expect(got).toEqual({ page: 2 })
})
