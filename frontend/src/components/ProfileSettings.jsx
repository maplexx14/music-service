import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuthStore } from '../store/authStore'
import { toast } from '../store/toastStore'
import { handleCoverError, resolveCoverUrl } from '../utils/media'
import TasteAvatar from './TasteAvatar'
import './ProfileSettings.css'
import '../pages/Settings.css'

const ACCENTS = ['#ff2d55', '#ff7a1a', '#f5c542', '#34c759', '#32ade6', '#af52de']

function ProfileSettings({ onSaved, onClose }) {
  const { user, saveProfile, uploadProfileImage } = useAuthStore()
  const [tag, setTag] = useState('')
  const [fullName, setFullName] = useState('')
  const [bio, setBio] = useState('')
  const [accent, setAccent] = useState('#ff2d55')
  const [showLikes, setShowLikes] = useState(true)
  const [busy, setBusy] = useState(false)
  const [uploading, setUploading] = useState('')
  const avatarInputRef = useRef(null)
  const bannerInputRef = useRef(null)

  useEffect(() => {
    setTag(user?.username || '')
    setFullName(user?.full_name || '')
    setBio(user?.bio || '')
    setAccent(user?.profile_accent || '#ff2d55')
    setShowLikes(user?.profile_show_likes !== false)
  }, [user?.id, user?.username, user?.full_name, user?.bio, user?.profile_accent, user?.profile_show_likes])

  const handleSave = async (event) => {
    event.preventDefault()
    const username = tag.trim().replace(/^@+/, '')
    if (!/^[A-Za-z0-9_]{3,32}$/.test(username)) {
      toast.error('Тег: 3–32 символа, только латиница, цифры и _')
      return
    }
    setBusy(true)
    const result = await saveProfile({
      username,
      full_name: fullName,
      bio,
      profile_accent: accent,
      profile_show_likes: showLikes,
    })
    setBusy(false)
    if (result.success) {
      toast.success('Страница сохранена')
      onSaved?.(result.user)
    }
    else toast.error(result.error)
  }

  const handleImage = async (event, kind) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setUploading(kind)
    const result = await uploadProfileImage(kind, file)
    setUploading('')
    if (result.success) {
      toast.success(kind === 'avatar' ? 'Аватар обновлён' : 'Баннер обновлён')
      onSaved?.(result.user)
    }
    else toast.error(result.error)
  }

  const avatarUrl = resolveCoverUrl(user?.avatar_url, true)
  const bannerUrl = resolveCoverUrl(user?.banner_url, true)
  const previewTag = tag.trim().replace(/^@+/, '') || user?.username
  const profileStyle = { '--profile-accent': accent }

  return (
    <div className="profile-settings" style={profileStyle}>
      <div className="settings-card">
        <div className="settings-section-title">Внешний вид страницы</div>
        <p className="settings-hint settings-section-hint">
          Баннер, аватар и акцентный цвет видны всем, кто открывает вашу страницу.
        </p>

        <div className="profile-settings-preview" style={{ backgroundImage: bannerUrl ? `url(${bannerUrl})` : undefined }}>
          <div className="profile-settings-preview-shade" />
          <div className="profile-settings-preview-avatar">
            {avatarUrl ? <img src={avatarUrl} alt="" onError={handleCoverError} /> : <TasteAvatar user={user} />}
          </div>
          <div className="profile-settings-preview-name">{fullName.trim() || user?.username}</div>
          {previewTag && <div className="profile-settings-preview-tag">@{previewTag}</div>}
        </div>

        <div className="profile-settings-images">
          <div>
            <button type="button" className="btn btn--secondary btn--sm" onClick={() => bannerInputRef.current?.click()} disabled={Boolean(uploading)}>
              {uploading === 'banner' ? 'Загрузка...' : 'Загрузить баннер'}
            </button>
            <input ref={bannerInputRef} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(event) => handleImage(event, 'banner')} />
          </div>
          <div>
            <button type="button" className="btn btn--secondary btn--sm" onClick={() => avatarInputRef.current?.click()} disabled={Boolean(uploading)}>
              {uploading === 'avatar' ? 'Загрузка...' : 'Загрузить аватар'}
            </button>
            <input ref={avatarInputRef} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(event) => handleImage(event, 'avatar')} />
          </div>
        </div>

        <div className="profile-settings-accents" role="group" aria-label="Акцентный цвет">
          {ACCENTS.map((color) => (
            <button
              key={color}
              type="button"
              className={`profile-settings-accent${accent === color ? ' active' : ''}`}
              style={{ backgroundColor: color }}
              aria-label={`Цвет ${color}`}
              aria-pressed={accent === color}
              onClick={() => setAccent(color)}
            />
          ))}
        </div>
      </div>

      <form className="settings-card" onSubmit={handleSave}>
        <div className="settings-section-title">О себе</div>
        <label className="twofa-field">
          <span>Тег</span>
          <div className="profile-settings-tag-input">
            <span>@</span>
            <input
              className="field"
              value={tag}
              onChange={(event) => setTag(event.target.value)}
              maxLength={32}
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              placeholder="username"
            />
          </div>
          <small className="settings-hint">3–32 символа: латиница, цифры и _. Изменятся адрес страницы и логин.</small>
        </label>
        <label className="twofa-field">
          <span>Отображаемое имя</span>
          <input className="field" value={fullName} onChange={(event) => setFullName(event.target.value)} maxLength={80} placeholder={user?.username || ''} />
        </label>
        <label className="twofa-field">
          <span>Описание</span>
          <textarea className="field profile-settings-bio" value={bio} onChange={(event) => setBio(event.target.value)} maxLength={280} rows={4} placeholder="Добавьте пару слов о себе" />
        </label>
        <div className="profile-settings-counter">{bio.length}/280</div>

        <label className="profile-settings-toggle">
          <span>
            <strong>Показывать «Любимое»</strong>
            <small>Другие пользователи увидят треки, которым вы поставили лайк.</small>
          </span>
          <input type="checkbox" checked={showLikes} onChange={(event) => setShowLikes(event.target.checked)} />
        </label>

        <div className="settings-prefs-actions">
          <button type="submit" className="btn btn--primary settings-save-btn" disabled={busy}>
            {busy ? 'Сохранение...' : 'Сохранить'}
          </button>
          {onClose ? (
            <button type="button" className="btn btn--secondary settings-save-btn" onClick={onClose}>
              Готово
            </button>
          ) : (
            <Link to={user?.username ? `/u/${encodeURIComponent(user.username)}` : '/settings'} className="btn btn--secondary settings-save-btn">
              Открыть страницу
            </Link>
          )}
        </div>
      </form>
    </div>
  )
}

export default ProfileSettings
