import { getTrackDbId } from '../utils/identifiers'
import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Flow, ListPlus, ShieldCheck, X, Download, Trash2 } from '@/components/icons'
import { useOfflineTracks, offlineTrackKey, downloadTrack, removeOfflineTrack, cancelDownload } from '../services/offlineTracks'
import { toast } from '../store/toastStore'
import LikeHeart from './LikeHeart'
import { usePlayerStore, trackLikeKey } from '../store/playerStore'
import { haptic, HAPTIC } from '../utils/haptics'
import { openAddToPlaylist } from '../store/addToPlaylistStore'
import { openCensorDialog } from '../store/censorDialogStore'
import { useAuthStore } from '../store/authStore'
import { usePresence } from '../hooks/usePresence'
import { useSheetDrag } from '../hooks/useSheetDrag'
import './TrackContextMenu.css'
import './TrackDropdown.css'

const LONG_PRESS_MS = 450
const LONG_PRESS_MOVE_TOLERANCE = 10

// Контекстное меню трека по long-press — как в нативных музыкальных
// приложениях. useTrackContextMenu() возвращает { getProps(track), menu,
// menuRef, close }; пропсы из getProps(track) кладутся на строку/карточку
// трека рядом с существующими, меню рендерится ОДИН раз на страницу —
// <TrackContextMenu menu={menu} ... /> в корне страницы.
//
// Действия переиспользуют логику playerStore: лайк здесь тот же, что у
// кнопки мини-плеера (включая материализацию внешних треков через
// pendingLikeKeys — сердечко зальётся мгновенно, сеть догонит).
export function useTrackContextMenu() {
  const [menu, setMenu] = useState(null) // { track, x, y }
  const pressTimer = useRef(null)
  const startPoint = useRef(null)
  const menuRef = useRef(null)
  const triggerRef = useRef(null)

  const close = useCallback(() => {
    setMenu(null)
    triggerRef.current?.focus({ preventScroll: true })
    triggerRef.current = null
  }, [])

  const open = useCallback((track, event, options = {}) => {
    event.stopPropagation()
    triggerRef.current = event.currentTarget
    const rect = event.currentTarget.getBoundingClientRect()
    setMenu({ track, x: rect.right, y: rect.bottom, ...options })
  }, [])

  const clearPress = useCallback(() => {
    if (pressTimer.current) {
      cancelAnimationFrame(pressTimer.current)
      pressTimer.current = null
    }
    startPoint.current = null
  }, [])

  useEffect(() => clearPress, [clearPress])

  // Тап/клик мимо меню и Esc — закрыть. Слушатели вешаются на document
  // только пока меню открыто (иначе каждый touchstart на странице шёл бы
  // через этот хук). stopPropagation на самом меню не нужен: contains()
  // проверяет и все дочерние узлы.
  useEffect(() => {
    if (!menu) return undefined
    const onDocTouch = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) close()
    }
    const onKey = (e) => {
      if (e.key === 'Escape') close()
    }
    document.addEventListener('touchstart', onDocTouch, { passive: true })
    document.addEventListener('mousedown', onDocTouch)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('touchstart', onDocTouch)
      document.removeEventListener('mousedown', onDocTouch)
      document.removeEventListener('keydown', onKey)
    }
  }, [menu, close])

  // Пропсы для элемента трека. Переданный track замыкается в таймере —
  // на каждую строку получается свой набор, ссылки не мемоизируем: тач-
  // обработчики на ре-рендере списка дешевле лишнего кэша пропсов.
  const getProps = useCallback(
    (track) => ({
      onContextMenu: (e) => {
        // Десктоп: правая кнопка — тот же маршрут, что и long-press.
        e.preventDefault()
        haptic(HAPTIC.light)
        setMenu({ track, x: e.clientX, y: e.clientY })
      },
      onTouchStart: (e) => {
        if (e.touches.length !== 1) return clearPress()
        const t = e.touches[0]
        startPoint.current = { x: t.clientX, y: t.clientY }
        // Отсчёт кадрами, а не setTimeout: таймер, поставленный на касании,
        // iOS WebKit ждёт перед тем, как отдать клик (ловит меню по
        // наведению), — обычный тап по строке приходил бы с задержкой.
        if (pressTimer.current) cancelAnimationFrame(pressTimer.current)
        const start = performance.now()
        const wait = () => {
          if (performance.now() - start < LONG_PRESS_MS) {
            pressTimer.current = requestAnimationFrame(wait)
            return
          }
          pressTimer.current = null
          const p = startPoint.current
          startPoint.current = null
          if (!p) return
          haptic(HAPTIC.light)
          setMenu({ track, x: p.x, y: p.y })
        }
        pressTimer.current = requestAnimationFrame(wait)
      },
      onTouchMove: (e) => {
        // Палец ушёл со строки — это скролл, а не long-press.
        const p = startPoint.current
        if (!p) return
        const t = e.touches[0]
        if (
          Math.abs(t.clientX - p.x) > LONG_PRESS_MOVE_TOLERANCE ||
          Math.abs(t.clientY - p.y) > LONG_PRESS_MOVE_TOLERANCE
        ) {
          clearPress()
        }
      },
      onTouchEnd: clearPress,
      onTouchCancel: clearPress,
    }),
    [clearPress],
  )

  return { menu, menuRef, close, getProps, open }
}

// Само меню: fixed через портал, координаты у пальца/курсора с клампом
// к краям вьюпорта. Ширина известна из CSS (304px), высота оценивается
// по числу пунктов — этого хватает, чтобы меню не вылезало за экран.
const MENU_W = 304
const MENU_ITEM_H = 40
const MENU_H = 16 + 3 * MENU_ITEM_H

// Уход — как track-ctx-*-out в CSS.
const MENU_EXIT_MS = 160

export function TrackContextMenu({ menu: openMenu, menuRef, onClose }) {
  const { tracks: downloads, jobs } = useOfflineTracks()
  const authenticated = useAuthStore((s) => s.isAuthenticated)
  const [menu, leaving] = usePresence(openMenu, MENU_EXIT_MS)
  const toggleLikeForTrack = usePlayerStore((s) => s.toggleLikeForTrack)
  const likedTrackIds = usePlayerStore((s) => s.likedTrackIds)
  const pendingLikeKeys = usePlayerStore((s) => s.pendingLikeKeys)
  const isAdmin = useAuthStore((s) => Boolean(s.user?.is_admin))
  const backdropRef = useRef(null)
  // На телефоне — нижняя шторка вместо меню у пальца: у пальца оно
  // перекрывалось им же и на нижних строках уходило под мини-плеер.
  const isSheet = window.matchMedia?.('(max-width: 768px)').matches ?? false
  // Шторку можно смахнуть вниз, как системную. Затемнение — как в CSS.
  useSheetDrag(menuRef, backdropRef, onClose, { backdropAlpha: 0.55, enabled: Boolean(menu) && isSheet })

  useEffect(() => {
    if (openMenu) menuRef.current?.querySelector('[role="menuitem"]')?.focus({ preventScroll: true })
  }, [openMenu, menuRef])

  if (!menu) return null
  const { track } = menu
  const downloadKey = offlineTrackKey(track)
  const downloaded = downloads.some((entry) => entry.key === downloadKey)
  const downloading = jobs[downloadKey]
  const saveOffline = () => {
    if (!usePlayerStore.getState().requireAccount()) return
    onClose()
    if (downloading) { cancelDownload(downloadKey); return }
    const action = downloaded ? removeOfflineTrack(downloadKey) : downloadTrack(track, useAuthStore.getState().token)
    action.then(() => toast.success(downloaded ? 'Скачанный трек удалён' : 'Трек доступен офлайн')).catch((error) => {
      if (error.name !== 'AbortError') toast.error(error.message || 'Не удалось скачать трек')
    })
  }
  // Привязка оригинала вместо зацензуренной версии — у треков каталога
  // YouTube Music (см. CensorOverrideDialog).
  const canLinkOriginal = isAdmin && track.source === 'ytmusic' && Boolean(track.external_id)

  const dbId =
    getTrackDbId(track)
  const isLiked =
    (dbId ? likedTrackIds.includes(dbId) : false) || pendingLikeKeys.includes(trackLikeKey(track))

  const vw = window.innerWidth
  const vh = window.innerHeight
  const left = Math.min(Math.max(menu.x - MENU_W / 2, 12), vw - MENU_W - 12)
  const menuH = MENU_H + (canLinkOriginal ? MENU_ITEM_H : 0) + (authenticated ? MENU_ITEM_H : 0)
  const top = Math.max(12, Math.min(menu.y - 16, vh - menuH - 12))
  // Меню раскрывается из точки касания/курсора, а не из своего центра.
  const origin = `${menu.x - left}px ${menu.y - top}px`

  // Закрываем только по тапу в саму подложку. События от пунктов меню
  // всплывают сюда же (меню — её потомок), и без этой проверки touchstart на
  // пункте закрывал меню раньше, чем до пункта доходил click.
  const closeOnBackdrop = (e) => {
    if (e.target === e.currentTarget) onClose()
  }

  const like = (event) => {
    onClose()
    haptic(HAPTIC.success)
    if (menu.onLike) {
      menu.onLike(event)
      return
    }
    toggleLikeForTrack(track).catch((error) => console.error('Context like failed:', error))
  }

  const addToPlaylist = () => {
    onClose()
    if (!usePlayerStore.getState().requireAccount()) return
    openAddToPlaylist(track, {
      excludePlaylistId: menu.excludePlaylistId,
      resolveId: menu.resolveId,
    })
  }

  const startTrackFlow = () => {
    onClose()
    usePlayerStore.getState().startTrackFlow(track, 'context_menu')
  }

  const linkOriginal = () => {
    onClose()
    openCensorDialog(track)
  }

  return createPortal(
    <div
      ref={backdropRef}
      className={`track-ctx-backdrop${isSheet ? ' sheet' : ''}${leaving ? ' is-leaving' : ''}`}
      onTouchStart={closeOnBackdrop}
      onMouseDown={closeOnBackdrop}
    >
      <div
        ref={menuRef}
        className={`track-ctx-menu${isSheet ? ' sheet' : ' track-dropdown'}`}
        style={isSheet ? undefined : { left, top, transformOrigin: origin }}
        role="menu"
        aria-label={`Действия с треком ${track.title}`}
      >
        <div className="track-ctx-header">
          <span className="track-ctx-title">{track.title}</span>
          <button type="button" className="track-ctx-close" onClick={onClose} aria-label="Закрыть">
            <X size={16} />
          </button>
        </div>
        <button type="button" className="track-ctx-item" role="menuitem" onClick={like}>
          <LikeHeart size={18} liked={!!isLiked} />
          <span>{isLiked ? 'Убрать из понравившихся' : 'В понравившиеся'}</span>
        </button>
        <button type="button" className="track-ctx-item opens-playlists" role="menuitem" onClick={addToPlaylist}>
          <ListPlus size={18} />
          <span>Добавить в плейлист</span>
        </button>
        <button type="button" className="track-ctx-item" role="menuitem" onClick={startTrackFlow}>
          <Flow size={18} />
          <span>Поток по треку</span>
        </button>
        {canLinkOriginal && (
          <button type="button" className="track-ctx-item" role="menuitem" onClick={linkOriginal}>
            <ShieldCheck size={18} />
            <span>Оригинал без цензуры…</span>
          </button>
        )}
        {authenticated && <button type="button" className="track-ctx-item" role="menuitem" onClick={saveOffline}>
          {downloaded ? <Trash2 size={18} /> : <Download size={18} />}
          <span>{downloaded ? 'Удалить скачанный трек' : downloading ? `Отменить скачивание${downloading.progress == null ? '' : ` (${downloading.progress}%)`}` : 'Скачать для офлайн'}</span>
        </button>}
      </div>
    </div>,
    document.body,
  )
}
