import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { ChevronDown } from '@/components/icons'
import api from '../services/api'
import { toast } from '../store/toastStore'
import Spinner from '../components/Spinner'
import { useScreen } from '../hooks/useScreen'
import defaultCover from '../assets/default-cover.webp'
import { resolveCoverUrl, handleCoverError } from '../utils/media'
import './Admin.css'

const USERS_PAGE_SIZE = 50
const NOW_PLAYING_POLL_MS = 15000
const OPEN_PANELS_KEY = 'admin-open-panels'
const DEFAULT_OPEN_PANELS = ['users']
const MODEL_METRIC_PERIODS = [
  [1, '24 ч'],
  [7, '7 дн'],
  [30, '30 дн'],
]

function formatPct(value) {
  if (value == null || Number.isNaN(Number(value))) return '—'
  return `${(Number(value) * 100).toFixed(1)}%`
}

function formatNum(value, digits = 3) {
  if (value == null || Number.isNaN(Number(value))) return '—'
  return Number(value).toFixed(digits)
}

function ModelStatusCard({ title, role, info }) {
  if (!info) {
    return (
      <div className="admin-model-card">
        <div className="admin-model-card-head">
          <strong>{title}</strong>
          <span className="admin-user-ab-badge is-control">не загружена</span>
        </div>
        <div className="admin-model-card-meta">{role}</div>
      </div>
    )
  }
  const m = info.metrics || {}
  const gate = info.offline_gate_passed
  return (
    <div className="admin-model-card">
      <div className="admin-model-card-head">
        <strong>{title}</strong>
        <span className={`admin-user-ab-badge ${gate === true ? 'is-good' : gate === false ? 'is-warn' : 'is-thunder'}`}>
          {gate === true ? 'GATE PASS' : gate === false ? 'GATE FAIL' : info.ready ? 'ACTIVE' : 'OFF'}
        </span>
      </div>
      <div className="admin-model-card-version">{info.version}</div>
      <div className="admin-model-card-meta">
        {role} · β={info.beta} · γ={info.gamma} · {info.unwhitened_audio ? 'un-whitened' : 'whitened'}
        {info.with_genres ? ' · +жанры' : ''}
      </div>
      {info.n_train != null && (
        <div className="admin-model-card-meta">
          train {info.n_train}{info.n_test != null ? ` · test ${info.n_test}` : ''}
          {info.hazard_logloss != null ? ` · logloss ${formatNum(info.hazard_logloss, 4)}` : ''}
        </div>
      )}
      {Object.keys(m).length > 0 && (
        <div className="admin-model-offline-grid">
          <div><span>non-founder GAUC</span><strong>{formatNum(m.non_founder_gauc)}</strong></div>
          <div><span>founder GAUC</span><strong>{formatNum(m.founder_gauc)}</strong></div>
          <div><span>NDCG@5</span><strong>{formatNum(m.ndcg_at_5)}</strong></div>
          <div><span>novel GAUC</span><strong>{formatNum(m.novel_gauc)}</strong></div>
          <div><span>hazard@5</span><strong>{formatNum(m.hazard_at_5)}</strong></div>
        </div>
      )}
    </div>
  )
}

function ModelMetrics({ refreshSignal, onSummary }) {
  const [days, setDays] = useState(7)
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  const load = async (period = days) => {
    setLoading(true)
    try {
      const response = await api.get('/recommendations/admin/model-metrics', {
        params: { days: period },
        skipErrorToast: true,
        dedupe: false,
      })
      setData(response.data)
      onSummary?.(response.data)
    } catch (error) {
      console.error('Error loading model metrics:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load(days)
  }, [days, refreshSignal])

  const audio = data?.models?.audio_knn
  const cfg = data?.config || {}

  return (
    <div className="admin-models">
      <div className="admin-models-toolbar">
        <div className="admin-models-periods" role="group" aria-label="Период метрик">
          {MODEL_METRIC_PERIODS.map(([value, label]) => (
            <button
              key={value}
              type="button"
              className={`admin-period-btn${days === value ? ' is-active' : ''}`}
              onClick={() => setDays(value)}
              disabled={loading && days === value}
            >
              {label}
            </button>
          ))}
        </div>
        {data && (
          <div className="admin-models-config">
            <span>REC_V2: <strong>{cfg.rec_v2_mode || '—'}</strong></span>
            <span>жанры: <strong>{cfg.bolt_genre_mode || '—'}</strong></span>
            <span>показов: <strong>{data.total_visible}</strong> ({data.total_users} юз.)</span>
          </div>
        )}
      </div>

      {loading && !data ? (
        <Spinner />
      ) : !data ? (
        <div className="admin-empty">Не удалось загрузить метрики моделей</div>
      ) : (
        <>
          <div className="admin-model-cards">
            <ModelStatusCard
              title="Базовая DER v2"
              role="все остальные"
              info={data.models?.base}
            />
            <ModelStatusCard
              title="Жанровая DER v2"
              role={cfg.bolt_genre_active_id ? 'активно для founder' : 'shadow'}
              info={data.models?.shadow}
            />
            <div className="admin-model-card">
              <div className="admin-model-card-head">
                <strong>AudioKNN (CLAP)</strong>
                <span className={`admin-user-ab-badge ${audio?.ready ? 'is-good' : 'is-control'}`}>
                  {audio?.ready ? 'READY' : 'OFF'}
                </span>
              </div>
              <div className="admin-model-card-version">
                {audio ? `${audio.vectors_count} × ${audio.dim}d` : 'не загружен'}
              </div>
              <div className="admin-model-card-meta">
                {audio?.unwhitened ? 'un-whitened' : 'whitened'}
                {audio?.dual_space ? ' · dual-space (legacy + v2)' : ''}
              </div>
              {audio && (
                <div className="admin-model-card-meta">
                  центры: pos {formatNum(audio.pos_center, 2)} / neg {formatNum(audio.neg_center, 2)}
                </div>
              )}
            </div>
          </div>

          <div className="admin-models-section-title">Онлайн-исходы «Моей волны» (видимые показы)</div>
          {data.online?.length ? (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Модель / бакет</th>
                    <th>Юз.</th>
                    <th>Показы</th>
                    <th>Good</th>
                    <th>Skip</th>
                    <th>Fast</th>
                    <th>Like</th>
                    <th>Dislike</th>
                    <th>Novel</th>
                    <th>Audio</th>
                    <th>Hazard</th>
                  </tr>
                </thead>
                <tbody>
                  {data.online.map((row) => (
                    <tr key={`${row.model}:${row.bucket}:${row.mode}`}>
                      <td>
                        <div className="admin-table-model">{row.model}</div>
                        <div className="admin-table-sub">{row.bucket} ({row.mode})</div>
                      </td>
                      <td>{row.users}</td>
                      <td>{row.visible}</td>
                      <td className="is-good-text">{formatPct(row.good_rate)}</td>
                      <td>{formatPct(row.skip_rate)}</td>
                      <td>{formatPct(row.fast_skip_rate)}</td>
                      <td>{formatPct(row.like_rate)}</td>
                      <td>{formatPct(row.dislike_rate)}</td>
                      <td>{formatPct(row.novel_share)}</td>
                      <td>{formatPct(row.audio_hit_share)}</td>
                      <td>{formatNum(row.mean_hazard, 3)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="admin-empty">За выбранный период видимых показов потока нет</div>
          )}

          {data.origins?.length > 0 && (
            <>
              <div className="admin-models-section-title">По источникам кандидатов</div>
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Источник</th>
                      <th>Юз.</th>
                      <th>Показы</th>
                      <th>Good</th>
                      <th>Skip</th>
                      <th>Fast</th>
                      <th>Like</th>
                      <th>Dislike</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.origins.map((row) => (
                      <tr key={row.origin}>
                        <td><span className="admin-table-model">{row.origin}</span></td>
                        <td>{row.users}</td>
                        <td>{row.visible}</td>
                        <td className="is-good-text">{formatPct(row.good_rate)}</td>
                        <td>{formatPct(row.skip_rate)}</td>
                        <td>{formatPct(row.fast_skip_rate)}</td>
                        <td>{formatPct(row.like_rate)}</td>
                        <td>{formatPct(row.dislike_rate)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </>
      )}
    </div>
  )
}

function readOpenPanels() {
  try {
    const stored = JSON.parse(localStorage.getItem(OPEN_PANELS_KEY))
    return Array.isArray(stored) ? stored : DEFAULT_OPEN_PANELS
  } catch {
    return DEFAULT_OPEN_PANELS
  }
}

// Раскрывающийся раздел панели. Тело монтируется при первом раскрытии и
// дальше только прячется: тяжёлые разделы (200 треков) не грузятся, пока их
// не открыли, а раз открытые не теряют поиск и прокрутку при сворачивании.
function AdminPanel({ title, subtitle, badge, accent, open, onToggle, actions, children }) {
  const bodyId = useId()
  const [mounted, setMounted] = useState(open)
  useEffect(() => {
    if (open) setMounted(true)
  }, [open])

  return (
    <section className={`admin-panel${open ? ' is-open' : ''}`}>
      <div className="admin-panel-head">
        <button
          type="button"
          className="admin-panel-toggle"
          aria-expanded={open}
          aria-controls={bodyId}
          onClick={onToggle}
        >
          <ChevronDown size={18} className="admin-panel-chevron" aria-hidden="true" />
          <span className="admin-panel-titles">
            <span className="admin-panel-title">
              {title}
              {badge ? <span className={`admin-panel-badge${accent ? ' is-accent' : ''}`}>{badge}</span> : null}
            </span>
            {subtitle && <span className="admin-panel-subtitle">{subtitle}</span>}
          </span>
        </button>
        {open && actions}
      </div>
      <div id={bodyId} className="admin-panel-body" hidden={!open}>
        {mounted && children}
      </div>
    </section>
  )
}

function formatClock(seconds) {
  const total = Math.max(0, Math.floor(seconds || 0))
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`
}

// Позиция приходит со снимком только на событиях (смена трека, пауза,
// перемотка — пульса нет, см. hooks/useNowPlayingReporter) — у играющего трека
// досчитываем прошедшее с updated_at, иначе время стояло бы весь трек.
function livePosition(state) {
  if (!state.is_playing) return state.position
  const elapsed = (Date.now() - new Date(state.updated_at).getTime()) / 1000
  const position = state.position + Math.max(0, elapsed)
  return state.duration ? Math.min(position, state.duration) : position
}

// Откуда запущена очередь (playerStore.playContext, имя плейлиста — с бэкенда).
function decodePathPart(part) {
  try {
    return decodeURIComponent(part)
  } catch {
    return part
  }
}

function playContextLabel(context) {
  if (!context) return null
  const { kind, path = '', title } = context
  if (kind === 'track_flow') return title ? `в потоке по треку «${title}»` : 'в потоке по треку'
  if (kind === 'flow') return 'в волне'
  if (path === '/liked' || context.liked) return 'из «Понравившихся»'
  if (path.startsWith('/playlists/')) return title ? `из плейлиста «${title}»` : 'из плейлиста'
  if (kind === 'album' || path.startsWith('/albums/')) return title ? `с альбома «${title}»` : 'с альбома'
  const artist = /^\/artists\/([^/]+)/.exec(path)
  if (artist) return `у артиста «${decodePathPart(artist[1])}»`
  if (path.startsWith('/search')) return 'из поиска'
  if (path.startsWith('/external/')) return 'из плейлиста SoundCloud'
  if (path === '/') return kind === 'wave' ? 'из рекомендаций на главной' : 'с главной'
  if (path.startsWith('/track/')) return 'со страницы трека'
  if (path.startsWith('/recap')) return 'из итогов месяца'
  if (path.startsWith('/upload')) return 'со страницы загрузки'
  return path ? `с экрана ${path}` : null
}

function NowPlaying({ state }) {
  const where = playContextLabel(state.context)
  return (
    <div className="admin-now-playing">
      <img
        src={resolveCoverUrl(state.cover_url, 'thumb') || defaultCover}
        alt=""
        className="admin-now-playing-cover"
        loading="lazy"
        decoding="async"
        onError={handleCoverError}
      />
      <div className="admin-now-playing-info">
        <div className="admin-now-playing-title">
          {state.title}{state.artist ? ` — ${state.artist}` : ''}
        </div>
        <div className="admin-now-playing-meta">
          {state.is_playing ? 'Слушает сейчас' : 'На паузе'}
          {where ? ` ${where}` : ''}
          {' · '}
          {formatClock(livePosition(state))}{state.duration ? ` / ${formatClock(state.duration)}` : ''}
          {state.source ? ` · ${state.source}` : ''}
        </div>
      </div>
    </div>
  )
}

const CENSOR_STATUS_LABEL = { suggested: 'Подсказка', confirmed: 'Играет оригинал', rejected: 'Отклонено' }

// Зацензуренные по закону РФ треки и их оригиналы на SoundCloud (см. backend
// app/censorship.py). Сервис сам проверяет русские треки при прослушивании:
// надёжный оригинал привязывает сразу («автоматически» — такую привязку стоит
// глянуть и при ошибке снять), сомнительный оставляет подсказкой. Привязать
// трек вручную — «Оригинал без цензуры» в меню трека или в плеере.
function CensorOverrides({ onCount }) {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState(null)

  const load = async () => {
    try {
      const response = await api.get('/censorship/overrides', { skipErrorToast: true, dedupe: false })
      setItems(response.data || [])
    } catch (error) {
      console.error('Error loading censor overrides:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const act = async (item, action) => {
    setBusyId(item.id)
    try {
      const response = await api.post(`/censorship/overrides/${item.id}/${action}`)
      setItems((prev) => prev.map((row) => (row.id === item.id ? response.data : row)))
    } catch (error) {
      console.error('Error updating censor override:', error)
    } finally {
      setBusyId(null)
    }
  }

  // Сначала то, что ждёт решения, потом действующие; отклонённые — в конце.
  const order = { suggested: 0, confirmed: 1, rejected: 2 }
  const sorted = [...items].sort((a, b) => order[a.status] - order[b.status])
  const pending = items.filter((item) => item.status === 'suggested').length

  useEffect(() => {
    onCount?.(pending)
  }, [pending])

  return (
    <>
      {loading ? (
        <Spinner />
      ) : sorted.length === 0 ? (
        <div className="admin-empty">Пока пусто. Привязать трек — «Оригинал без цензуры» в меню трека</div>
      ) : (
        <div className="admin-censor-list">
          {sorted.map((item) => (
            <div key={item.id} className={`admin-censor is-${item.status}`}>
              <div className="admin-censor-info">
                <div className="admin-censor-pair">
                  <span className="admin-censor-censored">{item.censored_artist} — {item.censored_title}</span>
                  <span aria-hidden="true">→</span>
                  <a href={item.original_permalink} target="_blank" rel="noreferrer">
                    {item.original_title}
                  </a>
                </div>
                <div className="admin-censor-meta">
                  {CENSOR_STATUS_LABEL[item.status]}
                  {item.status === 'confirmed' && item.auto ? ' (автоматически)' : ''}
                  {' · '}{item.original_artist}
                  {' · '}{formatClock(item.original_duration)}
                </div>
                {item.evidence?.segments?.length > 0 && (
                  <div className="admin-censor-meta">
                    По звуку: {item.evidence.segments.map(([start, length, db]) => (
                      `${formatClock(start)} — ${length} с, ${db > 0 ? '+' : ''}${db} дБ`
                    )).join('; ')}
                  </div>
                )}
              </div>
              <div className="admin-censor-actions">
                {item.status !== 'confirmed' && (
                  <button type="button" className="admin-refresh" disabled={busyId === item.id} onClick={() => act(item, 'confirm')}>
                    Подтвердить
                  </button>
                )}
                {item.status !== 'rejected' && (
                  <button type="button" className="admin-refresh" disabled={busyId === item.id} onClick={() => act(item, 'reject')}>
                    {item.status === 'confirmed' ? 'Снять' : 'Отклонить'}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  )
}

function formatLastSeen(value) {
  if (!value) return 'нет данных'
  const diff = Date.now() - new Date(value).getTime()
  const minutes = Math.floor(diff / 60000)
  if (minutes < 1) return 'только что'
  if (minutes < 60) return `${minutes} мин назад`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours} ч назад`
  return new Date(value).toLocaleString('ru-RU', {
    day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
  })
}

// Экран приложения по пути из /users/me/activity (маршруты — App.jsx).
const SCREEN_LABELS = [
  [/^\/$/, 'на главной'],
  [/^\/search/, 'в поиске'],
  [/^\/playlists\/./, 'смотрит плейлист'],
  [/^\/playlists/, 'в плейлистах'],
  [/^\/external\//, 'смотрит плейлист SoundCloud'],
  [/^\/albums\//, 'смотрит альбом'],
  [/^\/track\//, 'смотрит трек'],
  [/^\/liked/, 'в любимых'],
  [/^\/recap/, 'смотрит итоги месяца'],
  [/^\/upload/, 'загружает трек'],
  [/^\/settings/, 'в настройках'],
  [/^\/admin/, 'в админке'],
  [/^\/onboarding/, 'проходит онбординг'],
]

function screenLabel(path) {
  const artist = /^\/artists\/([^/]+)/.exec(path || '')
  if (artist) {
    let name = artist[1]
    try {
      name = decodeURIComponent(name)
    } catch {
      // битый escape — показываем как есть
    }
    return `у артиста «${name}»`
  }
  const match = SCREEN_LABELS.find(([pattern]) => pattern.test(path || ''))
  return match ? match[1] : 'в приложении'
}

// Что юзер делает сейчас: экран (activity) плюс плеер (now-playing).
function userStatus(user, activity, nowPlaying) {
  const playing = Boolean(nowPlaying?.is_playing)
  if (activity?.visible) return screenLabel(activity.screen)
  if (activity && !activity.visible) return playing ? 'слушает в фоне' : 'свернул(а) приложение'
  if (playing) return 'слушает'
  return user.is_online ? 'в сети' : formatLastSeen(user.last_seen)
}

// Сообщения из «Связь с разработчиком» (настройки). Новые подсвечены, пока
// админ не отметит прочитанным.
function DeveloperMessages({ onCount }) {
  const [items, setItems] = useState([])
  const [drafts, setDrafts] = useState({})
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState(null)

  useEffect(() => {
    api.get('/feedback', { skipErrorToast: true, dedupe: false })
      .then((response) => setItems(response.data || []))
      .catch((error) => console.error('Error loading developer messages:', error))
      .finally(() => setLoading(false))
  }, [])

  const markRead = async (item) => {
    setBusyId(item.id)
    try {
      const response = await api.post(`/feedback/${item.id}/read`)
      setItems((prev) => prev.map((row) => (row.id === item.id ? response.data : row)))
    } catch (error) {
      console.error('Error marking developer message read:', error)
    } finally {
      setBusyId(null)
    }
  }

  const unread = items.filter((item) => !item.is_read).length

  const sendReply = async (event, item) => {
    event.preventDefault()
    const message = (drafts[item.id] || '').trim()
    if (!message || busyId) return
    setBusyId(item.id)
    try {
      const response = await api.post(`/feedback/${item.id}/reply`, { message })
      setItems((prev) => prev.map((row) => row.id === item.id ? response.data : row))
      setDrafts((prev) => ({ ...prev, [item.id]: '' }))
    } catch (error) {
      console.error('Error replying to developer message:', error)
    } finally {
      setBusyId(null)
    }
  }

  useEffect(() => {
    onCount?.(unread)
  }, [unread])

  return (
    <>
      {loading ? (
        <Spinner />
      ) : items.length === 0 ? (
        <div className="admin-empty">Сообщений пока нет</div>
      ) : (
        <div className="admin-censor-list">
          {items.map((item) => (
            <div key={item.id} className={`admin-censor admin-message${item.is_read ? ' is-read' : ' is-unread'}`}>
              <div className="admin-censor-info">
                <div className="admin-message-text">{item.message}</div>
                <div className="admin-censor-meta">
                  {item.user ? `${item.user.username}${item.user.email ? ` · ${item.user.email}` : ''}` : 'удалённый пользователь'}
                  {' · '}{formatLastSeen(item.created_at)}
                  {item.context?.build ? ` · сборка ${item.context.build}` : ''}
                </div>
                {item.context?.userAgent && (
                  <div className="admin-censor-meta">{item.context.userAgent}</div>
                )}
                {item.replies?.map((reply) => (
                  <div key={reply.id} className="admin-message-reply">
                    <div className="admin-censor-meta">Ответ разработчика · {formatLastSeen(reply.created_at)}</div>
                    <div className="admin-message-text">{reply.message}</div>
                  </div>
                ))}
                {item.user && (
                  <form className="admin-message-form" onSubmit={(event) => sendReply(event, item)}>
                    <textarea className="field" aria-label={`Ответ пользователю ${item.user.username}`} placeholder="Ответ пользователю" rows={3} maxLength={4000} required
                      value={drafts[item.id] || ''} onChange={(event) => setDrafts((prev) => ({ ...prev, [item.id]: event.target.value }))} />
                    <button type="submit" className="admin-refresh" disabled={busyId !== null || !(drafts[item.id] || '').trim()}>
                      {busyId === item.id ? 'Отправка…' : 'Отправить ответ'}
                    </button>
                  </form>
                )}
              </div>
              {!item.is_read && (
                <div className="admin-censor-actions">
                  <button type="button" className="admin-refresh" disabled={busyId === item.id} onClick={() => markRead(item)}>
                    Прочитано
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </>
  )
}

// Оценки сервиса из настроек («Оценить сервис»): среднее, распределение
// по звёздам и последние оценки с комментариями.
function ServiceRatings({ onSummary }) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get('/feedback/ratings', { skipErrorToast: true, dedupe: false })
      .then((response) => {
        setData(response.data)
        onSummary?.(response.data)
      })
      .catch((error) => console.error('Error loading service ratings:', error))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <Spinner />
  if (!data || data.total === 0) return <div className="admin-empty">Оценок пока нет</div>

  const maxCount = Math.max(...Object.values(data.distribution))

  return (
    <>
      <div className="admin-rating-summary">
        <div className="admin-rating-average">
          <strong>{data.average.toFixed(1)}</strong>
          <span>из 5 · {data.total} оцен.</span>
        </div>
        <div className="admin-rating-bars">
          {[5, 4, 3, 2, 1].map((score) => {
            const count = data.distribution[score] || 0
            return (
              <div key={score} className="admin-rating-bar">
                <span className="admin-rating-bar-label">{score}★</span>
                <span className="admin-rating-bar-track">
                  <span
                    className="admin-rating-bar-fill"
                    style={{ width: maxCount ? `${(count / maxCount) * 100}%` : 0 }}
                  />
                </span>
                <span className="admin-rating-bar-count">{count}</span>
              </div>
            )
          })}
        </div>
      </div>
      <div className="admin-censor-list">
        {data.items.map((item) => (
          <div key={item.id} className="admin-censor admin-message">
            <div className="admin-censor-info">
              <div className="admin-rating-stars" aria-label={`${item.score} из 5`}>
                {'★'.repeat(item.score)}<span>{'★'.repeat(5 - item.score)}</span>
              </div>
              {item.comment && <div className="admin-message-text">{item.comment}</div>}
              <div className="admin-censor-meta">
                {item.user ? `${item.user.username}${item.user.email ? ` · ${item.user.email}` : ''}` : 'удалённый пользователь'}
                {' · '}{formatLastSeen(item.updated_at)}
              </div>
            </div>
          </div>
        ))}
      </div>
    </>
  )
}

function UserCard({ user, nowPlaying, activity }) {
  const [expanded, setExpanded] = useState(false)
  // Засчитанный трек (user_track_plays) и последний включённый (now-playing).
  // Включённый показываем, если он свежее: вернувшийся юзер мог уйти до
  // порога засчитывания, и карточка застряла бы на старом треке.
  const heardAt = Date.parse(user.last_heard?.played_at ?? '')
  // Тот же трек не подменяем: пауза после засчитывания тоже пишет now-playing.
  const heardIsNewer =
    Boolean(user.last_heard) &&
    (!user.last_track ||
      (user.last_heard.title !== user.last_track.title &&
        heardAt > Date.parse(user.last_track.played_at ?? '')))
  const lastTrack = heardIsNewer ? null : user.last_track
  const lastHeard = heardIsNewer ? user.last_heard : null
  const recBucket = user.rec_v2_bucket
  const recBadgeLabel =
    recBucket === 'treatment' ? 'A/B: THUNDER'
      : recBucket === 'control' ? 'A/B: CONTROL'
        : recBucket === 'forced_active' ? 'THUNDER (forced)'
          : recBucket === 'global_active' ? 'THUNDER'
            : recBucket === 'global_shadow' ? 'SHADOW'
              : null
  const recBadgeTone =
    recBucket === 'treatment' || recBucket === 'forced_active' || recBucket === 'global_active'
      ? 'is-thunder'
      : 'is-control'

  return (
    <div className={`admin-user${expanded ? ' is-expanded' : ''}`}>
      <button
        type="button"
        className="admin-user-summary"
        aria-expanded={expanded}
        onClick={() => setExpanded((value) => !value)}
      >
        <span className="admin-user-name">
          {user.is_online && <span className="admin-user-online-dot" role="img" aria-label="онлайн" />}
          <strong>{user.username}</strong>
          {recBadgeLabel && (
            <span className={`admin-user-ab-badge ${recBadgeTone}`} title={`Режим: ${user.rec_v2_mode || '—'} · бакет: ${recBucket}`}>
              {recBadgeLabel}
            </span>
          )}
        </span>
        <span className="admin-user-seen">
          {userStatus(user, activity, nowPlaying)}
        </span>
        <ChevronDown size={16} className="admin-user-chevron" aria-hidden="true" />
      </button>
      <div className="admin-user-facts">
        <span title={user.last_user_agent || undefined}>
          {user.last_device || 'устройство неизвестно'}
        </span>
        {!nowPlaying && (
          <span className="admin-user-last-track">
            {lastTrack
              ? `${lastTrack.title}${lastTrack.artist ? ` — ${lastTrack.artist}` : ''} · ${formatLastSeen(lastTrack.played_at)}`
              : lastHeard
                ? `включал(а): ${lastHeard.title}${lastHeard.artist ? ` — ${lastHeard.artist}` : ''} · ${formatLastSeen(lastHeard.played_at)}, не дослушал(а)`
                : 'ещё ничего не слушал(а)'}
          </span>
        )}
      </div>
      {nowPlaying && <NowPlaying state={nowPlaying} />}
      {expanded && (
        <div className="admin-user-preferences">
          <span>Почта: {user.email}</span>
          {recBucket && <span>Группа рекомендаций: {recBucket} ({user.rec_v2_mode})</span>}
          <span>Регистрация: {formatLastSeen(user.created_at)}</span>
          {user.last_user_agent && <span className="admin-user-ua">{user.last_user_agent}</span>}
          <span>Жанры: {(user.preferred_genres || []).join(', ') || 'не указаны'}</span>
          <span>Артисты: {(user.preferred_artists || []).join(', ') || 'не указаны'}</span>
          <span className="admin-user-detected">
            Определены системой: {user.detected_artists === undefined ? 'загрузка…' : user.detected_artists.join(', ') || 'нет данных'}
          </span>
        </div>
      )}
    </div>
  )
}

function Admin() {
  const { active: screenActive } = useScreen()
  const screenActiveRef = useRef(screenActive)
  screenActiveRef.current = screenActive
  const [stats, setStats] = useState({ users_count: 0, online_users_count: 0, tracks_count: 0, artists_count: 0 })
  const [users, setUsers] = useState([])
  const [usersTotal, setUsersTotal] = useState(0)
  const [loadingMore, setLoadingMore] = useState(false)
  const [tracks, setTracks] = useState([])
  const [loading, setLoading] = useState(true)
  const [tracksLoading, setTracksLoading] = useState(true)
  const [deletingId, setDeletingId] = useState(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [nowPlaying, setNowPlaying] = useState({})
  const [activity, setActivity] = useState({})
  const [userFilter, setUserFilter] = useState('')
  const [openPanels, setOpenPanels] = useState(readOpenPanels)
  const [unreadMessages, setUnreadMessages] = useState(0)
  const [pendingCensor, setPendingCensor] = useState(0)
  const [ratingSummary, setRatingSummary] = useState(null)
  const [modelSummary, setModelSummary] = useState(null)
  const [modelsRefresh, setModelsRefresh] = useState(0)

  const togglePanel = (id) => {
    setOpenPanels((prev) => {
      const next = prev.includes(id) ? prev.filter((panel) => panel !== id) : [...prev, id]
      try {
        localStorage.setItem(OPEN_PANELS_KEY, JSON.stringify(next))
      } catch {
        // Без хранилища раскрытые разделы просто не запомнятся.
      }
      return next
    })
  }

  // Профиль вкуса («Определены системой») — самая дорогая часть панели: на
  // бэке это полдесятка запросов на каждого юзера. Поэтому карточки приходят
  // без него (taste=false) и рисуются сразу, а detected_* догружаются следом
  // одним пакетом и вливаются в уже показанные карточки.
  const loadTaste = async (page) => {
    const ids = page.map((user) => user.id)
    if (ids.length === 0) return
    try {
      const response = await api.get('/users/admin/users/taste', {
        params: { ids: ids.join(',') },
        skipErrorToast: true,
      })
      const profiles = response.data.profiles || {}
      setUsers((prev) => prev.map((user) => (
        profiles[user.id] ? { ...user, ...profiles[user.id] } : user
      )))
    } catch (error) {
      console.error('Error loading taste profiles:', error)
    }
  }

  // Треки грузятся независимо от сводки: 200 карточек не должны держать
  // спиннер над статистикой и профилями.
  const fetchTracks = async () => {
    setTracksLoading(true)
    try {
      const response = await api.get('/tracks/?limit=200')
      setTracks(response.data || [])
    } catch (error) {
      console.error('Error fetching admin tracks:', error)
    } finally {
      setTracksLoading(false)
    }
  }

  const fetchAdminData = async () => {
    try {
      const response = await api.get('/users/admin/dashboard', { params: { taste: false } })
      const page = response.data.users || []
      setStats(response.data)
      setUsers(page)
      setUsersTotal(response.data.users_total ?? page.length)
      setLoading(false)
      loadTaste(page)
    } catch (error) {
      console.error('Error fetching admin data:', error)
      setLoading(false)
    }
  }

  const loadMoreUsers = async () => {
    setLoadingMore(true)
    try {
      const response = await api.get(`/users/admin/users?limit=${USERS_PAGE_SIZE}&offset=${users.length}&taste=false`)
      const page = response.data.users || []
      setUsers((prev) => {
        const seen = new Set(prev.map((user) => user.id))
        return [...prev, ...page.filter((user) => !seen.has(user.id))]
      })
      setUsersTotal(response.data.total ?? users.length)
      loadTaste(page)
    } catch (error) {
      console.error('Error loading more users:', error)
    } finally {
      setLoadingMore(false)
    }
  }

  const fetchNowPlaying = async () => {
    try {
      const response = await api.get('/users/admin/now-playing', { skipErrorToast: true, dedupe: false })
      setNowPlaying(response.data.now_playing || {})
      setActivity(response.data.activity || {})
    } catch (error) {
      console.error('Error fetching now playing:', error)
    }
  }

  useEffect(() => {
    fetchAdminData()
  }, [])

  // Треки грузятся только когда раздел раскрыт впервые.
  const tracksOpen = openPanels.includes('tracks')
  const tracksRequested = useRef(false)
  useEffect(() => {
    if (tracksOpen && !tracksRequested.current) {
      tracksRequested.current = true
      fetchTracks()
    }
  }, [tracksOpen])

  // Отдельный частый опрос: эндпоинт читает только Redis, а перезапрашивать
  // ради него весь дашборд с профилями было бы в разы дороже.
  useEffect(() => {
    fetchNowPlaying()
    const interval = window.setInterval(() => {
      // Экран скрыт под другим вложенным (ScreenStack) — не опрашиваем.
      if (document.visibilityState === 'visible' && screenActiveRef.current) fetchNowPlaying()
    }, NOW_PLAYING_POLL_MS)
    return () => window.clearInterval(interval)
  }, [])

  const listeningCount = useMemo(
    () => Object.values(nowPlaying).filter((state) => state.is_playing).length,
    [nowPlaying],
  )

  const filteredUsers = useMemo(() => {
    const term = userFilter.trim().toLowerCase()
    if (!term) return users
    return users.filter((user) => (
      user.username?.toLowerCase().includes(term) || user.email?.toLowerCase().includes(term)
    ))
  }, [users, userFilter])

  const filteredTracks = useMemo(() => {
    const term = searchTerm.trim().toLowerCase()
    if (!term) return tracks
    return tracks.filter((track) => {
      const title = track.title?.toLowerCase() || ''
      const artist = track.artist?.toLowerCase() || ''
      return title.includes(term) || artist.includes(term)
    })
  }, [tracks, searchTerm])

  const handleDelete = async (trackId) => {
    if (!trackId) return
    const confirmed = window.confirm('Удалить трек? Это действие нельзя отменить.')
    if (!confirmed) return
    setDeletingId(trackId)
    try {
      await api.delete(`/tracks/${trackId}`)
      setTracks((prev) => prev.filter((track) => track.id !== trackId))
      toast.success('Трек удалён')
    } catch (error) {
      console.error('Error deleting track:', error)
    } finally {
      setDeletingId(null)
    }
  }

  if (loading) {
    return (
      <Spinner page />
    )
  }

  return (
    <div className="page-container admin-page">
      <div className="admin-header">
        <div>
          <h1 className="admin-title">Админ панель</h1>
          <div className="admin-subtitle">Сводка по сервису</div>
        </div>
        <button type="button" className="admin-refresh" onClick={() => {
          fetchAdminData()
          fetchNowPlaying()
          setModelsRefresh((value) => value + 1)
          if (tracksRequested.current) fetchTracks()
        }}>
          Обновить
        </button>
      </div>

      <div className="admin-stats">
        {[
          ['Пользователи', stats.users_count],
          ['Сейчас онлайн', stats.online_users_count],
          ['Сейчас слушают', listeningCount],
          ['Треки', stats.tracks_count],
          ['Артисты', stats.artists_count],
        ].map(([label, value]) => <div className="admin-stat" key={label}><strong>{value}</strong><span>{label}</span></div>)}
      </div>

      <AdminPanel
        title="Пользователи"
        subtitle="По последнему входу — кто в сети, те выше"
        badge={usersTotal}
        open={openPanels.includes('users')}
        onToggle={() => togglePanel('users')}
      >
        <input
          type="search"
          className="admin-search-input admin-panel-search"
          placeholder="Имя или почта"
          aria-label="Найти пользователя"
          value={userFilter}
          onChange={(e) => setUserFilter(e.target.value)}
        />
        {filteredUsers.length === 0 ? (
          <div className="admin-empty">Среди загруженных никого не нашлось</div>
        ) : (
          <div className="admin-users">
            {filteredUsers.map((user) => (
              <UserCard
                key={user.id}
                user={user}
                nowPlaying={nowPlaying[user.id]}
                activity={activity[user.id]}
              />
            ))}
          </div>
        )}
        {users.length < usersTotal && (
          <button
            type="button"
            className="admin-load-more"
            onClick={loadMoreUsers}
            disabled={loadingMore}
          >
            {loadingMore ? 'Загрузка...' : `Показать ещё (${usersTotal - users.length})`}
          </button>
        )}
      </AdminPanel>

      <AdminPanel
        title="Метрики моделей"
        subtitle="Офлайн-качество, статус весов и онлайн-исходы потока"
        badge={modelSummary?.total_visible != null ? `${modelSummary.total_visible}` : null}
        open={openPanels.includes('models')}
        onToggle={() => togglePanel('models')}
      >
        <ModelMetrics refreshSignal={modelsRefresh} onSummary={setModelSummary} />
      </AdminPanel>

      <AdminPanel
        title="Сообщения"
        subtitle="Из «Связь с разработчиком» в настройках"
        badge={unreadMessages}
        accent
        open={openPanels.includes('messages')}
        onToggle={() => togglePanel('messages')}
      >
        <DeveloperMessages onCount={setUnreadMessages} />
      </AdminPanel>

      <AdminPanel
        title="Оценки"
        subtitle="Довольство сервисом из «Оценить сервис» в настройках"
        badge={ratingSummary?.average != null ? `${ratingSummary.average.toFixed(1)}★` : null}
        open={openPanels.includes('ratings')}
        onToggle={() => togglePanel('ratings')}
      >
        <ServiceRatings onSummary={setRatingSummary} />
      </AdminPanel>

      <AdminPanel
        title="Цензура"
        subtitle="Треки, зацензуренные по закону РФ, и их оригиналы на SoundCloud"
        badge={pendingCensor}
        accent
        open={openPanels.includes('censor')}
        onToggle={() => togglePanel('censor')}
      >
        <CensorOverrides onCount={setPendingCensor} />
      </AdminPanel>

      <AdminPanel
        title="Треки"
        subtitle="200 самых прослушиваемых"
        open={tracksOpen}
        onToggle={() => togglePanel('tracks')}
      >
        <input
          type="search"
          className="admin-search-input admin-panel-search"
          placeholder="Поиск по названию или артисту"
          aria-label="Найти трек"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
        {tracksLoading ? (
          <Spinner />
        ) : filteredTracks.length === 0 ? (
          <div className="admin-empty">Треки не найдены</div>
        ) : (
          <div className="admin-tracks">
            {filteredTracks.map((track) => (
              <div key={track.id} className="admin-track">
                <img
                  src={resolveCoverUrl(track.cover_url, 'thumb') || defaultCover}
                  alt={track.title}
                  className="admin-track-cover"
                  loading="lazy"
                  decoding="async"
                  onError={handleCoverError}
                />
                <div className="admin-track-info">
                  <div className="admin-track-title">{track.title}</div>
                  <div className="admin-track-artist">{track.artist}</div>
                </div>
                <button
                  type="button"
                  className="admin-delete"
                  onClick={() => handleDelete(track.id)}
                  disabled={deletingId === track.id}
                >
                  {deletingId === track.id ? 'Удаление...' : 'Удалить'}
                </button>
              </div>
            ))}
          </div>
        )}
      </AdminPanel>
    </div>
  )
}

export default Admin
