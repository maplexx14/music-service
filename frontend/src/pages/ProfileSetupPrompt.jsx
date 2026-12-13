import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Upload, X } from '@/components/icons'
import { useAuthStore } from '../store/authStore'
import { resolveCoverUrl } from '../utils/media'
import { markProfileSetupSeen } from '../services/onboarding'
import TasteAvatar from '../components/TasteAvatar'
import { toast } from '../store/toastStore'
import './PreferencesOnboarding.css'

const TAG_PATTERN = /^[A-Za-z0-9_]{3,32}$/
const MAX_AVATAR_BYTES = 8 * 1024 * 1024
const ACCEPTED_AVATAR_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp'])
const normalizeTag = (value) => String(value || '').trim().replace(/^@+/, '')

/**
 * Одноразовый экран для старых пользователей при первом входе после обновления:
 * предлагает выбрать тег профиля (@username) и загрузить аватар.
 * Любой шаг можно пропустить — тогда останутся текущие данные.
 */
function ProfileSetupPrompt() {
  const navigate = useNavigate()
  const { user, saveProfile, uploadProfileImage, completeProfileSetup } = useAuthStore()

  const [tag, setTag] = useState(() => user?.username || '')
  const [tagEdited, setTagEdited] = useState(false)
  const [tagError, setTagError] = useState('')
  const [avatarFile, setAvatarFile] = useState(null)
  const [avatarPreviewUrl, setAvatarPreviewUrl] = useState(null)
  const [saving, setSaving] = useState(false)
  const avatarInputRef = useRef(null)

  useEffect(() => {
    if (!tagEdited && user?.username) setTag(user.username)
  }, [tagEdited, user?.username])

  useEffect(() => {
    if (!avatarFile) {
      setAvatarPreviewUrl(null)
      return undefined
    }
    const nextUrl = URL.createObjectURL(avatarFile)
    setAvatarPreviewUrl(nextUrl)
    return () => URL.revokeObjectURL(nextUrl)
  }, [avatarFile])

  const finish = async () => {
    setSaving(true)
    try {
      const done = await completeProfileSetup()
      if (!done.success) {
        toast.error(done.error)
        return
      }
      markProfileSetupSeen(user?.id)
      navigate('/', { replace: true })
    } finally {
      setSaving(false)
    }
  }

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

  const handleSave = async () => {
    const nextTag = normalizeTag(tag)
    const currentTag = normalizeTag(user?.username)
    if (nextTag && nextTag !== currentTag && !TAG_PATTERN.test(nextTag)) {
      setTagError('От 3 до 32 символов: латиница, цифры или _')
      return
    }
    setTagError('')
    setSaving(true)
    try {
      if (avatarFile) {
        const uploadResult = await uploadProfileImage('avatar', avatarFile)
        if (!uploadResult.success) {
          toast.error(uploadResult.error)
          return
        }
        setAvatarFile(null)
      }
      if (nextTag && nextTag !== currentTag) {
        const profileResult = await saveProfile({ username: nextTag })
        if (!profileResult.success) {
          setTagError(profileResult.error)
          toast.error(profileResult.error)
          return
        }
      }
      await finish()
    } finally {
      setSaving(false)
    }
  }

  const shownAvatarUrl = avatarPreviewUrl || resolveCoverUrl(user?.avatar_url, true)
  const previewUser = { ...user, username: normalizeTag(tag) || user?.username }

  return (
    <div className="onboarding-container" data-scrollable>
      <div className="onboarding-card">
        <div className="onboarding-header">
          <h1>Оформите профиль</h1>
          <p>
            В обновлении появились публичные страницы профилей. Выберите тег и аватар — их всегда можно изменить позже в настройках.
          </p>
        </div>

        <div className="onboarding-profile">
          <div className="onboarding-avatar-wrap">
            <button
              type="button"
              className="onboarding-avatar-picker"
              onClick={() => avatarInputRef.current?.click()}
              disabled={saving}
              aria-label="Выбрать аватар"
            >
              {shownAvatarUrl ? (
                <img src={shownAvatarUrl} alt="" className="onboarding-avatar-img" />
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
                disabled={saving}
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
            <label htmlFor="profile-setup-tag-input" className="onboarding-tag-label">
              Тег профиля
            </label>
            <div className={`onboarding-tag-input ${tagError ? 'has-error' : ''}`}>
              <span className="onboarding-tag-prefix" aria-hidden="true">@</span>
              <input
                id="profile-setup-tag-input"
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
                    handleSave()
                  }
                }}
                maxLength={32}
                autoComplete="username"
                spellCheck={false}
                placeholder="your_tag"
                disabled={saving}
              />
            </div>
            {tagError ? (
              <p className="onboarding-tag-error" role="alert">{tagError}</p>
            ) : (
              <p className="onboarding-tag-hint">3–32 символа: латиница, цифры или _</p>
            )}
          </div>
        </div>

        <div className="onboarding-actions">
          <button
            type="button"
            className="btn btn--ghost btn--lg onboarding-skip"
            onClick={finish}
            disabled={saving}
          >
            Пропустить
          </button>
          <button
            type="button"
            className="btn btn--primary btn--lg onboarding-save"
            onClick={handleSave}
            disabled={saving}
          >
            {saving ? 'Сохранение...' : 'Сохранить'}
          </button>
        </div>
      </div>
    </div>
  )
}

export default ProfileSetupPrompt
