import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Check, Download, Link2, Upload, X } from '@/components/icons'
import { useAuthStore } from '../store/authStore'
import { resolveCoverUrl, handleCoverError } from '../utils/media'
import defaultCover from '../assets/default-cover.webp'
import GenreSelect from '../components/GenreSelect'
import ArtistSelect from '../components/ArtistSelect'
import TasteAvatar from '../components/TasteAvatar'
import ImportCollectionPicker, {
  allCollectionKeys,
  selectedTrackCount,
} from '../components/ImportCollectionPicker'
import { useImportStore, importIsFinal, newImportId } from '../store/importStore'
import { stageCounter } from '../components/ImportProgressModal'
import api from '../services/api'
import { toast } from '../store/toastStore'
import './PreferencesOnboarding.css'

/**
 * Необязательный онбординг после регистрации, три шага:
 *
 * 1. импорт профилей и плейлистов из других сервисов (тот же /import, что и на
 *    странице «Медиатека»);
 * 2. любимые жанры (каталог — теги Last.fm, см. backend/app/lastfm_genres.py);
 * 3. любимые артисты — подсказки зависят от жанров шага 2 (tag.getTopArtists),
 *    плюс поиск по каталогу и YouTube Music.
 *
 * Импорт первым: из новичков возвращаются в основном те, кто перенёс свою
 * музыку, а большая коллекция переносится минутами. Он идёт на сервере, пока
 * юзер выбирает жанры и артистов, и не держит его на месте; по готовности
 * подсказки «по прослушиваниям» перечитываются уже с импортом.
 *
 * Пропустить можно ЛЮБОЙ шаг: онбординг остаётся необязательным, всё то же
 * есть в настройках. Предпочтения сохраняются на выходе с последнего шага.
 */
const STEPS = [
  { title: 'Перенесите свою музыку', hint: 'Вставьте ссылку на профиль, плейлист, альбом или избранное — SoundCloud, Yandex Music, Spotify или Deezer. Перенос пойдёт в фоне, пока вы выбираете жанры и артистов.' },
  { title: 'Что вы любите слушать?', hint: 'Выберите жанры — мы соберём поток под ваш вкус. Это можно изменить в настройках в любой момент.' },
  { title: 'Любимые артисты', hint: 'Подсказки собраны по выбранным жанрам. Нужного нет — найдите поиском.' },
  { title: 'Оформите профиль', hint: 'Выберите тег и аватар — их можно изменить позже в профиле.' },
]

const IMPORT_STEP = 0
const GENRE_STEP = 1
const ARTIST_STEP = 2
const PROFILE_STEP = 3

const TAG_PATTERN = /^[A-Za-z0-9_]{3,32}$/
const MAX_AVATAR_BYTES = 8 * 1024 * 1024
const ACCEPTED_AVATAR_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp'])

const normalizeTag = (value) => String(value || '').trim().replace(/^@+/, '')

function PreferencesOnboarding({ replay = false } = {}) {
  const navigate = useNavigate()
  const { user, saveProfile, uploadProfileImage, updatePreferences, completeOnboarding } = useAuthStore()

  const [step, setStep] = useState(0)
  const [genres, setGenres] = useState([])
  const [artists, setArtists] = useState([])
  const [excludedArtists, setExcludedArtists] = useState([])
  const [detected, setDetected] = useState({ genres: [], artists: [] })
  const [saving, setSaving] = useState(false)
  const [savedPreferences, setSavedPreferences] = useState(null)

  const [tag, setTag] = useState(() => user?.username || '')
  const [tagEdited, setTagEdited] = useState(false)
  const [tagError, setTagError] = useState('')
  const [avatarFile, setAvatarFile] = useState(null)
  const [avatarPreviewUrl, setAvatarPreviewUrl] = useState(null)
  const avatarInputRef = useRef(null)

  const [importUrl, setImportUrl] = useState('')
  const [preview, setPreview] = useState(null)
  const [previewing, setPreviewing] = useState(false)
  const [addToFavorites, setAddToFavorites] = useState(false)
  // Импорты, запущенные с этого экрана: их ход виден строкой на всех шагах.
  const [importIds, setImportIds] = useState([])
  const imports = useImportStore((s) => s.imports)
  const importsCompleted = useImportStore((s) => s.completed)
  // Профиль Yandex Music: какие коллекции импортировать (ключи из превью).
  const [selectedCollections, setSelectedCollections] = useState(new Set())
  const isProfilePreview = preview?.kind === 'profile' && preview.collections?.length > 0

  // Вкус, выведенный из прослушиваний: у пришедшего по инвайту юзера история
  // может быть уже не пустой (импорт, лайки до онбординга). Закончился импорт —
  // перечитываем: перенесённая коллекция и есть лучшая подсказка.
  useEffect(() => {
    let active = true
    api
      .get('/users/me/taste')
      .then((res) => {
        if (active) {
          setDetected({
            genres: res.data?.genres || [],
            artists: res.data?.artists || [],
          })
        }
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [importsCompleted])

  useEffect(() => {
    if (!tagEdited && user?.username) {
      setTag(user.username)
    }
  }, [tagEdited, user?.username])

  useEffect(() => {
    if (!avatarFile) {
      setAvatarPreviewUrl(null)
      return undefined
    }
    const nextUrl = URL.createObjectURL(avatarFile)
    setAvatarPreviewUrl(nextUrl)
    return () => {
      URL.revokeObjectURL(nextUrl)
    }
  }, [avatarFile])

  const finish = () => navigate(replay ? '/settings/diag' : '/onboarding/player', { replace: true })

  /** Сохраняет тег и/или аватар, если юзер изменил их на последнем шаге. */
  const saveProfileStep = async () => {
    const nextTag = normalizeTag(tag)
    const currentTag = normalizeTag(user?.username)
    if (nextTag && nextTag !== currentTag && !TAG_PATTERN.test(nextTag)) {
      setTagError('От 3 до 32 символов: латиница, цифры или _')
      return false
    }
    setTagError('')

    if (avatarFile) {
      const uploadResult = await uploadProfileImage('avatar', avatarFile)
      if (!uploadResult.success) {
        toast.error(uploadResult.error)
        return false
      }
      setAvatarFile(null)
    }

    if (nextTag && nextTag !== currentTag) {
      const profileResult = await saveProfile({ username: nextTag })
      if (!profileResult.success) {
        setTagError(profileResult.error)
        toast.error(profileResult.error)
        return false
      }
    }

    return true
  }

  /** Сохраняет выбор перед уходом с онбординга. Пустой первый выбор не сохраняем:
   *  PUT со пустыми списками затёр бы предпочтения, если юзер уже что-то
   *  выбирал раньше и просто прошёл онбординг мимо. */
  const savePreferences = async () => {
    const selection = JSON.stringify([genres, artists, excludedArtists])
    if (savedPreferences === selection || (
      savedPreferences === null && !genres.length && !artists.length && !excludedArtists.length
    )) {
      return true
    }
    const result = await updatePreferences(genres, artists, excludedArtists)
    if (!result.success) {
      toast.error(result.error)
      return false
    }
    setSavedPreferences(selection)
    return true
  }

  const goNext = async (skipProfile = false) => {
    if (step < PROFILE_STEP) {
      setStep(step + 1)
      return
    }
    setSaving(true)
    try {
      if (!skipProfile && !await saveProfileStep()) return
      if (!await savePreferences()) return
      if (!replay) {
        const result = await completeOnboarding()
        if (!result.success) {
          toast.error(result.error)
          return
        }
      }
      finish()
    } finally {
      setSaving(false)
    }
  }

  // Пропуск профиля не отменяет выбранные жанры/артистов, но не сохраняет тег/аватар.
  const skipStep = () => (step === PROFILE_STEP ? goNext(true) : goNext(false))

  const handleAvatarChange = (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    if (file.type && !ACCEPTED_AVATAR_TYPES.has(file.type)) {
      toast.error('Поддерживаются изображения JPG, PNG или WebP')
      return
    }
    if (file.size > MAX_AVATAR_BYTES) {
      toast.error('Файл больше 8 МБ')
      return
    }
    setAvatarFile(file)
  }

  const handlePreview = async () => {
    const url = importUrl.trim()
    if (!url || previewing) return
    setPreviewing(true)
    setPreview(null)
    try {
      const { data } = await api.post('/import/preview', { url })
      setPreview(data)
      setSelectedCollections(allCollectionKeys(data))
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Не удалось прочитать ссылку')
    } finally {
      setPreviewing(false)
    }
  }

  /** Запускает импорт и сразу ведёт дальше: ждать его на этом экране не
   *  нужно, ход виден строкой статуса, ошибку покажет стор тостом. */
  const handleImport = () => {
    const url = importUrl.trim()
    if (!url) return
    const id = newImportId()
    useImportStore.getState().start({
      id,
      url,
      collections: isProfilePreview ? [...selectedCollections] : undefined,
      title: preview?.title,
      addToFavorites,
      openModal: false,
    })
    setImportIds((ids) => [...ids, id])
    setImportUrl('')
    setPreview(null)
    setStep(GENRE_STEP)
  }

  const nextLabel = () => {
    if (step === GENRE_STEP) return genres.length ? `Далее (${genres.length})` : 'Далее'
    if (step === PROFILE_STEP) {
      if (saving) return 'Сохранение...'
      return replay ? 'Готово' : 'К проигрывателю'
    }
    return 'Далее'
  }

  const busy = saving || previewing
  const ownImports = importIds.map((id) => imports[id]).filter(Boolean)
  const existingAvatarUrl = resolveCoverUrl(user?.avatar_url, true)
  const previewUser = {
    ...user,
    username: normalizeTag(tag) || user?.username || '',
    preferred_genres: genres.length ? genres : user?.preferred_genres,
  }
  const shownAvatarUrl = avatarPreviewUrl || existingAvatarUrl

  return (
    <div className="onboarding-container">
      <div className={`onboarding-card ${step === GENRE_STEP || step === ARTIST_STEP ? 'wide' : ''}`}>
        <div className="onboarding-steps" aria-label={`Шаг ${step + 1} из ${STEPS.length}`}>
          {STEPS.map((_, index) => (
            <span
              key={index}
              className={`onboarding-step-dot ${index === step ? 'active' : ''} ${
                index < step ? 'done' : ''
              }`}
            />
          ))}
          <span className="onboarding-step-counter">
            Шаг {step + 1} из {STEPS.length}
          </span>
        </div>

        <div className="onboarding-header">
          <h1>{STEPS[step].title}</h1>
          <p>{STEPS[step].hint}</p>
        </div>

        {ownImports.length > 0 && <ImportStatus imports={ownImports} />}

        {step === GENRE_STEP && (
          <GenreSelect selected={genres} detected={detected.genres} onChange={setGenres} />
        )}

        {step === ARTIST_STEP && (
          <ArtistSelect
            selected={artists}
            excluded={excludedArtists}
            detected={detected.artists}
            genres={genres}
            onChange={({ artists: nextArtists, excludedArtists: nextExcluded }) => {
              setArtists(nextArtists)
              setExcludedArtists(nextExcluded)
            }}
          />
        )}

        {step === PROFILE_STEP && (
          <div className="onboarding-profile">
            <div className="onboarding-avatar-wrap">
              <button
                type="button"
                className="onboarding-avatar-picker"
                onClick={() => avatarInputRef.current?.click()}
                disabled={busy}
                aria-label="Выбрать аватар"
              >
                {shownAvatarUrl ? (
                  <img
                    src={shownAvatarUrl}
                    alt=""
                    className="onboarding-avatar-img"
                  />
                ) : (
                  <TasteAvatar user={previewUser} className="onboarding-avatar-img" />
                )}
                <span className="onboarding-avatar-overlay" aria-hidden="true">
                  <Upload size={18} />
                </span>
              </button>
              {avatarFile && (
                <button
                  type="button"
                  className="onboarding-avatar-remove"
                  onClick={() => setAvatarFile(null)}
                  disabled={busy}
                  aria-label="Убрать выбранный аватар"
                >
                  <X size={14} />
                </button>
              )}
              <input
                ref={avatarInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="onboarding-avatar-file"
                onChange={handleAvatarChange}
              />
            </div>

            <div className="onboarding-tag-field">
              <label htmlFor="onboarding-tag-input" className="onboarding-tag-label">
                Тег профиля
              </label>
              <div className={`onboarding-tag-input ${tagError ? 'has-error' : ''}`}>
                <span className="onboarding-tag-prefix" aria-hidden="true">@</span>
                <input
                  id="onboarding-tag-input"
                  type="text"
                  value={tag}
                  onChange={(e) => {
                    setTagEdited(true)
                    setTag(e.target.value.replace(/^@+/, ''))
                    if (tagError) setTagError('')
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      goNext(false)
                    }
                  }}
                  maxLength={32}
                  autoComplete="username"
                  spellCheck={false}
                  placeholder="your_tag"
                  disabled={busy}
                />
              </div>
              {tagError ? (
                <p className="onboarding-tag-error" role="alert">{tagError}</p>
              ) : (
                <p className="onboarding-tag-hint">3–32 символа: латиница, цифры или _</p>
              )}
            </div>
          </div>
        )}

        {step === IMPORT_STEP && (
          <div className="onboarding-import">
            <div className="onboarding-import-input">
              <Link2 size={18} />
              <input
                type="url"
                value={importUrl}
                onChange={(e) => {
                  setImportUrl(e.target.value)
                  setPreview(null)
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    handlePreview()
                  }
                }}
                placeholder="https://open.spotify.com/playlist/..."
              />
              <button
                type="button"
                className="onboarding-import-check"
                onClick={handlePreview}
                disabled={!importUrl.trim() || previewing}
              >
                {previewing ? 'Читаем...' : 'Проверить'}
              </button>
            </div>

            <ul className="onboarding-import-examples">
              <li>open.spotify.com/playlist/… · /album/… · /track/…</li>
              <li>deezer.com/playlist/… · /album/… · /track/…</li>
              <li>soundcloud.com/user · /user/sets/playlist</li>
              <li>music.yandex.ru/users/login (профиль) · /users/login/playlists/… · /album/…</li>
            </ul>

            <label className="onboarding-import-toggle">
              <span className="onboarding-import-toggle-text">
                <strong>Добавить треки в «Любимые»</strong>
                <small>Импортированные треки сразу появятся в «Понравившихся»</small>
              </span>
              <span className="onboarding-toggle">
                <input
                  type="checkbox"
                  role="switch"
                  checked={addToFavorites}
                  onChange={(e) => setAddToFavorites(e.target.checked)}
                />
                <span className="onboarding-toggle-slider" aria-hidden="true" />
              </span>
            </label>

            {preview && (
              <div className="onboarding-preview">
                <div className="onboarding-preview-head">
                  {preview.cover_url && (
                    <img
                      src={resolveCoverUrl(preview.cover_url) || defaultCover}
                      alt=""
                      className="onboarding-preview-cover"
                      onError={handleCoverError}
                    />
                  )}
                  <div>
                    <div className="onboarding-preview-title">
                      {preview.title || 'Без названия'}
                    </div>
                    <div className="onboarding-preview-meta">
                      {preview.source} · треков: {preview.track_count ?? preview.tracks?.length ?? 0}
                    </div>
                  </div>
                </div>
                {isProfilePreview && (
                  <ImportCollectionPicker
                    collections={preview.collections}
                    selected={selectedCollections}
                    onChange={setSelectedCollections}
                  />
                )}
                <button
                  type="button"
                  className="btn btn--primary onboarding-import-btn"
                  onClick={handleImport}
                  disabled={isProfilePreview && !selectedCollections.size}
                >
                  <Download size={16} />
                  {isProfilePreview
                    ? `Перенести (${selectedTrackCount(preview, selectedCollections)} треков) и дальше`
                    : 'Перенести и дальше'}
                </button>
              </div>
            )}
          </div>
        )}

        <div className="onboarding-actions">
          {step > 0 && (
            <button
              type="button"
              className="btn btn--ghost btn--lg onboarding-back"
              onClick={() => setStep(step - 1)}
              disabled={busy}
            >
              Назад
            </button>
          )}
          <button
            type="button"
            className="btn btn--ghost btn--lg onboarding-skip"
            onClick={skipStep}
            disabled={busy}
          >
            Пропустить
          </button>
          <button
            type="button"
            className="btn btn--primary btn--lg onboarding-save"
            onClick={() => goNext(false)}
            disabled={busy}
          >
            {nextLabel()}
          </button>
        </div>
      </div>
    </div>
  )
}

/** Ход импортов, запущенных с онбординга, — видна на всех шагах. Окно
 *  прогресса здесь не открываем: оно закрыло бы выбор жанров. */
function ImportStatus({ imports }) {
  const running = imports.filter((e) => !importIsFinal(e.state))
  const done = imports.filter((e) => e.state.stage === 'done')
  const failed = imports.length - running.length - done.length
  const total = done.reduce((sum, e) => sum + (e.state.imported || 0), 0)

  let text
  if (running.length) {
    const counter = stageCounter(running[0].state)
    text = counter
      ? `Переносим музыку: ${counter[0]} из ${counter[1]}. Можно продолжать.`
      : 'Переносим музыку… Можно продолжать.'
  } else if (done.length) {
    text = `Перенесено треков: ${total}. Подсказки ниже учитывают вашу музыку.`
  } else {
    text = 'Перенос не удался — его можно повторить в «Медиатеке».'
  }

  return (
    <p className={`onboarding-imported onboarding-import-status ${failed && !running.length && !done.length ? 'error' : ''}`} role="status">
      {running.length ? <Download size={14} /> : <Check size={14} />} {text}
    </p>
  )
}

export default PreferencesOnboarding
