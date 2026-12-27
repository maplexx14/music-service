import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Calendar, Camera, Clock, Pencil, Pin } from 'lucide-react'
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Disc3,
  Eye,
  EyeOff,
  Heart,
  Mic2,
  MoreHorizontal,
  Music,
  Plus,
  Share,
  SlidersHorizontal,
  Sparkles,
  X,
} from '@/components/icons'
import Spinner from '../components/Spinner'
import PageLoadError from '../components/PageLoadError'
import PlaylistCover from '../components/PlaylistCover'
import TasteAvatar from '../components/TasteAvatar'
import api from '../services/api'
import { canGoBack } from '../services/navigation'
import { toast } from '../store/toastStore'
import { useAuthStore } from '../store/authStore'
import defaultCover from '../assets/default-cover.webp'
import { handleCoverError, resolveCoverUrl } from '../utils/media'
import { plural } from '../utils/format'
import {
  PROFILE_WIDGET_CATALOG,
  formatCompactListeningStat,
  formatListeningTime,
  formatMemberSince,
  getMemberDaysCount,
  normalizeProfileWidgets,
} from '../utils/profileWidgets'
import './Profile.css'

const WIDGET_ICONS = {
  listening_time: Clock,
  member_since: Calendar,
  liked_tracks_count: Heart,
  favorite_track: Music,
  favorite_artist: Mic2,
  favorite_genre: Disc3,
}

const LIKED_PREVIEW_LIMIT = 8

function buildBadgePills(profile, widgetsData) {
  const pills = []
  const seen = new Set()
  const add = (label, icon = null) => {
    const text = String(label || '').trim()
    if (!text) return
    const key = text.toLowerCase()
    if (seen.has(key)) return
    seen.add(key)
    pills.push({ text, icon })
  }

  if (widgetsData.favorite_genre?.label) {
    add(widgetsData.favorite_genre.label)
  }
  if (Array.isArray(profile.preferred_genres)) {
    for (const genre of profile.preferred_genres) {
      if (pills.length >= 2) break
      add(genre)
    }
  }
  if (pills.length < 2 && widgetsData.favorite_artist?.name) {
    add(widgetsData.favorite_artist.name)
  }
  if (pills.length < 2) {
    add('бета', 'sparkles')
  }
  return pills.slice(0, 3)
}

function Profile() {
  const { username } = useParams()
  const navigate = useNavigate()
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)
  const [loadError, setLoadError] = useState(false)
  const [retry, setRetry] = useState(0)
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [avatarBusy, setAvatarBusy] = useState(false)
  const [bannerBusy, setBannerBusy] = useState(false)
  const [fullNameDraft, setFullNameDraft] = useState('')
  const [tagDraft, setTagDraft] = useState('')
  const [bioDraft, setBioDraft] = useState('')
  const [showPlaylistsDraft, setShowPlaylistsDraft] = useState(true)
  const [managingPlaylists, setManagingPlaylists] = useState(false)
  const [playlistBusyIds, setPlaylistBusyIds] = useState(() => new Set())
  const [widgetPickerOpen, setWidgetPickerOpen] = useState(false)
  const [widgetsExpanded, setWidgetsExpanded] = useState(false)
  const [widgetsSaving, setWidgetsSaving] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [showAllLiked, setShowAllLiked] = useState(false)
  const [carouselState, setCarouselState] = useState({ canPrev: false, canNext: false })

  const avatarInputRef = useRef(null)
  const bannerInputRef = useRef(null)
  const menuWrapRef = useRef(null)
  const carouselRef = useRef(null)

  const saveProfile = useAuthStore((state) => state.saveProfile)
  const uploadProfileImage = useAuthStore((state) => state.uploadProfileImage)

  useEffect(() => {
    setManagingPlaylists(false)
    setMenuOpen(false)
    setWidgetPickerOpen(false)
    setWidgetsExpanded(false)
    setShowAllLiked(false)
  }, [username])

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setNotFound(false)
    setLoadError(false)
    api
      .get(`/users/profiles/${encodeURIComponent(username)}`, { skipErrorToast: true })
      .then(({ data }) => {
        if (!cancelled) setProfile(data)
      })
      .catch((error) => {
        if (cancelled) return
        if (error.response?.status === 404) setNotFound(true)
        else setLoadError(true)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [username, retry])

  useEffect(() => {
    if (!menuOpen) return undefined
    const handlePointerDown = (event) => {
      if (menuWrapRef.current && !menuWrapRef.current.contains(event.target)) {
        setMenuOpen(false)
      }
    }
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setMenuOpen(false)
      }
    }
    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [menuOpen])

  const playlistCountForCarousel = profile
    ? ((profile.is_owner && (managingPlaylists || editing)
      ? (profile.owner_playlists || profile.playlists || [])
      : (profile.playlists || [])).length)
    : 0

  useEffect(() => {
    const el = carouselRef.current
    if (!el) return undefined
    const update = () => {
      const maxScroll = el.scrollWidth - el.clientWidth
      setCarouselState({
        canPrev: el.scrollLeft > 4,
        canNext: maxScroll - el.scrollLeft > 4,
      })
    }
    update()
    el.addEventListener('scroll', update, { passive: true })
    const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(update) : null
    ro?.observe(el)
    return () => {
      el.removeEventListener('scroll', update)
      ro?.disconnect()
    }
  }, [playlistCountForCarousel, loading])

  const bannerUrl = resolveCoverUrl(profile?.banner_url, true)
  const avatarUrl = resolveCoverUrl(profile?.avatar_url, true)

  if (loading) return <Spinner page />
  if (loadError) {
    return <PageLoadError title="Не удалось загрузить страницу" onRetry={() => setRetry((value) => value + 1)} />
  }
  if (notFound || !profile) {
    return (
      <div className="page-container profile-page">
        <div className="empty-playlist"><p>Пользователь не найден</p></div>
      </div>
    )
  }

  const displayName = profile.full_name || profile.username
  const showPlaylistsSection = profile.profile_show_playlists !== false || Boolean(profile.is_owner && editing)
  const playlistEditMode = Boolean(profile.is_owner && (managingPlaylists || editing))
  const displayedPlaylists = playlistEditMode
    ? (profile.owner_playlists || profile.playlists || [])
    : (profile.playlists || [])
  const activeWidgets = normalizeProfileWidgets(profile.profile_widgets)
  const widgetsData = profile.widgets_data || {}
  const showWidgetControls = Boolean(profile.is_owner && (widgetPickerOpen || editing))
  const showLikesStat = profile.profile_show_likes !== false || profile.is_owner
  const likedTracksList = (profile.profile_show_likes !== false && Array.isArray(profile.liked_tracks))
    ? profile.liked_tracks
    : []
  const visibleLikedTracks = showAllLiked ? likedTracksList : likedTracksList.slice(0, LIKED_PREVIEW_LIMIT)

  const listeningFormatted = formatListeningTime(widgetsData.listening_time_seconds)
  const compactListening = formatCompactListeningStat(widgetsData.listening_time_seconds)
  const memberDays = getMemberDaysCount(widgetsData.member_since || profile.created_at)
  const playlistsStatCount = profile.stats?.public_playlists ?? (profile.playlists?.length || 0)
  const likesStatCount = widgetsData.liked_tracks_count ?? profile.stats?.liked_tracks ?? 0
  const badgePills = buildBadgePills(profile, widgetsData)
  const favoriteTrack = widgetsData.favorite_track
  const favoriteArtist = widgetsData.favorite_artist
  const favoriteTrackFullCover = favoriteTrack ? (resolveCoverUrl(favoriteTrack.cover_url) || defaultCover) : null
  const favoriteArtistCover = favoriteArtist?.name ? resolveCoverUrl(favoriteArtist.cover_url) : null
  const showFavoriteArtist = !favoriteTrack && Boolean(favoriteArtist?.name)
  const featuredBg = showFavoriteArtist ? favoriteArtistCover : favoriteTrackFullCover

  const handleBack = () => {
    if (canGoBack()) navigate(-1)
    else navigate('/')
  }

  const scrollCarousel = (direction) => {
    const el = carouselRef.current
    if (!el) return
    const step = Math.max(220, el.clientWidth * 0.72)
    el.scrollBy({
      left: direction * step,
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
    })
  }

  const persistWidgets = async (nextWidgets) => {
    if (!profile.is_owner || widgetsSaving) return
    const previous = activeWidgets
    setWidgetsSaving(true)
    setProfile((current) => (current ? { ...current, profile_widgets: nextWidgets } : current))
    const result = await saveProfile({ profile_widgets: nextWidgets })
    setWidgetsSaving(false)
    if (!result.success) {
      setProfile((current) => (current ? { ...current, profile_widgets: previous } : current))
      toast.error(result.error)
    }
  }

  const toggleWidget = (widgetId) => {
    const exists = activeWidgets.includes(widgetId)
    const nextWidgets = exists
      ? activeWidgets.filter((id) => id !== widgetId)
      : [...activeWidgets, widgetId]
    persistWidgets(nextWidgets)
  }

  const removeWidget = (widgetId) => {
    persistWidgets(activeWidgets.filter((id) => id !== widgetId))
  }

  const moveWidget = (widgetId, delta) => {
    const index = activeWidgets.indexOf(widgetId)
    const target = index + delta
    if (index < 0 || target < 0 || target >= activeWidgets.length) return
    const nextWidgets = [...activeWidgets]
    const [item] = nextWidgets.splice(index, 1)
    nextWidgets.splice(target, 0, item)
    persistWidgets(nextWidgets)
  }

  const togglePlaylistVisibility = async (playlist) => {
    if (!profile.is_owner || playlistBusyIds.has(playlist.id)) return
    const nextPublic = !playlist.is_public
    const previousOwner = profile.owner_playlists || []
    const previousPublic = profile.playlists || []
    const previousCount = profile.stats?.public_playlists || 0

    setPlaylistBusyIds((prev) => {
      const next = new Set(prev)
      next.add(playlist.id)
      return next
    })
    setProfile((current) => {
      if (!current) return current
      const updatedOwner = (current.owner_playlists || []).map((item) => (
        item.id === playlist.id ? { ...item, is_public: nextPublic } : item
      ))
      const updatedPublic = current.profile_show_playlists !== false
        ? updatedOwner.filter((item) => item.is_public)
        : []
      return {
        ...current,
        owner_playlists: updatedOwner,
        playlists: updatedPublic,
        stats: {
          ...current.stats,
          public_playlists: updatedPublic.length,
        },
      }
    })

    try {
      await api.put(`/playlists/${playlist.id}`, { is_public: nextPublic }, { skipErrorToast: true })
    } catch {
      setProfile((current) => (current ? {
        ...current,
        owner_playlists: previousOwner,
        playlists: previousPublic,
        stats: {
          ...current.stats,
          public_playlists: previousCount,
        },
      } : current))
      toast.error('Не удалось изменить видимость плейлиста')
    } finally {
      setPlaylistBusyIds((prev) => {
        const next = new Set(prev)
        next.delete(playlist.id)
        return next
      })
    }
  }

  const renderWidgetBody = (widgetId, controlsNode) => {
    if (widgetId === 'listening_time') {
      const { value, detail } = listeningFormatted
      return (
        <>
          <span className="profile-widget-watermark" aria-hidden="true">
            <Clock size={86} strokeWidth={1.35} />
          </span>
          <div className="profile-widget-head">
            <span className="profile-widget-kicker">Время</span>
            {controlsNode}
          </div>
          <strong className="profile-widget-value">{value}</strong>
          <div className="profile-widget-note"><span>{detail}</span></div>
        </>
      )
    }
    if (widgetId === 'member_since') {
      const { value, detail } = formatMemberSince(widgetsData.member_since || profile.created_at)
      return (
        <>
          <span className="profile-widget-watermark" aria-hidden="true">
            <Calendar size={84} strokeWidth={1.35} />
          </span>
          <div className="profile-widget-head">
            <span className="profile-widget-kicker">В сервисе с</span>
            {controlsNode}
          </div>
          <strong className="profile-widget-value profile-widget-value--date">{value}</strong>
          {detail && <div className="profile-widget-note"><span>{detail}</span></div>}
        </>
      )
    }
    if (widgetId === 'liked_tracks_count') {
      const count = widgetsData.liked_tracks_count || 0
      return (
        <>
          <span className="profile-widget-watermark" aria-hidden="true">
            <Heart size={86} strokeWidth={1.35} />
          </span>
          <div className="profile-widget-head">
            <span className="profile-widget-kicker">Любимые</span>
            {controlsNode}
          </div>
          <strong className="profile-widget-value">{count}</strong>
          <span className="profile-widget-sub">
            {plural(count, 'трек', 'трека', 'треков')}
          </span>
        </>
      )
    }
    if (widgetId === 'favorite_track') {
      const fav = widgetsData.favorite_track
      const cover = fav ? (resolveCoverUrl(fav.cover_url) || defaultCover) : null
      return (
        <>
          {cover ? (
            <div className="profile-widget-bg" aria-hidden="true">
              <img src={cover} alt="" loading="lazy" onError={handleCoverError} />
            </div>
          ) : (
            <span className="profile-widget-watermark" aria-hidden="true">
              <Music size={86} strokeWidth={1.35} />
            </span>
          )}
          <div className="profile-widget-head">
            <span className="profile-widget-kicker">Любимый трек</span>
            {controlsNode}
          </div>
          {fav ? (
            <>
              <div className="profile-widget-featured-copy">
                <Link to={`/track/${fav.id}`} className="profile-widget-link">{fav.title}</Link>
                <span className="profile-widget-artist">{fav.artist}</span>
              </div>
              <div className="profile-widget-footer-media">
                <img
                  src={cover}
                  alt=""
                  className="profile-widget-cover"
                  loading="lazy"
                  onError={handleCoverError}
                />
                {fav.play_count > 0 && (
                  <span className="profile-widget-footer-meta">
                    {fav.play_count} {plural(fav.play_count, 'раз', 'раза', 'раз')}
                  </span>
                )}
              </div>
            </>
          ) : (
            <>
              <strong className="profile-widget-value">—</strong>
              <span className="profile-widget-sub">Пока нет данных</span>
            </>
          )}
        </>
      )
    }
    if (widgetId === 'favorite_artist') {
      const fav = widgetsData.favorite_artist
      const cover = fav?.name ? resolveCoverUrl(fav.cover_url) : null
      return (
        <>
          {cover ? (
            <div className="profile-widget-bg" aria-hidden="true">
              <img src={cover} alt="" loading="lazy" onError={handleCoverError} />
            </div>
          ) : (
            <span className="profile-widget-watermark" aria-hidden="true">
              <Mic2 size={86} strokeWidth={1.35} />
            </span>
          )}
          <div className="profile-widget-head">
            <span className="profile-widget-kicker">Любимый артист</span>
            {controlsNode}
          </div>
          {fav?.name ? (
            <>
              <Link to={`/artists/${encodeURIComponent(fav.name)}`} className="profile-widget-link">
                {fav.name}
              </Link>
              <div className="profile-widget-footer-media">
                {cover ? (
                  <img
                    src={cover}
                    alt=""
                    className="profile-widget-cover is-round"
                    loading="lazy"
                    onError={handleCoverError}
                  />
                ) : (
                  <span className="profile-widget-cover-fallback" aria-hidden="true">
                    <Mic2 size={15} />
                  </span>
                )}
                {fav.play_count > 0 && (
                  <span className="profile-widget-footer-meta">
                    {fav.play_count} {plural(fav.play_count, 'прослушивание', 'прослушивания', 'прослушиваний')}
                  </span>
                )}
              </div>
            </>
          ) : (
            <>
              <strong className="profile-widget-value">—</strong>
              <span className="profile-widget-sub">Пока нет данных</span>
            </>
          )}
        </>
      )
    }
    if (widgetId === 'favorite_genre') {
      const genre = widgetsData.favorite_genre
      return (
        <>
          <span className="profile-widget-watermark" aria-hidden="true">
            <Disc3 size={92} strokeWidth={1.3} />
          </span>
          <div className="profile-widget-head">
            <span className="profile-widget-kicker">Любимый жанр</span>
            {controlsNode}
          </div>
          <strong className="profile-widget-value profile-widget-value--text">{genre?.label || '—'}</strong>
          <span className="profile-widget-sub">{genre ? 'Главный жанр' : 'Пока нет данных'}</span>
        </>
      )
    }
    return null
  }

  const copyLink = async () => {
    setMenuOpen(false)
    try {
      await navigator.clipboard.writeText(window.location.href)
      toast.success('Ссылка скопирована')
    } catch {
      toast.error('Не удалось скопировать ссылку')
    }
  }

  const startEditing = () => {
    if (!profile.is_owner) return
    setMenuOpen(false)
    setFullNameDraft(profile.full_name || '')
    setTagDraft(profile.username || '')
    setBioDraft(profile.bio || '')
    setShowPlaylistsDraft(profile.profile_show_playlists !== false)
    setEditing(true)
  }

  const stopEditing = () => {
    if (saving) return
    setEditing(false)
  }

  const openAvatarPicker = () => {
    if (!editing || avatarBusy) return
    avatarInputRef.current?.click()
  }

  const openBannerPicker = () => {
    if (!profile.is_owner || bannerBusy) return
    setMenuOpen(false)
    bannerInputRef.current?.click()
  }

  const openWidgetManager = () => {
    setMenuOpen(false)
    setWidgetsExpanded(true)
    setWidgetPickerOpen((open) => !open)
  }

  const handleImageUpload = async (kind, file) => {
    const setBusy = kind === 'avatar' ? setAvatarBusy : setBannerBusy
    setBusy(true)
    const result = await uploadProfileImage(kind, file)
    setBusy(false)
    if (!result.success) {
      toast.error(result.error)
      return
    }
    setProfile((current) => (current ? {
      ...current,
      avatar_url: kind === 'avatar' ? result.user.avatar_url : current.avatar_url,
      banner_url: kind === 'banner' ? result.user.banner_url : current.banner_url,
    } : current))
    toast.success(kind === 'avatar' ? 'Аватар обновлён' : 'Баннер обновлён')
  }

  const handleAvatarChange = async (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    await handleImageUpload('avatar', file)
  }

  const handleBannerChange = async (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    await handleImageUpload('banner', file)
  }

  const handleSave = async () => {
    const nextUsername = tagDraft.trim().replace(/^@+/, '')
    if (!/^[A-Za-z0-9_]{3,32}$/.test(nextUsername)) {
      toast.error('Тег: 3–32 символа, только латиница, цифры и _')
      return
    }
    setSaving(true)
    const result = await saveProfile({
      username: nextUsername,
      full_name: fullNameDraft.trim(),
      bio: bioDraft.trim(),
      profile_show_playlists: showPlaylistsDraft,
    })
    setSaving(false)
    if (!result.success) {
      toast.error(result.error)
      return
    }
    setEditing(false)
    toast.success('Страница сохранена')
    if (result.user.username !== profile.username) {
      navigate(`/u/${encodeURIComponent(result.user.username)}`, { replace: true })
      return
    }
    setProfile((current) => (current ? {
      ...current,
      username: result.user.username,
      full_name: result.user.full_name,
      bio: result.user.bio,
      profile_show_playlists: result.user.profile_show_playlists,
    } : current))
    if (result.user.profile_show_playlists !== profile.profile_show_playlists) {
      setRetry((value) => value + 1)
    }
  }

  const canRenderWidgetsTray = activeWidgets.length > 0 || (profile.is_owner && (widgetPickerOpen || editing))

  return (
    <div className={`page-container profile-page${bannerUrl ? ' has-cover' : ''}`}>
      <section className="profile-hero">
        <div
          className="profile-hero-backdrop"
          style={bannerUrl ? { backgroundImage: `url(${bannerUrl})` } : undefined}
          aria-hidden="true"
        >
          <div className="profile-hero-shade" />
        </div>

        <div className="profile-hero-inner">
          <header className="profile-topbar">
            <div className="profile-topbar-left">
              <button
                type="button"
                className="profile-glass-circle profile-topbar-back"
                onClick={handleBack}
                aria-label="Назад"
              >
                <ChevronLeft size={20} aria-hidden="true" />
              </button>
            </div>

            <div className="profile-topbar-title">
              {editing ? 'Редактирование' : profile.username}
            </div>

            <div className="profile-topbar-right" ref={menuWrapRef}>
              {profile.is_owner && editing ? (
                <button
                  type="button"
                  className="profile-cover-action"
                  onClick={openBannerPicker}
                  disabled={bannerBusy}
                >
                  <Camera size={15} aria-hidden="true" />
                  <span>{bannerBusy ? 'Загрузка...' : 'Обложка'}</span>
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    className="profile-glass-circle"
                    onClick={() => setMenuOpen((open) => !open)}
                    aria-label="Действия профиля"
                    aria-haspopup="menu"
                    aria-expanded={menuOpen}
                  >
                    <MoreHorizontal size={20} aria-hidden="true" />
                  </button>
                  {menuOpen && (
                    <div className="profile-menu" role="menu">
                      {profile.is_owner && (
                        <>
                          <button type="button" role="menuitem" onClick={startEditing}>
                            <Pencil size={15} aria-hidden="true" />
                            <span>Редактировать профиль</span>
                          </button>
                          <button type="button" role="menuitem" onClick={openBannerPicker}>
                            <Camera size={15} aria-hidden="true" />
                            <span>Сменить обложку</span>
                          </button>
                          <button type="button" role="menuitem" onClick={openWidgetManager}>
                            <SlidersHorizontal size={15} aria-hidden="true" />
                            <span>{widgetPickerOpen ? 'Скрыть выбор виджетов' : 'Настроить виджеты'}</span>
                          </button>
                          {profile.owner_playlists?.length > 0 && (
                            <button
                              type="button"
                              role="menuitem"
                              onClick={() => {
                                setMenuOpen(false)
                                setManagingPlaylists((open) => !open)
                              }}
                            >
                              {managingPlaylists ? <Check size={15} aria-hidden="true" /> : <Eye size={15} aria-hidden="true" />}
                              <span>{managingPlaylists ? 'Готово с видимостью' : 'Видимость плейлистов'}</span>
                            </button>
                          )}
                          <div className="profile-menu-divider" role="separator" />
                        </>
                      )}
                      <button type="button" role="menuitem" onClick={copyLink}>
                        <Share size={15} aria-hidden="true" />
                        <span>Поделиться ссылкой</span>
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          </header>

          {profile.is_owner && (
            <input
              ref={bannerInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              hidden
              onChange={handleBannerChange}
            />
          )}

          <div className="profile-identity">
            <div className="profile-avatar-stage">
              <div
                className={`profile-avatar-frame${profile.is_owner && editing ? ' is-editable' : ''}`}
                role={profile.is_owner && editing ? 'button' : undefined}
                tabIndex={profile.is_owner && editing ? 0 : undefined}
                aria-label={profile.is_owner && editing ? 'Сменить аватар' : undefined}
                onClick={profile.is_owner && editing ? openAvatarPicker : undefined}
                onKeyDown={profile.is_owner && editing ? (event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault()
                    openAvatarPicker()
                  }
                } : undefined}
              >
                {avatarUrl ? (
                  <img src={avatarUrl} alt="" className="profile-avatar-img" onError={handleCoverError} />
                ) : (
                  <TasteAvatar user={profile} />
                )}
                {profile.is_owner && editing && (
                  <span className="profile-avatar-edit" aria-hidden="true">
                    <Camera size={20} />
                    {avatarBusy ? 'Загрузка...' : 'Сменить'}
                  </span>
                )}
              </div>
            </div>

            {profile.is_owner && (
              <input
                ref={avatarInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                hidden
                onChange={handleAvatarChange}
              />
            )}

            <div className="profile-name-block">
              {profile.is_owner && editing ? (
                <div className="profile-edit-names">
                  <input
                    className="profile-name-input"
                    value={fullNameDraft}
                    onChange={(event) => setFullNameDraft(event.target.value)}
                    maxLength={80}
                    placeholder={profile.username}
                    aria-label="Отображаемое имя"
                  />
                  <label className="profile-handle-input">
                    <span aria-hidden="true">@</span>
                    <input
                      value={tagDraft}
                      onChange={(event) => setTagDraft(event.target.value)}
                      maxLength={32}
                      autoCapitalize="none"
                      autoCorrect="off"
                      spellCheck={false}
                      placeholder="username"
                      aria-label="Тег профиля"
                    />
                  </label>
                </div>
              ) : (
                <h1>{displayName}</h1>
              )}
            </div>

            {!editing && badgePills.length > 0 && (
              <div className="profile-badges" aria-label="Метки профиля">
                {badgePills.map((pill) => (
                  <span key={pill.text} className="profile-badge-pill">
                    {pill.icon === 'sparkles' && <Sparkles size={12} aria-hidden="true" />}
                    {pill.text}
                  </span>
                ))}
              </div>
            )}

            {profile.is_owner && editing ? (
              <div className="profile-bio-editor">
                <textarea
                  className="profile-bio-input"
                  value={bioDraft}
                  onChange={(event) => setBioDraft(event.target.value)}
                  maxLength={280}
                  rows={3}
                  placeholder="Добавьте пару слов о себе"
                  aria-label="Описание профиля"
                />
                <span>{bioDraft.length}/280</span>
              </div>
            ) : profile.bio ? (
              <p className="profile-bio">{profile.bio}</p>
            ) : null}

            {profile.is_owner && editing && (
              <div className="profile-edit-bar">
                <button
                  type="button"
                  className="profile-privacy-toggle"
                  onClick={() => setShowPlaylistsDraft((value) => !value)}
                  aria-pressed={showPlaylistsDraft}
                >
                  {showPlaylistsDraft ? <Eye size={14} aria-hidden="true" /> : <EyeOff size={14} aria-hidden="true" />}
                  {showPlaylistsDraft ? 'Плейлисты видны всем' : 'Плейлисты скрыты'}
                </button>
                <div className="profile-edit-actions">
                  <button type="button" className="btn btn--primary" onClick={handleSave} disabled={saving}>
                    {saving ? 'Сохранение...' : 'Сохранить'}
                  </button>
                  <button type="button" className="btn btn--secondary" onClick={stopEditing} disabled={saving}>
                    Отмена
                  </button>
                </div>
              </div>
            )}

            <dl className="profile-stats">
              <div className="profile-stat">
                <dt>Плейлистов</dt>
                <dd>{playlistsStatCount}</dd>
              </div>
              {showLikesStat ? (
                <div className="profile-stat">
                  <dt>Любимых</dt>
                  <dd>{likesStatCount}</dd>
                </div>
              ) : (
                <div className="profile-stat">
                  <dt>Дней с нами</dt>
                  <dd>{memberDays}</dd>
                </div>
              )}
              <div className="profile-stat">
                <dt>{compactListening.label}</dt>
                <dd>{compactListening.value}</dd>
              </div>
            </dl>
          </div>
        </div>
      </section>

      <div className="profile-layout">
        <aside className="profile-rail">
          <div className={`profile-featured-card${featuredBg ? ' has-bg' : ''}`}>
            {featuredBg && (
              <div className="profile-featured-bg" aria-hidden="true">
                <img src={featuredBg} alt="" loading="lazy" onError={handleCoverError} />
              </div>
            )}

            <div className="profile-featured-head">
              <span className="profile-featured-kicker">
                {showFavoriteArtist ? 'Любимый артист' : 'Любимый трек'}
              </span>
            </div>

            {showFavoriteArtist ? (
              <div className="profile-featured-stack">
                <div className="profile-widget-featured-copy">
                  <Link to={`/artists/${encodeURIComponent(favoriteArtist.name)}`} className="profile-widget-link">
                    {favoriteArtist.name}
                  </Link>
                </div>
                <div className="profile-widget-footer-media">
                  {favoriteArtistCover ? (
                    <img
                      src={favoriteArtistCover}
                      alt=""
                      className="profile-widget-cover is-round"
                      loading="lazy"
                      onError={handleCoverError}
                    />
                  ) : (
                    <span className="profile-widget-cover-fallback" aria-hidden="true">
                      <Mic2 size={15} />
                    </span>
                  )}
                  {favoriteArtist.play_count > 0 && (
                    <span className="profile-widget-footer-meta">
                      {favoriteArtist.play_count} {plural(favoriteArtist.play_count, 'прослушивание', 'прослушивания', 'прослушиваний')}
                    </span>
                  )}
                </div>
              </div>
            ) : favoriteTrack ? (
              <div className="profile-featured-stack">
                <div className="profile-widget-featured-copy">
                  <Link to={`/track/${favoriteTrack.id}`} className="profile-widget-link">
                    {favoriteTrack.title}
                  </Link>
                  <span className="profile-widget-artist">{favoriteTrack.artist}</span>
                </div>
                <div className="profile-widget-footer-media">
                  <img
                    src={favoriteTrackFullCover}
                    alt=""
                    className="profile-widget-cover"
                    loading="lazy"
                    onError={handleCoverError}
                  />
                  {favoriteTrack.play_count > 0 && (
                    <span className="profile-widget-footer-meta">
                      {favoriteTrack.play_count} {plural(favoriteTrack.play_count, 'раз', 'раза', 'раз')}
                    </span>
                  )}
                </div>
              </div>
            ) : (
              <div className="profile-featured-empty">Пока нет данных</div>
            )}
          </div>

          {canRenderWidgetsTray && (
            <div className={`profile-widgets-panel${widgetsExpanded || widgetPickerOpen || editing ? ' is-open' : ''}`}>
              <div className="profile-widgets-panel-inner">
                {activeWidgets.length > 0 && (
                  <div className="profile-widgets-grid">
                    {activeWidgets.map((widgetId, index) => {
                      const meta = PROFILE_WIDGET_CATALOG.find((item) => item.id === widgetId)
                      if (!meta) return null
                      const hasArtworkBg = (
                        (widgetId === 'favorite_track' && Boolean(widgetsData.favorite_track)) ||
                        (widgetId === 'favorite_artist' && Boolean(widgetsData.favorite_artist?.name && resolveCoverUrl(widgetsData.favorite_artist.cover_url)))
                      )
                      const controlsNode = showWidgetControls ? (
                        <div className="profile-widget-controls">
                          <button
                            type="button"
                            onClick={() => moveWidget(widgetId, -1)}
                            disabled={widgetsSaving || index === 0}
                            aria-label={`Сдвинуть «${meta.label}» левее`}
                          >
                            <ChevronLeft size={13} aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveWidget(widgetId, 1)}
                            disabled={widgetsSaving || index === activeWidgets.length - 1}
                            aria-label={`Сдвинуть «${meta.label}» правее`}
                          >
                            <ChevronRight size={13} aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeWidget(widgetId)}
                            disabled={widgetsSaving}
                            aria-label={`Убрать виджет «${meta.label}»`}
                          >
                            <X size={13} aria-hidden="true" />
                          </button>
                        </div>
                      ) : null
                      return (
                        <div
                          key={widgetId}
                          className={`profile-widget-cell profile-widget-cell--${widgetId}${hasArtworkBg ? ' has-artwork-bg' : ''}${showWidgetControls ? ' is-editing' : ''}`}
                        >
                          {renderWidgetBody(widgetId, controlsNode)}
                        </div>
                      )
                    })}
                  </div>
                )}

                {profile.is_owner && widgetPickerOpen && (
                  <div className="profile-widget-picker">
                    <div className="profile-widget-picker-head">
                      <span>Виджеты профиля</span>
                      <button type="button" onClick={() => setWidgetPickerOpen(false)}>
                        Готово
                      </button>
                    </div>
                    <div className="profile-widget-picker-grid">
                      {PROFILE_WIDGET_CATALOG.map((item) => {
                        const Icon = WIDGET_ICONS[item.id]
                        const active = activeWidgets.includes(item.id)
                        return (
                          <button
                            key={item.id}
                            type="button"
                            className={`profile-widget-option${active ? ' is-active' : ''}`}
                            onClick={() => toggleWidget(item.id)}
                            disabled={widgetsSaving}
                            aria-pressed={active}
                          >
                            <span className="profile-widget-option-icon" aria-hidden="true">
                              <Icon size={16} />
                            </span>
                            <span className="profile-widget-option-copy">
                              <strong>{item.label}</strong>
                              <span>{item.description}</span>
                            </span>
                            <span className="profile-widget-option-state" aria-hidden="true">
                              {active ? <Check size={15} /> : <Plus size={15} />}
                            </span>
                          </button>
                        )
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {profile.is_owner && !editing && (
            <div className="profile-rail-quick-actions">
              <button
                type="button"
                className="profile-quick-btn"
                onClick={startEditing}
              >
                <Pencil size={14} aria-hidden="true" />
                <span>Редактировать</span>
              </button>
              <button
                type="button"
                className={`profile-quick-btn${widgetPickerOpen ? ' is-active' : ''}`}
                onClick={openWidgetManager}
                aria-expanded={widgetPickerOpen}
              >
                <SlidersHorizontal size={14} aria-hidden="true" />
                <span>{widgetPickerOpen ? 'Готово' : 'Виджеты'}</span>
              </button>
              <button
                type="button"
                className="profile-quick-btn"
                onClick={copyLink}
              >
                <Share size={14} aria-hidden="true" />
                <span>Поделиться</span>
              </button>
            </div>
          )}
        </aside>

        <div className="profile-main">
          {showPlaylistsSection && (
            <section className="profile-section profile-moments-section">
              <div className="profile-section-head">
                <div className="profile-section-title">
                  <Pin size={15} className="profile-section-pin" aria-hidden="true" />
                  <h2>Плейлисты</h2>
                  <span className="profile-section-count">{displayedPlaylists.length}</span>
                </div>
                {profile.is_owner && !editing && profile.owner_playlists?.length > 0 && (
                  <button
                    type="button"
                    className={`profile-playlists-manage-btn${managingPlaylists ? ' is-active' : ''}`}
                    onClick={() => setManagingPlaylists((open) => !open)}
                    aria-expanded={managingPlaylists}
                  >
                    {managingPlaylists ? 'Готово' : (
                      <>
                        <Eye size={14} aria-hidden="true" />
                        Видимость
                      </>
                    )}
                  </button>
                )}
              </div>

              {displayedPlaylists.length > 0 ? (
                <div className="profile-moments-wrap">
                  <button
                    type="button"
                    className="profile-carousel-arrow is-prev"
                    onClick={() => scrollCarousel(-1)}
                    disabled={!carouselState.canPrev}
                    aria-label="Предыдущие плейлисты"
                  >
                    <ChevronLeft size={18} aria-hidden="true" />
                  </button>

                  <div className="profile-moments-strip" ref={carouselRef}>
                    {displayedPlaylists.map((playlist) => {
                      const hidden = !playlist.is_public
                      const busy = playlistBusyIds.has(playlist.id)
                      return (
                        <div key={playlist.id} className="profile-moment-item">
                          <Link
                            to={playlist.page_url || `/playlists/${playlist.id}`}
                            className={`profile-moment-card${playlistEditMode && hidden ? ' is-hidden' : ''}`}
                          >
                            <PlaylistCover playlist={playlist} className="profile-moment-cover" />
                            <div className="profile-moment-scrim" aria-hidden="true" />
                            <div className="profile-moment-meta">
                              <strong>{playlist.name}</strong>
                              <span>
                                {playlistEditMode && hidden ? 'Скрыт · ' : ''}
                                {playlist.track_count || 0} {plural(playlist.track_count || 0, 'трек', 'трека', 'треков')}
                              </span>
                            </div>
                          </Link>
                          {playlistEditMode && (
                            <button
                              type="button"
                              className={`profile-moment-visibility${hidden ? ' is-hidden' : ''}`}
                              onClick={() => togglePlaylistVisibility(playlist)}
                              disabled={busy}
                              aria-label={hidden ? `Показать «${playlist.name}» в профиле` : `Скрыть «${playlist.name}» из профиля`}
                              aria-pressed={!hidden}
                            >
                              {hidden ? <EyeOff size={14} aria-hidden="true" /> : <Eye size={14} aria-hidden="true" />}
                            </button>
                          )}
                        </div>
                      )
                    })}
                  </div>

                  <button
                    type="button"
                    className="profile-carousel-arrow is-next"
                    onClick={() => scrollCarousel(1)}
                    disabled={!carouselState.canNext}
                    aria-label="Следующие плейлисты"
                  >
                    <ChevronRight size={18} aria-hidden="true" />
                  </button>
                </div>
              ) : (
                <p className="profile-empty">Пока нет публичных плейлистов</p>
              )}
            </section>
          )}

          {likedTracksList.length > 0 && (
            <section className="profile-section profile-liked-section">
              <div className="profile-section-head">
                <div className="profile-section-title">
                  <Heart size={15} className="profile-section-pin" aria-hidden="true" />
                  <h2>Любимые треки</h2>
                  <span className="profile-section-count">{likesStatCount}</span>
                </div>
                {likedTracksList.length > LIKED_PREVIEW_LIMIT && (
                  <button
                    type="button"
                    className="profile-playlists-manage-btn"
                    onClick={() => setShowAllLiked((open) => !open)}
                  >
                    {showAllLiked ? 'Свернуть' : 'Показать все'}
                  </button>
                )}
              </div>

              <div className="profile-liked-grid">
                {visibleLikedTracks.map((track) => {
                  const cover = resolveCoverUrl(track.cover_url, 'thumb') || defaultCover
                  return (
                    <Link key={track.id} to={`/track/${track.id}`} className="profile-liked-row">
                      <img src={cover} alt="" loading="lazy" onError={handleCoverError} />
                      <div className="profile-liked-copy">
                        <strong>{track.title}</strong>
                        <span>{track.artist}</span>
                      </div>
                    </Link>
                  )
                })}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  )
}

export default Profile
