import { useEffect, useId, useMemo, useRef } from 'react'
import { createPortal } from 'react-dom'
import { Loader2, Upload, X } from '@/components/icons'
import './CreatePlaylistDialog.css'

export default function CreatePlaylistDialog({
  open,
  name,
  description,
  isPublic,
  coverFile,
  creating,
  onNameChange,
  onDescriptionChange,
  onPublicChange,
  onCoverChange,
  onSubmit,
  onClose,
}) {
  const titleId = useId()
  const nameInputId = useId()
  const descInputId = useId()
  const fileInputRef = useRef(null)
  const dialogRef = useRef(null)
  const nameInputRef = useRef(null)

  const previewUrl = useMemo(() => {
    if (!coverFile) return null
    return URL.createObjectURL(coverFile)
  }, [coverFile])

  useEffect(() => {
    if (!previewUrl) return undefined
    return () => URL.revokeObjectURL(previewUrl)
  }, [previewUrl])

  useEffect(() => {
    if (!open) return undefined
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    nameInputRef.current?.focus({ preventScroll: true })
    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [open])

  if (!open) return null

  const handleKeyDown = (event) => {
    if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      if (!creating) onClose()
      return
    }
    if (event.key !== 'Tab') return
    const focusable = [
      ...dialogRef.current.querySelectorAll('button:not(:disabled), input:not(:disabled), textarea:not(:disabled)'),
    ].filter((el) => el.getClientRects().length > 0)
    const first = focusable[0]
    const last = focusable[focusable.length - 1]
    const current = document.activeElement
    if (!first) return
    if (event.shiftKey && (current === first || current === dialogRef.current)) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && (current === last || current === dialogRef.current)) {
      event.preventDefault()
      first.focus()
    }
  }

  return createPortal(
    <div
      className="cp-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !creating) {
          event.preventDefault()
          onClose()
        }
      }}
    >
      <div
        ref={dialogRef}
        className="cp-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onKeyDown={handleKeyDown}
      >
        <span className="cp-grabber" aria-hidden="true" />
        <div className="cp-header">
          <div className="cp-heading">
            <h2 id={titleId} className="cp-title">Новый плейлист</h2>
            <p className="cp-subtitle">Название, обложка и видимость в профиле</p>
          </div>
          <button
            type="button"
            className="cp-close"
            onClick={onClose}
            disabled={creating}
            aria-label="Закрыть"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <form className="cp-form" onSubmit={onSubmit}>
          <div className="cp-main">
            <div className="cp-cover-wrap">
              <button
                type="button"
                className={`cp-cover-picker${previewUrl ? ' has-image' : ''}`}
                onClick={() => fileInputRef.current?.click()}
                disabled={creating}
                aria-label={previewUrl ? 'Заменить обложку плейлиста' : 'Выбрать обложку плейлиста'}
              >
                {previewUrl ? (
                  <>
                    <img src={previewUrl} alt="" className="cp-cover-img" />
                    <span className="cp-cover-overlay">
                      <Upload size={16} aria-hidden="true" />
                      <span>Заменить</span>
                    </span>
                  </>
                ) : (
                  <span className="cp-cover-empty">
                    <Upload size={22} aria-hidden="true" />
                    <span>Обложка</span>
                  </span>
                )}
              </button>
              {previewUrl && (
                <button
                  type="button"
                  className="cp-cover-remove"
                  onClick={() => onCoverChange(null)}
                  disabled={creating}
                  aria-label="Убрать обложку"
                >
                  <X size={14} aria-hidden="true" />
                </button>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                hidden
                onChange={(event) => {
                  onCoverChange(event.target.files?.[0] || null)
                  event.target.value = ''
                }}
              />
            </div>

            <div className="cp-fields">
              <div className="cp-field">
                <label htmlFor={nameInputId} className="cp-label">Название</label>
                <input
                  ref={nameInputRef}
                  id={nameInputId}
                  className="cp-input"
                  type="text"
                  maxLength={100}
                  placeholder="Например, Ночная дорога"
                  value={name}
                  onChange={(event) => onNameChange(event.target.value)}
                  disabled={creating}
                />
              </div>

              <div className="cp-field">
                <label htmlFor={descInputId} className="cp-label">
                  Описание <span className="cp-optional">необязательно</span>
                </label>
                <textarea
                  id={descInputId}
                  className="cp-input cp-textarea"
                  rows={2}
                  maxLength={280}
                  placeholder="Коротко о настроении или теме"
                  value={description}
                  onChange={(event) => onDescriptionChange(event.target.value)}
                  disabled={creating}
                />
              </div>
            </div>
          </div>

          <div className="cp-visibility">
            <div className="cp-visibility-text">
              <span className="cp-visibility-title">Публичный плейлист</span>
              <span className="cp-visibility-hint">Будет виден в вашем профиле и по ссылке</span>
            </div>
            <label className="cp-switch">
              <input
                type="checkbox"
                role="switch"
                checked={isPublic}
                onChange={(event) => onPublicChange(event.target.checked)}
                disabled={creating}
                aria-label="Публичный плейлист"
              />
              <span className="cp-switch-slider" />
            </label>
          </div>

          <div className="cp-actions">
            <button
              type="button"
              className="btn btn--ghost cp-cancel"
              onClick={onClose}
              disabled={creating}
            >
              Отмена
            </button>
            <button
              type="submit"
              className="btn btn--primary cp-submit"
              disabled={creating || !name.trim()}
            >
              {creating && <Loader2 size={16} className="cp-spinner" aria-hidden="true" />}
              {creating ? 'Создаём…' : 'Создать плейлист'}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  )
}
