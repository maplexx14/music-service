import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { MessageCircle, X } from '@/components/icons'
import { useAuthStore } from '../store/authStore'
import { useToastStore } from '../store/toastStore'
import api from '../services/api'
import './ReplyNotification.css'

export default function ReplyNotification() {
  const userId = useAuthStore((state) => state.user?.id)
  const [unread, setUnread] = useState(0)
  const [dismissed, setDismissed] = useState(null)
  const location = useLocation()
  const hasToast = useToastStore((state) => Boolean(state.toast))

  useEffect(() => {
    setUnread(0)
    setDismissed(null)
    if (!userId) return
    let active = true
    const refresh = async () => {
      if (document.visibilityState === 'hidden') return
      try {
        const response = await api.get('/feedback/notifications', { skipErrorToast: true, dedupe: false })
        if (active) setUnread(response.data.unread || 0)
      } catch { /* Retry on the next poll or when the app is opened. */ }
    }
    refresh()
    const interval = window.setInterval(refresh, 30000)
    document.addEventListener('visibilitychange', refresh)
    window.addEventListener('feedback-replies-read', refresh)
    return () => {
      active = false
      window.clearInterval(interval)
      document.removeEventListener('visibilitychange', refresh)
      window.removeEventListener('feedback-replies-read', refresh)
    }
  }, [userId])

  if (!userId || !unread || dismissed === unread || hasToast || location.pathname === '/settings/feedback') return null
  return <div className="reply-notification" role="status" aria-live="polite">
    <div className="reply-notification-card">
      <MessageCircle size={20} className="reply-notification-icon" aria-hidden="true" />
      <Link className="reply-notification-link" to="/settings/feedback">
        <strong>Вам ответил разработчик</strong>
        <span>{unread > 1 ? `Новых ответов: ${unread} · ` : ''}Открыть переписку</span>
      </Link>
      <button type="button" className="reply-notification-close" aria-label="Скрыть уведомление об ответе" onClick={() => setDismissed(unread)}>
        <X size={18} aria-hidden="true" />
      </button>
    </div>
  </div>
}
