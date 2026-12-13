import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Calendar, Camera, Clock, Pencil } from 'lucide-react'
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Disc3,
  Eye,
  EyeOff,
  Heart,
  Mic2,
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
import { toast } from '../store/toastStore'
import { useAuthStore } from '../store/authStore'
import defaultCover from '../assets/default-cover.webp'
import { handleCoverError, resolveCoverUrl } from '../utils/media'
import { plural } from '../utils/format'
import {
  PROFILE_WIDGET_CATALOG,
  formatListeningTime,
  formatMemberSince,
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
  const [widgetsSaving, setWidgetsSaving] = useState(false)
  const avatarInputRef = useRef(null)
  const bannerInputRef = useRef(null)
  const saveProfile = useAuthStore((state) => state.saveProfile)
  const uploadProfileImage = useAuthStore((state) => state.uploadProfileImage)

  useEffect(() => {
    setManagingPlaylists(false)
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
  const showPlaylists = editing ? showPlaylistsDraft : profile.profile_show_playlists !== false
  const playlistEditMode = Boolean(profile.is_owner && (managingPlaylists || editing))
  const displayedPlaylists = playlistEditMode
    ? (profile.owner_playlists || profile.playlists || [])
    : (profile.playlists || [])
  const activeWidgets = normalizeProfileWidgets(profile.profile_widgets)
  const widgetsData = profile.widgets_data || {}
  const showWidgetControls = Boolean(profile.is_owner && (widgetPickerOpen || editing))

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

  const moveWidget = (widgetId, delta) => {
    const index = activeWidgets.indexOf(widgetId)
    const target = index + delta
    if (index < 0 || target < 0 || target >= activeWidgets.length) return
    const nextWidgets = [...activeWidgets]
    const [item] = nextWidgets.splice(index, 1)
    nextWidgets.splice(target, 0, item)
    persistWidgets(nextWidgets)
  }

  const renderWidgetBody = (widgetId, controlsNode) => {
    if (widgetId === 'listening_time') {
      const { value, detail } = formatListeningTime(widgetsData.listening_time_seconds)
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
    try {
      await navigator.clipboard.writeText(window.location.href)
      toast.success('Ссылка скопирована')
    } catch {
      toast.error('Не удалось скопировать ссылку')
    }
  }

  const startEditing = () => {
    if (!profile.is_owner) return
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
    if (!editing || bannerBusy) return
    bannerInputRef.current?.click()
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

  return (
    <div className="page-container profile-page">
      <article className={`tg-profile-card${bannerUrl ? ' has-cover' : ''}`}>
        <div
          className="tg-profile-cover"
          style={bannerUrl ? { backgroundImage: `url(${bannerUrl})` } : undefined}
        >
          <div className="tg-profile-cover-shade" />
          <div className="tg-profile-cover-actions">
            {profile.is_owner && editing ? (
              <button type="button" className="tg-profile-cover-action" onClick={openBannerPicker} disabled={bannerBusy}>
                <Camera size={16} aria-hidden="true" />
                {bannerBusy ? 'Загрузка...' : 'Обложка'}
              </button>
            ) : profile.is_owner ? (
              <button
                type="button"
                className="tg-profile-cover-circle"
                onClick={startEditing}
                aria-label="Редактировать профиль"
              >
                <Pencil size={16} aria-hidden="true" />
              </button>
            ) : (
              <button type="button" className="tg-profile-cover-action" onClick={copyLink}>
                <Share size={15} aria-hidden="true" />
                Поделиться
              </button>
            )}
          </div>
          {profile.is_owner && (
            <input
              ref={bannerInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              hidden
              onChange={handleBannerChange}
            />
          )}
        </div>

        <div className="tg-profile-body">
          <div className="tg-profile-identity">
            <div
              className={`tg-profile-avatar-ring${profile.is_owner && editing ? ' tg-profile-avatar-ring--editable' : ''}`}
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
              <div className="tg-profile-avatar">
                {avatarUrl ? <img src={avatarUrl} alt="" onError={handleCoverError} /> : <TasteAvatar user={profile} />}
              </div>
              {profile.is_owner && editing && (
                <span className="tg-profile-avatar-edit" aria-hidden="true">
                  <Camera size={20} />
                  {avatarBusy ? 'Загрузка...' : 'Сменить'}
                </span>
              )}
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

            <div className="tg-profile-names">
              <div className="tg-profile-name-row">
                {profile.is_owner && editing ? (
                  <input
                    className="tg-profile-name-input"
                    value={fullNameDraft}
                    onChange={(event) => setFullNameDraft(event.target.value)}
                    maxLength={80}
                    placeholder={profile.username}
                    aria-label="Отображаемое имя"
                  />
                ) : (
                  <h1>{displayName}</h1>
                )}
              </div>
              <div className="tg-profile-handle-row">
                {profile.is_owner && editing ? (
                  <label className="tg-profile-handle-input">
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
                ) : (
                  <span className="tg-profile-handle">@{profile.username}</span>
                )}
                <span className="tg-profile-beta"><Sparkles size={12} aria-hidden="true" />бета</span>
              </div>
            </div>
          </div>

          {profile.is_owner && editing ? (
            <div className="tg-profile-bio-editor">
              <textarea
                className="tg-profile-bio-input"
                value={bioDraft}
                onChange={(event) => setBioDraft(event.target.value)}
                maxLength={280}
                rows={3}
                placeholder="Добавьте пару слов о себе"
                aria-label="Описание профиля"
              />
              <span>{bioDraft.length}/280</span>
            </div>
          ) : (
            <div className="tg-profile-bio">
              {profile.bio || (profile.is_owner
                ? <button type="button" className="tg-profile-bio-add" onClick={startEditing}>Добавьте пару слов о себе</button>
                : 'Без описания')}
            </div>
          )}

          {profile.is_owner && editing && (
            <div className="tg-profile-edit-bar">
              <button
                type="button"
                className="tg-profile-privacy tg-profile-privacy--editable"
                onClick={() => setShowPlaylistsDraft((value) => !value)}
                aria-pressed={showPlaylistsDraft}
              >
                {showPlaylistsDraft ? <Eye size={14} aria-hidden="true" /> : <EyeOff size={14} aria-hidden="true" />}
                {showPlaylistsDraft ? 'Плейлисты видны всем' : 'Плейлисты скрыты'}
              </button>
              <div className="tg-profile-actions">
                <button type="button" className="btn btn--primary" onClick={handleSave} disabled={saving}>
                  {saving ? 'Сохранение...' : 'Сохранить'}
                </button>
                <button type="button" className="btn btn--secondary" onClick={stopEditing} disabled={saving}>
                  Отмена
                </button>
              </div>
            </div>
          )}

          {(activeWidgets.length > 0 || showPlaylists) && (
            <div className="tg-profile-tray">
              <div className="tg-profile-tray-grid">
                {activeWidgets.length > 0 ? activeWidgets.map((widgetId, index) => {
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
                }) : (
                  <div className="profile-widget-cell profile-widget-cell--playlists">
                    <span className="profile-widget-watermark" aria-hidden="true">
                      <Music size={84} strokeWidth={1.35} />
                    </span>
                    <div className="profile-widget-head">
                      <span className="profile-widget-kicker">Плейлисты</span>
                    </div>
                    <strong className="profile-widget-value">{profile.stats?.public_playlists || 0}</strong>
                    <span className="profile-widget-sub">
                      {plural(profile.stats?.public_playlists || 0, 'публичный плейлист', 'публичных плейлиста', 'публичных плейлистов')}
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}

          {profile.is_owner && widgetPickerOpen && (
            <div className="profile-widget-picker">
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

        {profile.is_owner && !editing && (
          <div className="tg-profile-footer">
            <button
              type="button"
              className="tg-profile-footer-btn"
              onClick={() => setWidgetPickerOpen((open) => !open)}
              aria-expanded={widgetPickerOpen}
            >
              <SlidersHorizontal size={15} aria-hidden="true" />
              <span>{widgetPickerOpen ? 'Готово' : 'Виджеты'}</span>
            </button>
            <button type="button" className="tg-profile-footer-btn" onClick={copyLink}>
              <Share size={15} aria-hidden="true" />
              <span>Поделиться</span>
            </button>
          </div>
        )}
      </article>

      {(profile.profile_show_playlists !== false || (profile.is_owner && editing)) && (
      <section className="user-profile-section user-profile-playlists-section">
        <div className="user-profile-section-head user-profile-playlists-head">
          <div className="user-profile-playlists-title">
            <h2>Плейлисты</h2>
            <span>{displayedPlaylists.length}</span>
          </div>
          {profile.is_owner && !editing && (profile.owner_playlists?.length > 0) && (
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
          <div className="user-profile-playlists">
            {displayedPlaylists.map((playlist) => {
              const hidden = !playlist.is_public
              const busy = playlistBusyIds.has(playlist.id)
              return (
                <div key={playlist.id} className="user-profile-playlist-item">
                  <Link
                    to={playlist.page_url || `/playlists/${playlist.id}`}
                    className={`user-profile-playlist${playlistEditMode && hidden ? ' is-hidden' : ''}`}
                  >
                    <PlaylistCover playlist={playlist} className="user-profile-playlist-cover" />
                    <strong>{playlist.name}</strong>
                    <span>
                      {playlistEditMode && hidden ? 'Скрыт · ' : ''}
                      {playlist.track_count || 0} {plural(playlist.track_count || 0, 'трек', 'трека', 'треков')}
                    </span>
                  </Link>
                  {playlistEditMode && (
                    <button
                      type="button"
                      className={`user-profile-playlist-visibility${hidden ? ' is-hidden' : ''}`}
                      onClick={() => togglePlaylistVisibility(playlist)}
                      disabled={busy}
                      aria-label={hidden ? `Показать «${playlist.name}» в профиле` : `Скрыть «${playlist.name}» из профиля`}
                      aria-pressed={!hidden}
                    >
                      {hidden ? <EyeOff size={15} aria-hidden="true" /> : <Eye size={15} aria-hidden="true" />}
                    </button>
                  )}
                </div>
              )
            })}
          </div>
        ) : (
          <p className="user-profile-empty">Пока нет публичных плейлистов</p>
        )}
      </section>
      )}
    </div>
  )
}

export default Profile
