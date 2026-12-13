import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import vm from 'node:vm'
import { transform } from 'esbuild'
import { createStore } from 'zustand/vanilla'
import { icons } from './helpers/icons.mjs'
import { parseMusicLink, linkPagePath } from '../src/utils/musicLinks.js'

const compile = async (path, loader) => {
  const source = await readFile(new URL(`../src/${path}`, import.meta.url), 'utf8')
  const { code } = await transform(source, { format: 'cjs', loader, jsx: 'automatic', target: 'es2020' })
  return new vm.Script(code, { filename: path })
}
const searchScript = await compile('pages/Search.jsx', 'jsx')
const storeScript = await compile('store/searchStore.js', 'js')
const endpoints = ['/search/', '/artists/search', '/search/external/grouped', '/search/external/playlists']
const responses = {
  '/search/': { tracks: [{ id: 1, title: 'Uprising', artist: 'Muse' }], playlists: [{ id: 2, name: 'Local playlist' }] },
  '/artists/search': [{ name: 'Muse' }],
  '/search/external/grouped': {
    top: [{ id: 3, title: 'Muse', artist: 'Artist' }],
    ytmusic: [{ id: 4, title: 'YouTube track', artist: 'Muse' }],
    soundcloud: [{ id: 5, title: 'SoundCloud track', artist: 'Muse' }],
  },
  '/search/external/playlists': [{ id: 6, title: 'External playlist' }],
}

async function mountSearch(initial = {}, props = {}, { wide = false } = {}) {
  const played = [], prefetched = [], queues = []
  const scrolls = []
  const scrollerRef = { current: { scrollTo: (options) => scrolls.push(options) } }
  const hooks = [], effects = [], timers = new Map(), requests = [], snapshots = []
  let index = 0, timerId = 0, dirty = true, tree
  const sameDeps = (a, b) => a && a.length === b.length && a.every((value, i) => Object.is(value, b[i]))
  const react = {
    useState(initialValue) {
      const hook = hooks[index++] ??= { value: initialValue }
      return [hook.value, (next) => {
        const value = typeof next === 'function' ? next(hook.value) : next
        if (!Object.is(value, hook.value)) { hook.value = value; dirty = true }
      }]
    },
    useMemo: (factory) => factory(),
    useDeferredValue: value => value,
    useRef(initialValue) {
      const hook = hooks[index++] ??= { current: initialValue }
      return hook
    },
    useCallback: (callback, deps) => {
      const i = index++, previous = hooks[i]
      if (sameDeps(previous?.deps, deps)) return previous.callback
      hooks[i] = { deps, callback }
      return callback
    },
    useEffect(callback, deps) {
      const i = index++, previous = hooks[i]
      if (sameDeps(previous?.deps, deps)) return
      const hook = hooks[i] = { deps, cleanup: previous?.cleanup }
      effects.push(() => { hook.cleanup?.(); hook.cleanup = callback() })
    },
  }
  react.useLayoutEffect = react.useEffect
  const jsx = (type, props, key) => type === 'VirtualTrackBody'
    ? { type: props.as || 'tbody', props: { ...props, children: props.tracks.map((track, index) => props.children(track, index)) }, key }
    : { type, props, key }
  const noop = () => {}
  const modules = {
    react,
    '@/components/icons': icons,
    '../hooks/useOffline': { useOffline: () => false },
    '../hooks/useScreen': { useScreen: () => ({ active: true, scrollerRef }) },
    '../hooks/useMediaQuery': { useCompactLayout: () => !wide, useMediaQuery: () => wide },
    '../services/connectivity': { isOffline: () => false },
    '../services/offlineTracks': {
      useOfflineTracks: Object.assign(
        () => ({ tracks: [], library: { playlists: [], likedKeys: [] }, jobs: {}, playlistJobs: {}, ready: true }),
        { getState: () => ({ tracks: [], library: { playlists: [], likedKeys: [] }, jobs: {}, playlistJobs: {}, ready: true }) },
      ),
      offlineTrackKey: () => null,
      offlineAudioUrl: () => null,
      OFFLINE_CACHE: 'bolt-offline-v1',
    },
    '../services/offlineLibrary': { offlineCollections: () => ({ tracks: [], playlists: [], liked: { tracks: [] } }) },
    'react/jsx-runtime': { jsx, jsxs: jsx },
    zustand: { create(init) {
      const store = createStore(init)
      store.subscribe(() => { dirty = true })
      return Object.assign((selector) => selector(store.getState()), store)
    } },
    '../services/uiSession': { readUiSession: () => null, writeUiSession: noop },
    'react-router-dom': { useNavigate: () => noop, useSearchParams: () => [searchParams], Link: 'Link' },
    'lucide-react': { Download: 'Download' },
    '../services/api': { default: { get(url, options) {
      if (url === '/spotify/status') return Promise.resolve({ data: { configured: true } })
      // Deliberately allow aborted requests to resolve, exercising the page's guards.
      return new Promise((resolve, reject) => requests.push({ url, options, resolve, reject, done: false }))
    } } },
    '../store/playerStore': {
      usePlayerStore: { getState: () => ({
        prefetchTracks: (...args) => prefetched.push(args),
        playTrack: (track, queue, source) => { played.push(track); queues.push({ queue, source }) },
        requireAccount: () => !props.guest,
      }) }, trackIntentHandlers: () => ({}),
    },
    '../services/pageCache': { intentPrefetchHandlers: () => ({}), prefetchArtist: noop, prefetchCache: noop },
    '../components/TrackContextMenu': {
      useTrackContextMenu: () => ({ getProps: () => ({}) }), TrackContextMenu: 'TrackContextMenu',
    },
    '../utils/media': { resolveCoverUrl: (url) => url, handleCoverError: noop },
    '../utils/artists': { artistPath: (name) => `/artists/${name}` },
    '../utils/format': { formatDuration: () => '' },
    '../utils/musicLinks': { parseMusicLink, linkPagePath },
  }
  const searchParams = new URLSearchParams()
  for (const component of ['Spinner', 'ArtistLink', 'Carousel', 'PlaylistCover', 'SourceIcon', 'SearchTrackTable', 'VirtualTrackBody']) {
    modules[`../components/${component}`] = { default: component }
  }
  modules['../assets/default-cover.webp'] = { default: 'cover.webp' }
  modules['./Search.css'] = {}
  const context = vm.createContext({
    AbortController, console: { error: noop },
    navigator: { onLine: true, connection: { effectiveType: '4g', saveData: false } },
    window: { addEventListener: noop, setTimeout(callback) {
      const id = ++timerId; timers.set(id, callback); return id
    }, clearTimeout: (id) => timers.delete(id) },
    require(name) { assert.ok(modules[name], `Unexpected import: ${name}`); return { __esModule: true, ...modules[name] } },
  })
  function run(script) {
    context.module = { exports: {} }
    context.exports = context.module.exports
    script.runInContext(context)
    return context.module.exports
  }
  const { useSearchStore } = run(storeScript)
  modules['../store/searchStore'] = { useSearchStore }
  useSearchStore.setState({ query: 'Muse', ...initial })
  const Search = run(searchScript).default
  function nodes(predicate) {
    function visit(node) {
      if (!node || typeof node !== 'object') return []
      return [...(predicate(node) ? [node] : []), ...[node.props?.children].flat(Infinity).flatMap(visit)]
    }
    return visit(tree)
  }
  const hasClass = (name) => nodes((node) => node.props?.className === name).length > 0
  function render() {
    dirty = false; index = 0; tree = Search(props)
    snapshots.push({ loading: nodes((node) => node.type === 'Spinner').length, results: hasClass('search-results') })
    for (const effect of effects.splice(0)) effect()
  }
  async function settle() {
    for (let i = 0; i < 20; i++) { if (dirty) render(); await Promise.resolve() }
  }
  async function complete(url, data = responses[url], query = useSearchStore.getState().query.trim(), error) {
    const request = requests.find((item) => !item.done && item.url === url && item.options.params.q === query)
    assert.ok(request, `Missing ${url} request for ${query}`)
    request.done = true
    if (error) request.reject(error)
    else request.resolve({ data })
    await settle()
  }
  await settle()
  return {
    state: useSearchStore.getState, requests, snapshots, settle, render, complete, hasClass, nodes, played, prefetched, queues, scrolls,
    loading: () => nodes((node) => node.type === 'Spinner').length,
    titles: () => nodes((node) => node.type === 'h2').map((node) => node.props.children),
    async start() {
      for (const [id, callback] of [...timers]) { timers.delete(id); callback() }
      await settle()
    },
  }
}

test('recent queries repeat searches, deduplicate, remove and clear independently of results', async () => {
  const app = await mountSearch({ query: '' })
  for (let i = 0; i < 12; i++) app.state().rememberQuery(`Query ${i}`)
  app.state().rememberQuery('  QUERY 5  ')
  assert.equal(app.state().recentQueries.length, 10)
  assert.equal(app.state().recentQueries[0], 'QUERY 5')
  assert.equal(app.state().recentQueries.filter((q) => q.toLowerCase() === 'query 5').length, 1)
  app.state().clearSearch()
  await app.settle()
  assert.equal(app.hasClass('search-recents'), true)
  app.nodes((node) => node.props?.className === 'search-recent-query')[0].props.onClick()
  await app.settle()
  assert.equal(app.state().query, 'QUERY 5')
  app.state().removeRecentQuery('QUERY 5')
  assert.equal(app.state().recentQueries.includes('QUERY 5'), false)
  app.state().clearRecentQueries()
  assert.equal(app.state().recentQueries.length, 0)
  app.state().rememberQuery('Private query')
  app.state().resetSearch()
  assert.equal(app.state().recentQueries.length, 0)
})

test('recent queries save after a typing pause and exclude music links and guests', async () => {
  const app = await mountSearch()
  assert.equal(app.state().recentQueries.length, 0)
  await app.start()
  assert.equal(app.state().recentQueries[0], 'Muse')
  const guest = await mountSearch({}, { guest: true })
  await guest.start()
  assert.equal(guest.state().recentQueries.length, 0)
  const link = await mountSearch({ query: 'https://open.spotify.com/track/1234567890123456789012' })
  await link.start()
  assert.equal(link.state().recentQueries.length, 0)
})

for (const last of endpoints) {
  test(`all results stay hidden until ${last} finishes last`, async () => {
    const app = await mountSearch()
    assert.equal(app.loading(), 1, 'The debounce also shows a single loader')
    assert.equal(app.hasClass('no-results'), false)
    await app.start()
    for (const url of endpoints.filter((url) => url !== last)) await app.complete(url)
    assert.ok(app.snapshots.every((snapshot) => snapshot.loading === 1 && !snapshot.results))
    assert.equal(app.scrolls.length, 0, 'Do not reset scrolling while results are still loading')
    await app.complete(last)
    assert.equal(app.loading(), 0)
    assert.equal(app.hasClass('search-results'), true)
    assert.deepEqual(app.titles(), ['Исполнители', 'Плейлисты', 'Плейлисты сервисов', 'Лучшие совпадения', 'YouTube Music', 'SoundCloud'])
    assert.equal(app.state().cachedQuery, 'Muse')
    assert.equal(app.scrolls.length, 1, 'New results start below the sticky header')
    assert.equal(app.scrolls[0].top, 0)
    assert.equal(app.scrolls[0].behavior, 'instant')
    app.render()
    assert.equal(app.scrolls.length, 1, 'Unrelated renders preserve the reading position')
  })
}

test('an empty search waits for every section, including failed requests', async () => {
  const app = await mountSearch()
  await app.start()
  await app.complete('/search/', { tracks: [], playlists: [] })
  await app.complete('/artists/search', [])
  await app.complete('/search/external/grouped', {})
  assert.equal(app.hasClass('no-results'), false)
  await app.complete('/search/external/playlists', undefined, 'Muse', new Error('Service unavailable'))
  assert.equal(app.loading(), 0)
  assert.equal(app.hasClass('no-results'), true)
})

test('a local failure releases the loader after the other sections settle', async () => {
  const app = await mountSearch()
  await app.start()
  await app.complete('/search/', undefined, 'Muse', new Error('Local failure'))
  for (const url of endpoints.slice(1)) await app.complete(url)
  assert.equal(app.loading(), 0)
  assert.equal(app.hasClass('search-error'), true)
  assert.equal(app.hasClass('search-results'), true)
  assert.equal(app.state().cachedQuery, '')
})

test('a failed external track search stays retryable for the same query', async () => {
  const app = await mountSearch({ filter: 'ytmusic' })
  await app.start()
  for (const url of endpoints.filter((url) => url !== '/search/external/grouped')) await app.complete(url)
  await app.complete('/search/external/grouped', undefined, 'Muse', new Error('External failure'))
  assert.equal(app.hasClass('search-error'), true)
  assert.equal(app.hasClass('no-results'), false)
  assert.equal(app.state().cachedQuery, '')

  app.nodes((node) => node.type === 'button' && node.props.children === 'Повторить')[0].props.onClick()
  await app.settle()
  await app.start()
  for (const url of endpoints) await app.complete(url)
  assert.equal(app.hasClass('search-error'), false)
  assert.deepEqual(app.titles(), ['YouTube Music'])
  assert.equal(app.state().cachedQuery, 'Muse')
})

for (const filter of ['library', 'top', 'ytmusic', 'soundcloud']) {
  test(`${filter} waits only for its own results`, async () => {
    const app = await mountSearch({ filter })
    await app.start()
    if (filter === 'library' || filter === 'top') await app.complete('/search/')
    if (filter === 'top') assert.equal(app.loading(), 1, 'Top still needs the external matches')
    if (filter !== 'library') await app.complete('/search/external/grouped')
    assert.equal(app.loading(), 0)
    assert.equal(app.hasClass('search-results'), true)
    app.state().setFilter('all')
    await app.settle()
    assert.equal(app.loading(), 1, 'Switching to all waits for the unfinished upper sections')
    for (const url of endpoints) {
      if (app.requests.some((item) => item.url === url && !item.done)) await app.complete(url)
    }
    assert.equal(app.loading(), 0)
  })
}

test('changing the query hides previous results immediately and ignores cancelled responses', async () => {
  const app = await mountSearch()
  await app.start()
  app.state().setQuery('New')
  app.render()
  assert.equal(app.loading(), 1)
  assert.equal(app.hasClass('search-results'), false)
  await app.start()
  for (const url of endpoints) await app.complete(url, responses[url], 'Muse')
  assert.equal(app.loading(), 1)
  assert.equal(app.state().cachedQuery, '')
  for (const url of endpoints) await app.complete(url, responses[url], 'New')
  assert.equal(app.loading(), 0)
  assert.equal(app.state().resultsQuery, 'New')
  assert.equal(app.state().cachedQuery, 'New')
})

test('a complete cached search opens immediately; a partial search loads again', async () => {
  for (const cachedQuery of ['Muse', '']) {
    const app = await mountSearch({ cachedQuery, resultsQuery: 'Muse', results: responses['/search/'] })
    assert.equal(app.loading(), cachedQuery ? 0 : 1)
    assert.equal(app.hasClass('search-results'), !!cachedQuery)
    await app.start()
    assert.equal(app.requests.length, cachedQuery ? 0 : 4)
  }
})

for (const filter of ['deezer', 'spotify']) {
  test(`${filter} results do not wait for other catalogs or flash while typing`, async () => {
    const app = await mountSearch({ filter })
    assert.equal(app.loading(), 1)
    await app.start()
    await app.complete(`/import/search/${filter}`, [{ id: 9, title: 'Provider track', artist: 'Muse' }])
    assert.equal(app.loading(), 0)
    assert.equal(app.hasClass('search-results'), true)
    app.state().setQuery('New')
    app.render()
    assert.equal(app.loading(), 1)
    assert.equal(app.hasClass('search-results'), false)
    await app.start()
    await app.complete(`/import/search/${filter}`, [], 'New', new Error('Provider unavailable'))
    assert.equal(app.loading(), 0)
    assert.equal(app.hasClass('search-error'), true)
    assert.equal(app.hasClass('no-results'), false)
    await app.complete('/search/', responses['/search/'], 'New')
    app.state().setFilter('library')
    await app.settle()
    assert.equal(app.hasClass('search-error'), false)
  })
}

test('guests keep the same search results and use the regular player', async () => {
  const app = await mountSearch({}, { guest: true })
  await app.start()
  for (const url of endpoints) await app.complete(url)
  assert.equal(app.loading(), 0)
  assert.deepEqual(app.titles(), ['Исполнители', 'Плейлисты', 'Плейлисты сервисов', 'Лучшие совпадения', 'YouTube Music', 'SoundCloud'])
  assert.equal(app.nodes((node) => node.type === 'TrackContextMenu').length, 1)
  assert.equal(app.nodes((node) => node.type === 'SearchTrackTable').length, 0)
  app.nodes((node) => node.props?.className === 'track-item')[0].props.onClick()
  assert.equal(app.played.length, 1)
})

test('desktop search tables keep playback within the selected section', async () => {
  const app = await mountSearch({}, {}, { wide: true })
  await app.start()
  await app.complete('/search/', {
    tracks: [...responses['/search/'].tracks, { id: 8, title: 'Counterfeit', artist: 'Limp Bizkit' }],
    playlists: [],
  })
  for (const url of endpoints.slice(1)) await app.complete(url)
  const tables = app.nodes((node) => node.type === 'SearchTrackTable')
  assert.equal(tables.length, 4)
  assert.equal(app.nodes((node) => node.props?.className === 'track-item').length, 0)
  for (const table of tables) table.props.onPlay(table.props.tracks[0])
  assert.deepEqual(app.played.map((track) => track.id), [3, 8, 4, 5])
  assert.deepEqual(app.queues.map(({ queue }) => Array.from(queue, (track) => track.id)), [[3, 1], [8], [4], [5]])
  assert.deepEqual(app.queues.map(({ source }) => source), ['external', undefined, 'external', 'external'])
})

test('guests can listen to provider search results', async () => {
  const app = await mountSearch({ filter: 'deezer' }, { guest: true })
  await app.start()
  await app.complete('/import/search/deezer', [{ id: 'ytmusic:1', title: 'Provider track', artist: 'Muse' }])
  assert.equal(app.loading(), 0)
  app.nodes((node) => node.props?.className === 'track-item')[0].props.onClick()
  assert.equal(app.played[0].id, 'ytmusic:1')
})
