import { memo, useEffect, useRef } from 'react'
import { usePlayerStore } from '../store/playerStore'
import { useAuthStore } from '../store/authStore'
import { useScreen } from '../hooks/useScreen'
import { usePowerSave } from '../hooks/usePowerSave'
import api from '../services/api'
import { resolveCoverUrl } from '../utils/media'
import { splitArtists } from '../utils/artists'
import {
  peekCachedOrbEntry,
  requestOrbUrl,
  pruneOrbQueue,
  setOrbBakerPaused,
  buildBlurredBgUrl,
} from '../utils/orbBaker'
import { PLAYBACK_ANIMATION_ID } from '../utils/frameMeter'
import { canAnimateIcons } from '../services/iconMotion'
import { boltIconMarkup, playBoltIcon, readTransportPaths } from './icons/boltIconArtwork'
import defaultCover from '../assets/default-cover.webp'
import './FlowTreeOverlay.css'

const SQRT3_HALF = Math.sqrt(3) / 2
const HEX_DIRS = [
  [1, 0],
  [1, -1],
  [0, -1],
  [-1, 0],
  [-1, 1],
  [0, 1],
]
const MOBILE_BREAKPOINT = 768
const INITIAL_NEIGHBORS = 6
const SPAWN_PER_STEP = 3
const MAX_NODES_RETAINED = 64
const TREE_SESSION_KEY = 'bolt-flow-tree-v2'
const SPIN_SPEED_RAD_S = 0.52
const SPIN_PERIOD_MS = ((Math.PI * 2) / SPIN_SPEED_RAD_S) * 1000
const SLOT_CSS = 192
const SLOT_HALF = SLOT_CSS / 2

function hexKey(q, r) {
  return `${q},${r}`
}

function hexDist(q1, r1, q2, r2) {
  const dq = q1 - q2
  const dr = r1 - r2
  return (Math.abs(dq) + Math.abs(dq + dr) + Math.abs(dr)) / 2
}

function trackIdentity(track) {
  if (!track) return null
  if (track.source && track.external_id) return `${track.source}:${track.external_id}`
  return String(track.id ?? track.db_id ?? '')
}

const COLLECTION_KINDS = new Set(['playlist', 'album', 'liked', 'external', 'artist', 'downloads'])

function detectPlaybackContext(ps) {
  const track = ps?.currentTrack || ps?.queue?.[0] || null
  const kind = ps?.playContext?.kind || ps?.source || ''
  const path = ps?.playContext?.path || ''
  const playlistId = ps?.playContext?.playlistId || ''
  const title = ps?.playContext?.title || ''
  const primaryArtist = splitArtists(track?.artist)[0] || ''

  if (kind === 'track_flow' || ps?.source === 'track_flow') {
    const seed = ps.flowSeedTrack
    const key = seed?.track_id || trackIdentity(seed) || JSON.stringify([seed?.artist, seed?.title || title])
    return {
      mode: 'track_flow',
      key: 'track_flow:' + key,
      artist: seed?.artist || '',
      playSource: 'track_flow',
      playContext: ps.playContext,
    }
  }

  if (kind !== 'flow' && (
    COLLECTION_KINDS.has(kind) ||
    path.startsWith('/playlists/') ||
    path.startsWith('/albums/') ||
    path.startsWith('/artists/') ||
    path.startsWith('/external/') ||
    path === '/liked' ||
    path === '/downloads'
  )) {
    const idPart = playlistId || path || title || primaryArtist.toLowerCase()
    return {
      mode: 'collection',
      key: `col:${kind || 'list'}:${idPart}`,
      artist: primaryArtist,
      playSource: ps?.source || kind || 'playlist',
      playContext: ps?.playContext || null,
    }
  }

  if (kind !== 'flow' && kind !== 'wave' && primaryArtist) {
    return {
      mode: 'artist',
      key: `artist:${primaryArtist.toLowerCase()}`,
      artist: primaryArtist,
      playSource: ps?.source || 'artist',
      playContext: ps?.playContext || null,
    }
  }

  return {
    mode: 'flow',
    key: 'flow',
    artist: primaryArtist,
    playSource: ps?.source || 'wave',
    playContext: ps?.playContext || null,
  }
}

function rotatedQueue(ps) {
  const q = Array.isArray(ps?.queue) ? ps.queue : []
  if (q.length <= 1) return q
  const idx = Number.isInteger(ps.currentIndex) && ps.currentIndex >= 0 && ps.currentIndex < q.length
    ? ps.currentIndex
    : 0
  return [...q.slice(idx + 1), ...q.slice(0, idx)]
}

function createEmptyGraph(userId = null) {
  return {
    userId,
    contextKey: 'flow',
    contextMode: 'flow',
    contextArtist: '',
    playSource: 'wave',
    playContext: null,
    fetchedArtists: new Set(),
    idSeq: 1,
    nodes: [],
    nodeMap: new Map(),
    hexMap: new Map(),
    trackNodeMap: new Map(),
    activeId: null,
    defaultNextId: null,
    camX: 0,
    camY: 0,
    targetCamX: 0,
    targetCamY: 0,
    zoom: 1,
    targetZoom: 1,
    panned: false,
    hoveredId: null,
    pool: [],
    nextQueueKeys: [],
    usedKeys: new Set(),
    excludedIds: [],
    fetching: false,
    autoTriggeredFor: null,
  }
}

// Module-level cached tree state: survives closing/reopening "Дерево" with 0 re-fetches!
let cachedGraph = null

function saveTreeSnapshot(g) {
  if (!g || g.nodes.length === 0) return
  try {
    const active = g.nodeMap.get(g.activeId)
    const payload = {
      userId: g.userId,
      contextKey: g.contextKey || 'flow',
      contextMode: g.contextMode || 'flow',
      contextArtist: g.contextArtist || '',
      playSource: g.playSource || 'wave',
      playContext: g.playContext || null,
      activeKey: active?.trackKey || null,
      zoom: g.zoom,
      nodes: g.nodes.slice(-MAX_NODES_RETAINED).map((n) => ({
        q: n.q,
        r: n.r,
        track: n.track,
        visited: n.visited,
        spawnBudget: n.spawnBudget,
        prevAngle: n.prevAngle,
      })),
      excludedIds: g.excludedIds.slice(-120),
    }
    sessionStorage.setItem(TREE_SESSION_KEY, JSON.stringify(payload))
  } catch {
    // Ignore quota / private mode
  }
}

function loadTreeSnapshot(userId) {
  try {
    const raw = sessionStorage.getItem(TREE_SESSION_KEY)
    if (!raw) return null
    const data = JSON.parse(raw)
    if (!data || data.userId !== userId || !Array.isArray(data.nodes) || data.nodes.length === 0) {
      return null
    }
    const g = createEmptyGraph(userId)
    g.contextKey = data.contextKey || 'flow'
    g.contextMode = data.contextMode || 'flow'
    g.contextArtist = data.contextArtist || ''
    g.playSource = data.playSource || 'wave'
    g.playContext = data.playContext || null
    g.zoom = Number.isFinite(data.zoom) ? Math.max(0.75, Math.min(1.45, data.zoom)) : 1
    g.targetZoom = g.zoom
    if (Array.isArray(data.excludedIds)) g.excludedIds = data.excludedIds.slice(-120)
    for (const item of data.nodes) {
      if (!item?.track || !Number.isInteger(item.q) || !Number.isInteger(item.r)) continue
      const id = g.idSeq++
      const ux = item.q + item.r * 0.5
      const uy = item.r * SQRT3_HALF
      const coverUrl = resolveCoverUrl(item.track.cover_url) || defaultCover
      const trackKey = trackIdentity(item.track)
      if (trackKey) g.usedKeys.add(trackKey)
      const isAct = trackKey && trackKey === data.activeKey
      const node = {
        id,
        q: item.q,
        r: item.r,
        ux,
        uy,
        track: item.track,
        trackKey,
        coverUrl,
        visited: Boolean(item.visited),
        spawnBudget: Number.isFinite(item.spawnBudget) ? item.spawnBudget : 0,
        prevAngle: item.prevAngle ?? null,
        spawnAt: 0,
        popped: true,
        activeBoost: isAct ? 1.28 : 1,
        sx: 0,
        sy: 0,
        rx: 0,
        ry: 0,
        phi: 0,
        cosPhi: 1,
        sinPhi: 0,
        theta: 0,
        horizonAlpha: 1,
        visible: false,
      }
      g.nodes.push(node)
      g.nodeMap.set(id, node)
      g.hexMap.set(hexKey(item.q, item.r), node)
      if (trackKey) g.trackNodeMap.set(trackKey, node)
      if (isAct) g.activeId = id
    }
    if (g.nodes.length === 0) return null
    const active = g.nodeMap.get(g.activeId) || g.nodes[0]
    g.activeId = active.id
    active.activeBoost = 1.28
    g.camX = active.ux
    g.camY = active.uy
    g.targetCamX = active.ux
    g.targetCamY = active.uy
    return g
  } catch {
    return null
  }
}

function acquireCachedGraph(userId) {
  if (cachedGraph && cachedGraph.userId === userId) {
    cachedGraph.fetching = false
    cachedGraph.hoveredId = null
    return cachedGraph
  }
  const restored = loadTreeSnapshot(userId)
  cachedGraph = restored || createEmptyGraph(userId)
  return cachedGraph
}

function FlowTreeOverlay({ seedTracks = [], onClose }) {
  const stageRef = useRef(null)
  const orbStageRef = useRef(null)
  const bgLayer0Ref = useRef(null)
  const bgLayer1Ref = useRef(null)

  const { active: screenActive } = useScreen()
  const powerSave = usePowerSave()

  const screenActiveRef = useRef(screenActive)
  screenActiveRef.current = screenActive
  const powerSaveRef = useRef(powerSave)
  powerSaveRef.current = powerSave
  const seedTracksRef = useRef(seedTracks)
  seedTracksRef.current = seedTracks
  const ingestSeedRef = useRef(null)
  const syncEnvRef = useRef(null)

  // Shared cached graph state (persists across close/reopen and page reloads)
  const userId = useAuthStore.getState().user?.id ?? null
  const graphRef = useRef(null)
  if (!graphRef.current || graphRef.current.userId !== userId) {
    graphRef.current = acquireCachedGraph(userId)
  }

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.()
      if (e.key === ' ' && e.target === document.body) {
        e.preventDefault()
        usePlayerStore.getState().togglePlayPause('flow_tree')
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  useEffect(() => {
    ingestSeedRef.current?.(seedTracks)
  }, [seedTracks])

  useEffect(() => {
    syncEnvRef.current?.()
  }, [screenActive, powerSave])

  useEffect(() => {
    const stage = stageRef.current
    const orbStage = orbStageRef.current
    if (!stage || !orbStage) return undefined

    const g = graphRef.current
    if (g.nodeMap.size !== g.nodes.length) {
      g.nodeMap.clear()
      g.hexMap.clear()
      g.trackNodeMap.clear()
      for (const n of g.nodes) {
        g.nodeMap.set(n.id, n)
        g.hexMap.set(hexKey(n.q, n.r), n)
        if (n.trackKey) g.trackNodeMap.set(n.trackKey, n)
      }
    }

    let viewW = stage.clientWidth || window.innerWidth
    let viewH = stage.clientHeight || window.innerHeight
    let stageLeft = 0
    let stageTop = 0
    let disposed = false
    let rafId = 0
    let lastTime = 0
    let pendingPopulateId = null
    let settleWorkTimer = 0
    let playDebounceTimer = 0
    let lastPlayDispatchAt = 0
    let lastLocalSelectAt = 0
    let lastLocalSelectKey = null
    let pendingExternalSync = false
    let fetchGeneration = 0
    let lastFetchAt = 0
    let lastPopulatedHexKey = ''
    let bakerPaused = false
    let metrics = { baseR: 96, spacing: 248, sphereR: 595 }

    const isMobileView = () => viewW <= MOBILE_BREAKPOINT
    const reducedMotionQuery = typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)')
      : null

    const computeMetrics = () => {
      const m = Math.min(viewW, viewH)
      if (isMobileView()) {
        const baseR = Math.max(54, Math.min(78, m * 0.175))
        return { baseR, spacing: baseR * 2.48, sphereR: baseR * 5.8 }
      }
      const baseR = Math.max(82, Math.min(124, m * 0.165))
      return { baseR, spacing: baseR * 2.58, sphereR: baseR * 6.2 }
    }

    const byId = (id) => g.nodeMap.get(id)
    const isVisibleActive = () => screenActiveRef.current && !document.hidden
    const shouldSpin = () =>
      usePlayerStore.getState().isPlaying &&
      isVisibleActive() &&
      !powerSaveRef.current &&
      !reducedMotionQuery?.matches

    // -------------------------------------------------------------------------
    // Zero-<canvas>, Zero-vignette Recycled GPU <img> Pool (192x192 WebP orbs)
    // -------------------------------------------------------------------------
    const allSlots = []
    const freeSlots = []
    const assignedSlots = new Map() // nodeId -> slot
    const requestedUrls = new Set()
    let activeSlot = null

    const activeGlyphEl = document.createElement('div')
    activeGlyphEl.className = 'flow-tree-active-glyph'
    activeGlyphEl.setAttribute('aria-hidden', 'true')
    activeGlyphEl.innerHTML =
      '<span class="flow-tree-glyph-pill">' +
      `<svg class="glyph-play" viewBox="0 0 24 24" fill="currentColor" stroke="none">${boltIconMarkup('play', 'ft-play')}</svg>` +
      `<svg class="glyph-pause" viewBox="0 0 24 24" fill="currentColor" stroke="none">${boltIconMarkup('pause', 'ft-pause')}</svg>` +
      '</span>'
    const glyphPlaySvg = activeGlyphEl.querySelector('.glyph-play')
    const glyphPauseSvg = activeGlyphEl.querySelector('.glyph-pause')
    let lastGlyphPlaying = null
    let lastGlyphHovered = false
    let glyphAnim = null

    const triggerGlyphAnim = (playing, fromPaths = null) => {
      if (!canAnimateIcons()) return
      const targetSvg = playing ? glyphPauseSvg : glyphPlaySvg
      if (!targetSvg || typeof targetSvg.animate !== 'function') return
      glyphAnim?.cancel()
      glyphAnim = null
      const current = playBoltIcon(targetSvg, playing ? 'pause' : 'play', fromPaths)
      glyphAnim = current
      current.finished.then(() => {
        if (glyphAnim === current) glyphAnim = null
      })
    }

    let lastBgKey = ''
    let activeBgSlot = 0

    const applyBgFromImg = (imgEl, node) => {
      if (!node || !imgEl) return
      const key = `${node.id}:${node.coverUrl}`
      if (key === lastBgKey) return
      const bgDataUrl = buildBlurredBgUrl(imgEl, node.coverUrl, isMobileView())
      if (!bgDataUrl) return
      lastBgKey = key
      const nextSlot = activeBgSlot === 0 ? 1 : 0
      const nextImg = nextSlot === 0 ? bgLayer0Ref.current : bgLayer1Ref.current
      const prevImg = activeBgSlot === 0 ? bgLayer0Ref.current : bgLayer1Ref.current
      if (nextImg) {
        nextImg.src = bgDataUrl
        nextImg.classList.add('is-active')
      }
      if (prevImg) {
        prevImg.classList.remove('is-active')
      }
      activeBgSlot = nextSlot
    }

    const createSlot = () => {
      const el = document.createElement('div')
      el.className = 'orb-node'

      const innerEl = document.createElement('div')
      innerEl.className = 'orb-inner is-placeholder'

      const spinEl = document.createElement('div')
      spinEl.className = 'orb-spin'

      const img = document.createElement('img')
      img.className = 'orb-img'
      img.alt = ''
      img.draggable = false
      img.decoding = 'async'

      spinEl.appendChild(img)
      innerEl.appendChild(spinEl)
      el.appendChild(innerEl)
      orbStage.appendChild(el)

      const slot = {
        el,
        innerEl,
        spinEl,
        img,
        nodeId: null,
        boundSrc: '',
        spinAnim: null,
        popAnim: null,
        visible: false,
        lastTransform: '',
        lastOpacity: '',
      }

      img.onload = () => {
        if (disposed) return
        img.classList.add('is-loaded')
        innerEl.classList.remove('is-placeholder')
        if (slot.nodeId !== null && slot.nodeId === g.activeId && pendingPopulateId !== slot.nodeId) {
          const active = byId(g.activeId)
          if (active) applyBgFromImg(img, active)
        }
      }

      allSlots.push(slot)
      return slot
    }

    const initialPoolSize = isMobileView() ? 10 : 16
    for (let i = 0; i < initialPoolSize; i++) {
      freeSlots.push(createSlot())
    }

    const bindSlotSrc = (slot, node) => {
      if (!slot || !node) return
      const entry = peekCachedOrbEntry(node.coverUrl)
      const orbUrl = entry?.src || ''
      if (slot.boundSrc === orbUrl) return
      slot.boundSrc = orbUrl
      if (orbUrl) {
        slot.img.classList.toggle('is-raw', !entry.isBlob)
        slot.img.classList.remove('is-loaded')
        slot.innerEl.classList.add('is-placeholder')
        slot.img.src = orbUrl
        if (slot.img.complete && slot.img.naturalWidth > 0) {
          slot.img.classList.add('is-loaded')
          slot.innerEl.classList.remove('is-placeholder')
          if (node.id === g.activeId && pendingPopulateId !== node.id) {
            applyBgFromImg(slot.img, node)
          }
        }
      } else {
        slot.img.classList.remove('is-loaded', 'is-raw')
        slot.innerEl.classList.add('is-placeholder')
        slot.img.removeAttribute('src')
      }
    }

    const syncGlyphState = () => {
      const playing = usePlayerStore.getState().isPlaying
      const hovered = g.hoveredId !== null && g.hoveredId === g.activeId
      const prevPlaying = lastGlyphPlaying
      const prevHovered = lastGlyphHovered
      lastGlyphPlaying = playing
      lastGlyphHovered = hovered

      let fromPaths = null
      if (prevPlaying !== null && prevPlaying !== playing && canAnimateIcons()) {
        const prevSvg = prevPlaying ? glyphPauseSvg : glyphPlaySvg
        try {
          if (prevSvg) fromPaths = readTransportPaths(prevSvg)
        } catch {
          fromPaths = null
        }
      }

      activeGlyphEl.classList.toggle('is-paused', !playing)
      activeGlyphEl.classList.toggle('is-hovered', hovered)

      if (prevPlaying !== null && prevPlaying !== playing) {
        triggerGlyphAnim(playing, fromPaths)
      }
    }

    const syncActiveSpin = () => {
      syncGlyphState()
      if (!activeSlot) return
      if (!activeSlot.spinAnim && typeof activeSlot.spinEl.animate === 'function') {
        activeSlot.spinAnim = activeSlot.spinEl.animate(
          [{ transform: 'rotate(0deg)' }, { transform: 'rotate(360deg)' }],
          { duration: SPIN_PERIOD_MS, iterations: Infinity },
        )
        activeSlot.spinAnim.id = PLAYBACK_ANIMATION_ID
        activeSlot.spinAnim.pause()
      }
      if (!activeSlot.spinAnim) return
      if (shouldSpin()) activeSlot.spinAnim.play()
      else activeSlot.spinAnim.pause()
    }

    const bindActiveSlot = (slot) => {
      if (activeSlot === slot) {
        syncActiveSpin()
        return
      }
      if (activeSlot) {
        activeSlot.el.classList.remove('is-active')
        activeSlot.spinAnim?.cancel()
        activeSlot.spinAnim = null
      }
      activeSlot = slot || null
      if (activeSlot) {
        activeSlot.el.classList.add('is-active')
        if (activeGlyphEl.parentElement !== activeSlot.innerEl) {
          activeSlot.innerEl.appendChild(activeGlyphEl)
        }
        syncActiveSpin()
      } else if (activeGlyphEl.parentElement) {
        activeGlyphEl.remove()
      }
    }

    const releaseSlot = (slot) => {
      if (!slot) return
      if (activeSlot === slot) bindActiveSlot(null)
      if (slot.nodeId != null) {
        assignedSlots.delete(slot.nodeId)
        slot.nodeId = null
      }
      slot.popAnim?.cancel()
      slot.popAnim = null
      slot.spinAnim?.cancel()
      slot.spinAnim = null
      if (slot.visible) {
        slot.el.classList.remove('is-visible')
        slot.visible = false
      }
      slot.el.classList.remove('is-hovered', 'is-active')
      freeSlots.push(slot)
    }

    const setMovingState = (moving) => {
      if (moving === bakerPaused) return
      bakerPaused = moving
      setOrbBakerPaused(moving)
    }

    const requestNodeCover = (node, priority = 1) => {
      if (!node || !node.coverUrl) return
      const cached = peekCachedOrbEntry(node.coverUrl)
      if (cached) {
        const slot = assignedSlots.get(node.id)
        if (slot) bindSlotSrc(slot, node)
        return
      }
      if (requestedUrls.has(node.coverUrl)) return
      requestedUrls.add(node.coverUrl)

      requestOrbUrl(node.coverUrl, defaultCover, priority).then((entry) => {
        requestedUrls.delete(node.coverUrl)
        if (disposed || !entry) return
        for (const [nid, slot] of assignedSlots) {
          const n = byId(nid)
          if (n && n.coverUrl === node.coverUrl) {
            bindSlotSrc(slot, n)
          }
        }
      })
    }

    let tick = () => {}
    const onFrame = (now) => tick(now)
    const wake = () => {
      if (disposed || rafId || !isVisibleActive()) return
      lastTime = 0
      rafId = requestAnimationFrame(onFrame)
    }

    const refreshStageRect = () => {
      const r = stage.getBoundingClientRect()
      stageLeft = r.left
      stageTop = r.top
      return r
    }

    let didInitResize = false
    const resize = () => {
      const r = refreshStageRect()
      const nextW = Math.max(1, r.width)
      const nextH = Math.max(1, r.height)
      if (didInitResize && nextW === viewW && nextH === viewH) {
        return
      }
      didInitResize = true
      viewW = nextW
      viewH = nextH
      metrics = computeMetrics()
      orbStage.style.cursor = nextW <= MOBILE_BREAKPOINT ? 'default' : 'grab'
      wake()
    }
    resize()
    window.addEventListener('resize', resize)
    const resizeObserver = typeof ResizeObserver === 'function' ? new ResizeObserver(resize) : null
    resizeObserver?.observe(stage)

    const hexToUnit = (q, r) => ({
      ux: q + r * 0.5,
      uy: r * SQRT3_HALF,
    })

    const unitToNearestHex = (ux, uy) => {
      const fr = uy / SQRT3_HALF
      const fq = ux - fr * 0.5
      const fs = -fq - fr
      let rq = Math.round(fq)
      let rr = Math.round(fr)
      const rs = Math.round(fs)
      const dq = Math.abs(rq - fq)
      const dr = Math.abs(rr - fr)
      const ds = Math.abs(rs - fs)
      if (dq > dr && dq > ds) rq = -rr - rs
      else if (dr > ds) rr = -rq - rs
      return { q: rq, r: rr }
    }

    const pushToPool = (tracks) => {
      if (!Array.isArray(tracks)) return
      for (const t of tracks) {
        const key = trackIdentity(t)
        if (!key || g.usedKeys.has(key)) continue
        if (g.pool.some((x) => trackIdentity(x) === key)) continue
        g.pool.push(t)
      }
    }
    ingestSeedRef.current = () => {}

    let populateAround = () => 0
    let projectNodes = () => {}
    let syncPool = () => {}

    const populateViewportIfPanned = (force = false) => {
      if (!g.panned || isMobileView()) return 0
      const centerHex = unitToNearestHex(g.camX, g.camY)
      const key = hexKey(centerHex.q, centerHex.r)
      if (!force && key === lastPopulatedHexKey) return 0
      lastPopulatedHexKey = key

      const active = byId(g.activeId)
      let spawned = 0
      if (!g.hexMap.has(key)) {
        const track = takeNextTrack()
        if (track) {
          createNode({ track, q: centerHex.q, r: centerHex.r, instant: false, delayMs: 0, priority: 1 })
          spawned++
        }
      }
      const remaining = Math.max(0, SPAWN_PER_STEP - spawned)
      if (remaining > 0) {
        spawned += populateAround(
          { id: active?.id ?? -1, q: centerHex.q, r: centerHex.r, spawnBudget: remaining },
          null,
          false,
        )
      }
      return spawned
    }

    const fetchMoreTracks = async (force = false) => {
      if (g.fetching || disposed) return
      const now = performance.now()
      if (!force && lastFetchAt && now - lastFetchAt < 4000) return
      const gen = fetchGeneration
      g.fetching = true
      lastFetchAt = now
      try {
        const mobile = isMobileView()
        const before = g.pool.length
        if (g.contextMode === 'track_flow' && usePlayerStore.getState().queue.length === 1) {
          // Share the initial request with startTrackFlow, even when opened synchronously.
          await Promise.resolve()
          if (disposed || gen !== fetchGeneration) return
          await usePlayerStore.getState().extendFlowIfNeeded()
          if (disposed || gen !== fetchGeneration) return
          pushToPool(rotatedQueue(usePlayerStore.getState()))
        }

        // Adapt to artist / collection context first: fetch tracks of the active artist
        const activeNode = byId(g.activeId)
        const artistName =
          splitArtists(activeNode?.track?.artist)[0] || g.contextArtist || ''
        const artistKeyLower = artistName.toLowerCase()
        if (
          (g.contextMode === 'artist' || g.contextMode === 'collection') &&
          artistName &&
          !g.fetchedArtists.has(artistKeyLower)
        ) {
          g.fetchedArtists.add(artistKeyLower)
          try {
            const { data: artistData } = await api.get('/artists', {
              params: { name: artistName, limit: 24 },
              skipErrorToast: true,
            })
            if (disposed || gen !== fetchGeneration) return
            const artistTracks = [
              ...(Array.isArray(artistData?.tracks) ? artistData.tracks : []),
              ...(Array.isArray(artistData?.external) ? artistData.external : []),
            ]
            pushToPool(artistTracks)
          } catch {
            // Fall through to flow recommendations
          }
        }

        // Top up from personalized Flow when in flow mode or when artist/playlist pool runs low
        if (!disposed && gen === fetchGeneration && g.pool.length < 6) {
          const ids = g.excludedIds.slice(-120)
          while (ids.join(',').length > 4000) ids.shift()
          const exclude = ids.join(',')
          const trackFlow = g.contextMode === 'track_flow'
          const player = usePlayerStore.getState()
          const limit = mobile ? 10 : 12
          const seed = player.flowSeedTrack || { title: g.playContext?.title }
          const { data } = await api.get(trackFlow ? '/recommendations/flow/track' : '/recommendations/flow', {
            params: trackFlow
              ? { ...seed, limit, exclude, sess: player._trackFlowSessionParam() }
              : { limit, exclude, hour: new Date().getHours(), sess: player._flowSessionParam() },
            skipErrorToast: true,
          })
          if (!disposed && gen === fetchGeneration && Array.isArray(data) && data.length > 0) {
            pushToPool(data)
          }
        }

        if (!disposed && gen === fetchGeneration && g.pool.length > before) {
          for (const t of g.pool.slice(before)) {
            const k = trackIdentity(t)
            if (k && !g.nextQueueKeys.includes(k)) g.nextQueueKeys.push(k)
          }
          let spawned = 0
          if (g.panned && !mobile) {
            spawned = populateViewportIfPanned(true)
          } else {
            const active = byId(g.activeId)
            if (active) {
              spawned = populateAround(active, active.prevAngle, false)
              if (!g.defaultNextId) g.defaultNextId = pickNextFor(active)
              syncStoreQueue(active)
            }
          }
          if (spawned > 0 && !rafId) {
            projectNodes()
            syncPool(performance.now())
          }
          saveTreeSnapshot(g)
        }
      } catch {
        // Keep operating with existing tracks if offline / request fails
      } finally {
        if (gen === fetchGeneration) g.fetching = false
      }
    }

    const takeNextTrack = () => {
      const minPool = 6
      if (g.pool.length < minPool) fetchMoreTracks(g.pool.length <= 1)
      const next = g.pool.shift()
      if (next) {
        const key = trackIdentity(next)
        if (key) g.usedKeys.add(key)
        if (next.id != null) g.excludedIds.push(next.id)
        return next
      }
      return null
    }

    const pruneDistantNodes = (centerNode) => {
      if (!centerNode || g.nodes.length <= MAX_NODES_RETAINED) return
      const kept = []
      for (const n of g.nodes) {
        if (n.id === centerNode.id || hexDist(n.q, n.r, centerNode.q, centerNode.r) <= 3) {
          kept.push(n)
        } else {
          const slot = assignedSlots.get(n.id)
          if (slot) releaseSlot(slot)
          g.nodeMap.delete(n.id)
          g.hexMap.delete(hexKey(n.q, n.r))
          if (n.trackKey && g.trackNodeMap.get(n.trackKey) === n) {
            g.trackNodeMap.delete(n.trackKey)
          }
        }
      }
      g.nodes = kept
    }

    const createNode = ({ track, q, r, instant = false, delayMs = 0, priority = 1 }) => {
      const id = g.idSeq++
      const { ux, uy } = hexToUnit(q, r)
      const now = performance.now()
      const coverUrl = resolveCoverUrl(track?.cover_url) || defaultCover
      const trackKey = trackIdentity(track)
      const node = {
        id,
        q,
        r,
        ux,
        uy,
        track,
        trackKey,
        coverUrl,
        visited: q === 0 && r === 0,
        spawnBudget: q === 0 && r === 0 ? INITIAL_NEIGHBORS : SPAWN_PER_STEP,
        prevAngle: null,
        spawnAt: instant ? 0 : now + delayMs,
        popped: instant,
        activeBoost: q === 0 && r === 0 ? 1.28 : 1,
        sx: 0,
        sy: 0,
        rx: 0,
        ry: 0,
        phi: 0,
        cosPhi: 1,
        sinPhi: 0,
        theta: 0,
        horizonAlpha: 1,
        visible: false,
      }
      g.nodes.push(node)
      g.nodeMap.set(id, node)
      g.hexMap.set(hexKey(q, r), node)
      if (trackKey) g.trackNodeMap.set(trackKey, node)
      requestNodeCover(node, priority)
      return node
    }

    // 7 discs initially (1 center + 6 Ring-1 neighbors), then 3 new discs per track switch
    populateAround = (centerNode, forwardAngle = null, instant = false) => {
      if (!centerNode || centerNode.spawnBudget <= 0) return 0
      const emptySlots = []
      for (const [dq, dr] of HEX_DIRS) {
        const q = centerNode.q + dq
        const r = centerNode.r + dr
        if (g.hexMap.has(hexKey(q, r))) continue
        const angle = Math.atan2(dr * SQRT3_HALF, dq + dr * 0.5)
        let diff = 0
        if (forwardAngle != null) {
          diff = Math.abs(Math.atan2(Math.sin(angle - forwardAngle), Math.cos(angle - forwardAngle)))
        }
        emptySlots.push({ q, r, diff })
      }
      if (forwardAngle != null) {
        emptySlots.sort((a, b) => a.diff - b.diff)
      }
      let spawned = 0
      for (const slot of emptySlots) {
        if (centerNode.spawnBudget <= 0) break
        const track = takeNextTrack()
        if (!track) break
        createNode({
          track,
          q: slot.q,
          r: slot.r,
          instant,
          delayMs: instant ? 0 : spawned * 40,
          priority: 1,
        })
        centerNode.spawnBudget--
        spawned++
      }
      if (g.pool.length < 6) fetchMoreTracks()
      pruneDistantNodes(centerNode)
      return spawned
    }

    const getRing1Neighbors = (node) => {
      if (!node) return []
      const res = []
      for (const [dq, dr] of HEX_DIRS) {
        const nb = g.hexMap.get(hexKey(node.q + dq, node.r + dr))
        if (nb) res.push(nb)
      }
      return res
    }

    const pickNextFor = (node) => {
      const ring1 = getRing1Neighbors(node)
      const unvisited = ring1.filter((n) => !n.visited)
      const candidates = unvisited.length ? unvisited : ring1
      if (!candidates.length) return node?.id ?? null

      // Prefer the exact track that comes next in the Flow / playlist queue order
      if (g.nextQueueKeys.length > 0) {
        let best = null
        let bestIdx = Infinity
        for (const n of candidates) {
          const idx = n.trackKey ? g.nextQueueKeys.indexOf(n.trackKey) : -1
          if (idx !== -1 && idx < bestIdx) {
            bestIdx = idx
            best = n
          }
        }
        if (best) return best.id
      }

      // Fallback: earliest-spawned neighbor from the Flow pool
      let earliest = candidates[0]
      for (let i = 1; i < candidates.length; i++) {
        if (candidates[i].id < earliest.id) earliest = candidates[i]
      }
      return earliest.id
    }

    const buildTreeQueue = (node) => {
      if (!node?.track) return []
      const ring1 = getRing1Neighbors(node).filter((n) => n.track)
      const ordered = []
      const seen = new Set([trackIdentity(node.track)])
      const pushUnique = (track) => {
        const key = trackIdentity(track)
        if (!key || seen.has(key)) return
        seen.add(key)
        ordered.push(track)
      }
      const def = ring1.find((n) => n.id === g.defaultNextId)
      if (def) pushUnique(def.track)
      for (const nb of ring1) {
        if (nb.id !== g.defaultNextId) pushUnique(nb.track)
      }
      if (g.contextMode === 'collection' && g.pool.length > 0) {
        for (const t of g.pool.slice(0, 60)) pushUnique(t)
      }
      return [node.track, ...ordered]
    }

    const syncStoreQueue = (node) => {
      const nextQueue = buildTreeQueue(node)
      if (nextQueue.length <= 1) return
      const curQueue = usePlayerStore.getState().queue
      if (
        Array.isArray(curQueue) &&
        curQueue.length === nextQueue.length &&
        curQueue.every((t, idx) => trackIdentity(t) === trackIdentity(nextQueue[idx]))
      ) {
        return
      }
      usePlayerStore.setState({
        queue: nextQueue,
        currentIndex: 0,
        shuffledOrder: [],
        isShuffle: false,
      })
    }

    const selectNode = (id, playNow = true) => {
      if (id === g.activeId) {
        if (g.panned) {
          g.panned = false
          lastPopulatedHexKey = ''
          const cur = byId(id)
          if (cur) { g.targetCamX = cur.ux; g.targetCamY = cur.uy }
          wake()
          return
        }
        usePlayerStore.getState().togglePlayPause('flow_tree')
        return
      }
      const target = byId(id)
      if (!target) return

      g.panned = false
      lastPopulatedHexKey = ''
      if (settleWorkTimer) {
        clearTimeout(settleWorkTimer)
        settleWorkTimer = 0
      }

      const prev = byId(g.activeId)
      const forwardAngle = prev ? Math.atan2(target.uy - prev.uy, target.ux - prev.ux) : null

      // If clicking a hovered disc (CSS scale 1.07), start activeBoost at 1.07 and clear hover
      // so the disc grows smoothly 1.07 -> 1.28 with zero shrink-then-grow shake!
      if (g.hoveredId === target.id) {
        target.activeBoost = Math.max(target.activeBoost ?? 1, 1.07)
      }
      if (g.hoveredId !== null) {
        assignedSlots.get(g.hoveredId)?.el.classList.remove('is-hovered')
        g.hoveredId = null
      }

      g.activeId = target.id
      target.visited = true
      if (forwardAngle != null) target.prevAngle = forwardAngle
      g.autoTriggeredFor = null

      pendingPopulateId = target.id
      requestNodeCover(target, 0)
      g.defaultNextId = pickNextFor(target)
      g.targetCamX = target.ux
      g.targetCamY = target.uy

      const targetSlot = assignedSlots.get(target.id)
      if (targetSlot) bindActiveSlot(targetSlot)

      wake()

      if (playNow && target.track) {
        const nowTs = performance.now()
        lastLocalSelectAt = nowTs
        lastLocalSelectKey = target.trackKey
        if (playDebounceTimer) {
          clearTimeout(playDebounceTimer)
          playDebounceTimer = 0
        }
        // Normal click (>300ms since last switch): play immediately (0ms latency + iOS gesture safe).
        // Rapid burst clicking: debounce intermediate playTrack calls so Player/audio/lyrics don't storm!
        // prefetchCount: 0 avoids spawning 3 parallel yt-dlp backend processes on every tree click.
        const playOpts = { prefetchCount: 0, playContext: g.playContext }
        if (nowTs - lastPlayDispatchAt > 300) {
          lastPlayDispatchAt = nowTs
          usePlayerStore.getState().playTrack(target.track, buildTreeQueue(target), g.playSource || 'wave', playOpts)
        } else {
          playDebounceTimer = setTimeout(() => {
            playDebounceTimer = 0
            if (disposed) return
            const cur = byId(g.activeId)
            if (cur?.track) {
              lastPlayDispatchAt = performance.now()
              lastLocalSelectAt = lastPlayDispatchAt
              lastLocalSelectKey = cur.trackKey
              usePlayerStore.getState().playTrack(cur.track, buildTreeQueue(cur), g.playSource || 'wave', playOpts)
            }
          }, 220)
        }
      } else {
        syncStoreQueue(target)
      }
    }

    const rebuildForPlayback = (ps, { renderNow = true } = {}) => {
      const rootTrack = ps?.currentTrack || ps?.queue?.[0] || seedTracksRef.current?.[0]
      if (!rootTrack) return
      const ctx = detectPlaybackContext(ps)
      const rootKey = trackIdentity(rootTrack)

      fetchGeneration++
      lastFetchAt = 0
      pendingPopulateId = null
      lastPopulatedHexKey = ''
      lastBgKey = ''
      if (settleWorkTimer) {
        clearTimeout(settleWorkTimer)
        settleWorkTimer = 0
      }
      if (playDebounceTimer) {
        clearTimeout(playDebounceTimer)
        playDebounceTimer = 0
      }
      for (const [, slot] of [...assignedSlots]) {
        releaseSlot(slot)
      }

      const fresh = createEmptyGraph(g.userId)
      Object.assign(g, fresh)
      g.contextKey = ctx.key
      g.contextMode = ctx.mode
      g.contextArtist = ctx.artist
      g.playSource = ctx.playSource
      g.playContext = ctx.playContext

      if (rootKey) g.usedKeys.add(rootKey)
      if (rootTrack.id != null) g.excludedIds.push(rootTrack.id)

      const queueTracks = rotatedQueue(ps)
      if (ctx.mode === 'collection' || ctx.mode === 'track_flow') {
        pushToPool(queueTracks)
      } else if (ctx.mode === 'artist') {
        const targetArtist = ctx.artist.toLowerCase()
        const sameArtistQueue = queueTracks.filter((t) =>
          splitArtists(t?.artist).some((a) => a.toLowerCase() === targetArtist),
        )
        pushToPool(sameArtistQueue)
      } else {
        // Flow mode: use ONLY real Flow tracks (current flow queue / preload / preview),
        // NEVER static Home "Рекомендуемые треки" seedTracks!
        if (ps.source === 'flow' || ps.flowActive) {
          pushToPool(queueTracks)
        }
        pushToPool(ps.flowPreload?.tracks)
        pushToPool(Array.isArray(ps.flowPreview) ? ps.flowPreview : ps.flowPreview?.tracks)
      }
      g.nextQueueKeys = g.pool.map(trackIdentity).filter(Boolean)

      const root = createNode({ track: rootTrack, q: 0, r: 0, instant: true, priority: 0 })
      g.activeId = root.id
      g.camX = root.ux
      g.camY = root.uy
      g.targetCamX = root.ux
      g.targetCamY = root.uy
      populateAround(root, null, false)
      g.defaultNextId = pickNextFor(root)
      if (ctx.mode !== 'collection') {
        syncStoreQueue(root)
      }
      if (g.pool.length < 6) fetchMoreTracks(true)
      saveTreeSnapshot(g)

      if (renderNow) {
        projectNodes()
        syncPool(performance.now())
        const actSlot = assignedSlots.get(root.id)
        if (actSlot?.img && actSlot.img.complete && actSlot.img.naturalWidth > 0) {
          applyBgFromImg(actSlot.img, root)
        }
      }
    }

    const syncExternalPlayback = (ps) => {
      const track = ps?.currentTrack
      if (!track) return
      const curKey = trackIdentity(track)
      if (!curKey) return
      const nextCtx = detectPlaybackContext(ps)
      const active = byId(g.activeId)

      // Context switched (new playlist / album / artist / flow) or track is outside current tree -> rebuild!
      if (nextCtx.key !== g.contextKey || !g.trackNodeMap.has(curKey)) {
        rebuildForPlayback(ps, { renderNow: true })
        return
      }
      // Same context & track is already a disc in the tree -> smoothly glide to it
      if (active && active.trackKey !== curKey) {
        const match = g.trackNodeMap.get(curKey)
        if (match) selectNode(match.id, false)
      }
    }

    // Seed / restore graph matching current playback context (Flow, Playlist, Album, Artist, or single track)
    const ps = usePlayerStore.getState()
    const initCtx = detectPlaybackContext(ps)
    const rootTrack = ps.currentTrack || ps.queue?.[0] || seedTracksRef.current?.[0]
    const rootKey = trackIdentity(rootTrack)

    if (
      g.nodes.length === 0 ||
      g.contextKey !== initCtx.key ||
      (rootKey && !g.trackNodeMap.has(rootKey))
    ) {
      rebuildForPlayback(ps, { renderNow: false })
    } else {
      // Restore cached discs immediately (no re-pop animation, L1/L2 sprite cache hit!)
      if (initCtx.mode === 'collection' || initCtx.mode === 'track_flow') {
        pushToPool(rotatedQueue(ps))
      } else if (initCtx.mode === 'flow') {
        if (ps.source === 'flow' || ps.flowActive) {
          pushToPool(rotatedQueue(ps))
        }
        pushToPool(ps.flowPreload?.tracks)
        pushToPool(Array.isArray(ps.flowPreview) ? ps.flowPreview : ps.flowPreview?.tracks)
      }
      if (g.nextQueueKeys.length === 0 && g.pool.length > 0) {
        g.nextQueueKeys = g.pool.map(trackIdentity).filter(Boolean)
      }
      if (rootKey && g.trackNodeMap.has(rootKey)) {
        const matched = g.trackNodeMap.get(rootKey)
        if (matched && matched.id !== g.activeId) {
          for (const n of g.nodes) n.activeBoost = n.id === matched.id ? 1.28 : 1
          g.activeId = matched.id
          g.panned = false
          g.camX = matched.ux
          g.camY = matched.uy
          g.targetCamX = matched.ux
          g.targetCamY = matched.uy
        }
      }
      for (const n of g.nodes) {
        n.popped = true
        n.activeBoost = n.id === g.activeId ? 1.28 : 1
      }
      const active = byId(g.activeId)
      if (active) {
        requestNodeCover(active, 0)
        populateAround(active, active.prevAngle, false)
        g.defaultNextId = pickNextFor(active)
        if (g.contextMode !== 'collection') syncStoreQueue(active)
      }
    }

    // Project nodes onto spherical fisheye dome
    projectNodes = () => {
      const { baseR, spacing, sphereR } = metrics
      const cx = viewW * 0.5
      const cy = viewH * 0.5
      const scaledSpacing = spacing * g.zoom
      const scaledBaseR = baseR * g.zoom
      const effSphereR = sphereR * Math.pow(g.zoom, 0.45)

      for (const n of g.nodes) {
        const wx = (n.ux - g.camX) * scaledSpacing
        const wy = (n.uy - g.camY) * scaledSpacing
        const dist = Math.hypot(wx, wy)
        const theta = dist / effSphereR

        if (theta >= 1.44) {
          n.visible = false
          continue
        }

        const phi = dist > 0.001 ? Math.atan2(wy, wx) : 0
        const cosPhi = dist > 0.001 ? wx / dist : 1
        const sinPhi = dist > 0.001 ? wy / dist : 0
        const projDist = dist > 0.001 ? effSphereR * Math.sin(theta) : 0
        const sx = cx + cosPhi * projDist
        const sy = cy + sinPhi * projDist

        const cosT = Math.max(0.05, Math.cos(theta))
        const scaleT = Math.pow(cosT, 0.52)
        const scaleR = Math.pow(cosT, 1.42)
        const rScalar = scaledBaseR * (n.activeBoost ?? 1)

        n.sx = sx
        n.sy = sy
        n.phi = phi
        n.cosPhi = cosPhi
        n.sinPhi = sinPhi
        n.rx = rScalar * scaleR
        n.ry = rScalar * scaleT
        n.theta = theta
        n.horizonAlpha = theta > 1.15 ? Math.max(0, (1.44 - theta) / 0.29) : 1
        n.visible =
          n.horizonAlpha > 0.02 &&
          sx + n.ry >= -12 &&
          sx - n.ry <= viewW + 12 &&
          sy + n.ry >= -12 &&
          sy - n.ry <= viewH + 12
      }
    }

    // Bind visible nodes to recycled GPU <img> slots (dirty-checked transform & opacity only)
    syncPool = (now) => {
      for (const [nid, slot] of assignedSlots) {
        const n = byId(nid)
        if (!n || !n.visible) {
          releaseSlot(slot)
        }
      }

      const reduced = Boolean(reducedMotionQuery?.matches)
      let nextActiveSlot = null

      for (const n of g.nodes) {
        if (!n.visible) continue
        let slot = assignedSlots.get(n.id)
        const newlyBound = !slot
        if (!slot) {
          slot = freeSlots.length > 0 ? freeSlots.pop() : createSlot()
          slot.nodeId = n.id
          assignedSlots.set(n.id, slot)
          slot.lastTransform = ''
          slot.lastOpacity = ''
          bindSlotSrc(slot, n)
          if (!peekCachedOrbEntry(n.coverUrl)) {
            requestNodeCover(n, n.id === g.activeId ? 0 : 2)
          }
        }

        const isAct = n.id === g.activeId
        if (isAct) nextActiveSlot = slot

        if (!slot.visible) {
          slot.el.classList.add('is-visible')
          slot.visible = true
        }

        // One-shot compositor WAAPI pop-in for newly spawned discs (0 Hz JS rAF!)
        if (!n.popped) {
          n.popped = true
          if (!reduced && typeof slot.innerEl.animate === 'function') {
            slot.popAnim?.cancel()
            slot.popAnim = slot.innerEl.animate(
              [
                { opacity: 0, transform: 'scale(0.45)' },
                { opacity: 1, transform: 'scale(1)' },
              ],
              {
                duration: 260,
                delay: Math.max(0, n.spawnAt - now),
                easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
                fill: 'backwards',
              },
            )
          }
        } else if (newlyBound && slot.popAnim) {
          slot.popAnim.cancel()
          slot.popAnim = null
        }

        // Smooth high-precision 2D matrix() (zero quantization jitter during glides!)
        const tx = (n.sx - SLOT_HALF).toFixed(2)
        const ty = (n.sy - SLOT_HALF).toFixed(2)
        const sx = (n.rx * 2) / SLOT_CSS
        const sy = (n.ry * 2) / SLOT_CSS
        let transform
        if (Math.abs(sx - sy) < 0.001) {
          const s = sy.toFixed(4)
          transform = `matrix(${s},0,0,${s},${tx},${ty})`
        } else {
          const c = n.cosPhi
          const s = n.sinPhi
          const c2 = c * c
          const s2 = s * s
          const a = (sx * c2 + sy * s2).toFixed(4)
          const b = ((sx - sy) * c * s).toFixed(4)
          const d = (sx * s2 + sy * c2).toFixed(4)
          transform = `matrix(${a},${b},${b},${d},${tx},${ty})`
        }

        if (transform !== slot.lastTransform) {
          slot.el.style.transform = transform
          slot.lastTransform = transform
        }

        let op
        if (isAct) {
          op = n.horizonAlpha >= 0.995 ? '1' : n.horizonAlpha.toFixed(2)
        } else {
          const depthDim = Math.min(0.24, n.theta * 0.22)
          const dimFactor = 1 - Math.min(0.54, (n.visited ? 0.34 : 0.24) + depthDim)
          op = (n.horizonAlpha * dimFactor).toFixed(2)
        }
        if (op !== slot.lastOpacity) {
          slot.el.style.opacity = op
          slot.lastOpacity = op
        }

        if (newlyBound && n.id === g.hoveredId) {
          slot.el.classList.add('is-hovered')
        }
      }

      bindActiveSlot(nextActiveSlot)
    }

    // Demand-driven VSync animation loop: native frame pacing (zero skipped-frame shake!)
    // and sub-pixel settle threshold (zero end-of-glide snap!).
    tick = (now) => {
      rafId = 0
      if (disposed || !isVisibleActive()) return

      const dt = lastTime ? Math.min(0.033, Math.max(0.001, (now - lastTime) / 1000)) : (1 / 60)
      lastTime = now

      const active = byId(g.activeId)
      let layoutAnimating = false

      const kBoost = 1 - Math.exp(-12.5 * dt)
      const kCam = 1 - Math.exp(-11.5 * dt)
      const kZoom = 1 - Math.exp(-11.5 * dt)

      for (const n of g.nodes) {
        const boostTarget = n.id === g.activeId ? 1.28 : 1
        const curBoost = n.activeBoost ?? 1
        const dBoost = boostTarget - curBoost
        if (Math.abs(dBoost) > 0.0015) {
          n.activeBoost = curBoost + dBoost * kBoost
          layoutAnimating = true
        } else if (curBoost !== boostTarget) {
          n.activeBoost = boostTarget
        }
      }

      if (active && !g.panned) {
        g.targetCamX = active.ux
        g.targetCamY = active.uy
      }
      const dCamX = g.targetCamX - g.camX
      const dCamY = g.targetCamY - g.camY
      const dZoom = g.targetZoom - g.zoom
      if (Math.abs(dCamX) > 0.0015) { g.camX += dCamX * kCam; layoutAnimating = true } else { g.camX = g.targetCamX }
      if (Math.abs(dCamY) > 0.0015) { g.camY += dCamY * kCam; layoutAnimating = true } else { g.camY = g.targetCamY }
      if (Math.abs(dZoom) > 0.0015) { g.zoom += dZoom * kZoom; layoutAnimating = true } else { g.zoom = g.targetZoom }

      setMovingState(layoutAnimating || dragging)

      if (layoutAnimating) {
        projectNodes()
        syncPool(now)
        rafId = requestAnimationFrame(onFrame)
        return
      }

      // Camera glide settled: debounce heavy post-glide work (bg crossfade + Ring-2 spawns + queue prune)
      // so rapid click bursts NEVER pile up offscreen worker jobs, bg encodes, or API bursts!
      projectNodes()
      syncPool(now)

      if ((!g.panned && active && pendingPopulateId === active.id) || (g.panned && !isMobileView() && !dragging)) {
        if (settleWorkTimer) clearTimeout(settleWorkTimer)
        settleWorkTimer = setTimeout(() => {
          settleWorkTimer = 0
          if (disposed || dragging || rafId) return
          const curActive = byId(g.activeId)
          let spawned = 0
          if (!g.panned && curActive && pendingPopulateId === curActive.id) {
            pendingPopulateId = null
            const actSlot = assignedSlots.get(curActive.id)
            if (actSlot?.img) applyBgFromImg(actSlot.img, curActive)
            spawned = populateAround(curActive, curActive.prevAngle, false)
            g.defaultNextId = pickNextFor(curActive)
            syncStoreQueue(curActive)
          } else if (g.panned && !isMobileView()) {
            spawned = populateViewportIfPanned(false)
          }
          if (spawned > 0) {
            projectNodes()
            syncPool(performance.now())
          }
          // Cancel any stale queued worker jobs for discs no longer visible
          const visUrls = new Set()
          for (const n of g.nodes) {
            if (n.visible && n.coverUrl) visUrls.add(n.coverUrl)
          }
          pruneOrbQueue(visUrls)
          saveTreeSnapshot(g)
        }, 60)
      }
    }

    const unsubscribePlayer = usePlayerStore.subscribe((state, prev) => {
      if (disposed) return

      if (state.isPlaying !== prev.isPlaying) {
        syncActiveSpin()
      }

      if (
        state.currentTrack !== prev.currentTrack ||
        state.source !== prev.source ||
        state.playContext !== prev.playContext
      ) {
        const curKey = trackIdentity(state.currentTrack)
        const isOwnEcho =
          detectPlaybackContext(state).key === g.contextKey && (
            Boolean(playDebounceTimer) ||
            (curKey && curKey === lastLocalSelectKey && performance.now() - lastLocalSelectAt < 800)
          )
        if (!isOwnEcho && curKey) {
          if (!isVisibleActive()) {
            pendingExternalSync = true
          } else {
            syncExternalPlayback(state)
          }
        }
      }

      if (
        state.currentTime !== prev.currentTime &&
        state.isPlaying &&
        state.duration > 4 &&
        state.currentTime >= state.duration - 1.2 &&
        g.defaultNextId &&
        g.autoTriggeredFor !== g.activeId
      ) {
        g.autoTriggeredFor = g.activeId
        selectNode(g.defaultNextId, true)
      }
    })

    const handleVisibilityOrEnvChange = () => {
      if (disposed) return
      if (!isVisibleActive()) {
        if (rafId) {
          cancelAnimationFrame(rafId)
          rafId = 0
        }
        activeSlot?.spinAnim?.pause()
      } else {
        if (pendingExternalSync) {
          pendingExternalSync = false
          syncExternalPlayback(usePlayerStore.getState())
        }
        syncActiveSpin()
      }
    }
    syncEnvRef.current = handleVisibilityOrEnvChange
    document.addEventListener('visibilitychange', handleVisibilityOrEnvChange)
    reducedMotionQuery?.addEventListener?.('change', syncActiveSpin)

    const hitTest = (x, y) => {
      let best = null
      for (const n of g.nodes) {
        if (!n.visible || n.rx < 6 || n.ry < 6) continue
        const dx = x - n.sx
        const dy = y - n.sy
        const maxR = n.ry + 4
        if (dx * dx + dy * dy > maxR * maxR) continue
        const lx = dx * n.cosPhi + dy * n.sinPhi
        const ly = -dx * n.sinPhi + dy * n.cosPhi
        const erx = n.rx + 4
        const ery = n.ry + 4
        const norm = (lx * lx) / (erx * erx) + (ly * ly) / (ery * ery)
        if (norm <= 1 && (!best || norm < best.norm)) {
          best = { node: n, norm }
        }
      }
      return best ? best.node : null
    }

    let dragging = false
    let dragMoved = false
    let suppressNextClick = false
    let dragStartX = 0
    let dragStartY = 0
    let dragCamStartX = 0
    let dragCamStartY = 0

    const setHoverId = (nextId) => {
      if (nextId === g.hoveredId) return
      if (g.hoveredId !== null) {
        assignedSlots.get(g.hoveredId)?.el.classList.remove('is-hovered')
      }
      g.hoveredId = nextId
      if (nextId !== null) {
        assignedSlots.get(nextId)?.el.classList.add('is-hovered')
      }
      syncGlyphState()
    }

    const onPointerDown = (e) => {
      refreshStageRect()
      if (isMobileView() || e.pointerType === 'touch' || e.button !== 0) return
      dragging = true
      dragMoved = false
      dragStartX = e.clientX
      dragStartY = e.clientY
      dragCamStartX = g.targetCamX
      dragCamStartY = g.targetCamY
      try { orbStage.setPointerCapture(e.pointerId) } catch { /* Pointer may already be inactive. */ }
    }

    const onPointerUp = (e) => {
      if (!dragging) return
      dragging = false
      try { orbStage.releasePointerCapture(e.pointerId) } catch { /* Pointer may already be inactive. */ }
      if (dragMoved) {
        suppressNextClick = true
        dragMoved = false
        orbStage.style.cursor = 'grab'
        wake()
      }
    }

    const onClick = (e) => {
      if (suppressNextClick) {
        suppressNextClick = false
        return
      }
      const hit = hitTest(e.clientX - stageLeft, e.clientY - stageTop)
      if (hit) selectNode(hit.id, true)
    }

    const onPointerEnter = () => {
      refreshStageRect()
    }

    const onPointerMove = (e) => {
      if (dragging) {
        const dx = e.clientX - dragStartX
        const dy = e.clientY - dragStartY
        if (!dragMoved && Math.hypot(dx, dy) > 5) {
          dragMoved = true
          g.panned = true
          setHoverId(null)
          orbStage.style.cursor = 'grabbing'
        }
        if (dragMoved) {
          const scaledSpacing = Math.max(40, metrics.spacing * g.zoom)
          g.targetCamX = dragCamStartX - dx / scaledSpacing
          g.targetCamY = dragCamStartY - dy / scaledSpacing
          wake()
        }
        return
      }

      const hit = hitTest(e.clientX - stageLeft, e.clientY - stageTop)
      const nextHover = hit ? hit.id : null
      if (nextHover !== g.hoveredId) {
        setHoverId(nextHover)
        orbStage.style.cursor = hit ? 'pointer' : (isMobileView() ? 'default' : 'grab')
      }
    }

    const onPointerLeave = () => {
      if (dragging) return
      if (g.hoveredId !== null) {
        setHoverId(null)
        orbStage.style.cursor = isMobileView() ? 'default' : 'grab'
      }
    }

    const onContextMenu = (e) => {
      e.preventDefault()
      refreshStageRect()
      const hit = hitTest(e.clientX - stageLeft, e.clientY - stageTop)
      if (hit && hit.id !== g.activeId) {
        g.defaultNextId = hit.id
        const active = byId(g.activeId)
        if (active) syncStoreQueue(active)
      }
    }

    const onWheel = (e) => {
      e.preventDefault()
      const mag = Math.min(120, Math.abs(e.deltaY))
      const step = 1 + (mag / 120) * 0.075
      const factor = e.deltaY < 0 ? step : 1 / step
      const nextZoom = Math.max(0.75, Math.min(1.45, g.targetZoom * factor))
      if (Math.abs(nextZoom - g.targetZoom) < 1e-4 && Math.abs(nextZoom - g.zoom) < 0.004) {
        return
      }
      g.targetZoom = nextZoom
      wake()
    }

    orbStage.addEventListener('pointerdown', onPointerDown)
    orbStage.addEventListener('pointerup', onPointerUp)
    orbStage.addEventListener('pointercancel', onPointerUp)
    orbStage.addEventListener('click', onClick)
    orbStage.addEventListener('pointerenter', onPointerEnter)
    orbStage.addEventListener('pointermove', onPointerMove)
    orbStage.addEventListener('pointerleave', onPointerLeave)
    orbStage.addEventListener('contextmenu', onContextMenu)
    orbStage.addEventListener('wheel', onWheel, { passive: false })

    stage.__flowTreeSelectNext = () => {
      if (g.defaultNextId) selectNode(g.defaultNextId, true)
    }
    stage.__flowTreeRecenter = () => {
      g.panned = false
      lastPopulatedHexKey = ''
      g.targetZoom = 1
      const a = byId(g.activeId)
      if (a) { g.targetCamX = a.ux; g.targetCamY = a.uy }
      wake()
    }

    // Paint initial settled/pop-in layout immediately on mount
    projectNodes()
    syncPool(performance.now())

    return () => {
      disposed = true
      saveTreeSnapshot(g)
      setOrbBakerPaused(false)
      if (rafId) cancelAnimationFrame(rafId)
      if (settleWorkTimer) clearTimeout(settleWorkTimer)
      if (playDebounceTimer) clearTimeout(playDebounceTimer)
      for (const slot of allSlots) {
        slot.popAnim?.cancel()
        slot.spinAnim?.cancel()
      }
      glyphAnim?.cancel()
      glyphAnim = null
      activeGlyphEl.remove()
      orbStage.textContent = ''
      unsubscribePlayer()
      document.removeEventListener('visibilitychange', handleVisibilityOrEnvChange)
      reducedMotionQuery?.removeEventListener?.('change', syncActiveSpin)
      window.removeEventListener('resize', resize)
      resizeObserver?.disconnect()
      orbStage.removeEventListener('pointerdown', onPointerDown)
      orbStage.removeEventListener('pointerup', onPointerUp)
      orbStage.removeEventListener('pointercancel', onPointerUp)
      orbStage.removeEventListener('click', onClick)
      orbStage.removeEventListener('pointerenter', onPointerEnter)
      orbStage.removeEventListener('pointermove', onPointerMove)
      orbStage.removeEventListener('pointerleave', onPointerLeave)
      orbStage.removeEventListener('contextmenu', onContextMenu)
      orbStage.removeEventListener('wheel', onWheel)
    }
  }, [])

  return (
    <div className="flow-tree-overlay" ref={stageRef} role="dialog" aria-label="Дерево потока">
      <div className="flow-tree-bg-wrap" aria-hidden="true">
        <img className="flow-tree-bg-cover" ref={bgLayer0Ref} alt="" draggable="false" />
        <img className="flow-tree-bg-cover" ref={bgLayer1Ref} alt="" draggable="false" />
      </div>

      <div className="flow-tree-stage" ref={orbStageRef} />

      <div className="flow-controls">
        <button
          type="button"
          className="wave-settings-link"
          onClick={onClose}
          aria-label="Закрыть дерево"
        >
          <svg width="18" height="18" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M4 4l8 8M12 4l-8 8" />
          </svg>
          <span>Закрыть</span>
        </button>
      </div>
    </div>
  )
}

export default memo(FlowTreeOverlay)
