import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import api from '../services/api'
import { toast } from '../store/toastStore'
import './TwoFactorSettings.css'
import './ContactDeveloper.css'

const MESSAGE_MAX_CHARS = 4000

// Сообщение разработчику — читает админ в админке. Вместе с текстом уходит
// версия сборки и устройство: без них «не играет» не разобрать.
function ContactDeveloper() {
  const location = useLocation()
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState(false)
  const [items, setItems] = useState([])
  const [historyError, setHistoryError] = useState(false)
  const [loading, setLoading] = useState(true)

  const loadHistory = async () => {
    try {
      const response = await api.get('/feedback/mine', { dedupe: false, skipErrorToast: true })
      setItems(response.data || [])
      setHistoryError(false)
    } catch {
      setHistoryError(true)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadHistory()
    const interval = window.setInterval(loadHistory, 30000)
    return () => window.clearInterval(interval)
  }, [])

  useEffect(() => {
    if (location.pathname !== '/settings/feedback' || document.visibilityState === 'hidden') return
    const ids = items.flatMap((item) => (item.replies || []).filter((reply) => !reply.is_read).map((reply) => reply.id))
    if (!ids.length) return
    let active = true
    api.post('/feedback/replies/read', { ids: ids.slice(0, 500) }, { skipErrorToast: true }).then(() => {
      if (!active) return
      const read = new Set(ids.slice(0, 500))
      setItems((prev) => prev.map((item) => ({ ...item, replies: (item.replies || []).map((reply) => read.has(reply.id) ? { ...reply, is_read: true } : reply) })))
      window.dispatchEvent(new Event('feedback-replies-read'))
    }).catch(() => {})
    return () => { active = false }
  }, [items, location.pathname])

  const handleSubmit = async (event) => {
    event.preventDefault()
    const text = message.trim()
    if (!text || busy) return
    setBusy(true)
    try {
      await api.post('/feedback', {
        message: text,
        context: {
          build: import.meta.env.VITE_BUILD_TIME || null,
          userAgent: navigator.userAgent,
          screen: `${window.innerWidth}x${window.innerHeight}`,
          standalone: window.matchMedia('(display-mode: standalone)').matches,
        },
      })
      setMessage('')
      setSent(true)
      toast.success('Сообщение отправлено')
      await loadHistory()
    } catch (error) {
      console.error('Error sending developer message:', error)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="settings-card">
      <div className="settings-section-title">Связь с разработчиком</div>
      <p className="settings-hint settings-section-hint">
        Нашли ошибку, есть идея или вопрос — напишите. Если что-то сломалось,
        опишите, что делали перед этим.
      </p>
      {sent && <div className="settings-hint">Спасибо! Сообщение получено.</div>}
      <form onSubmit={handleSubmit} className="twofa-form">
        <label className="twofa-field">
          <span>Сообщение</span>
          <textarea
            className="field"
            value={message}
            onChange={(e) => {
              setMessage(e.target.value)
              if (sent) setSent(false)
            }}
            maxLength={MESSAGE_MAX_CHARS}
            rows={6}
            required
          />
        </label>
        <div className="settings-prefs-actions">
          <button
            type="submit"
            className="btn btn--primary settings-save-btn"
            disabled={busy || !message.trim()}
          >
            {busy ? 'Отправка...' : 'Отправить'}
          </button>
        </div>
      </form>
      <div className="contact-history">
        <div className="settings-section-title">Ваши сообщения и ответы</div>
        <p className="settings-hint">Ответ разработчика появится здесь.</p>
        {loading && <p className="settings-hint">Загрузка сообщений…</p>}
        {historyError && <button type="button" className="btn" onClick={loadHistory}>Повторить загрузку сообщений</button>}
        {items.map((item) => (
          <div key={item.id} className="contact-thread">
            <div className="settings-hint">Вы · {new Date(item.created_at).toLocaleString('ru-RU')}</div>
            <div className="contact-message">{item.message}</div>
            {item.replies?.length ? item.replies.map((reply) => (
              <div key={reply.id} className="contact-reply">
                <div className="settings-hint">Разработчик · {new Date(reply.created_at).toLocaleString('ru-RU')}</div>
                <div className="contact-message">{reply.message}</div>
              </div>
            )) : <p className="settings-hint">Ожидает ответа</p>}
          </div>
        ))}
      </div>
    </div>
  )
}

export default ContactDeveloper
