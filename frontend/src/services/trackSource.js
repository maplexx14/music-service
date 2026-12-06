import { API_URL, SERVER_URL } from '../config'
import { isUuid } from '../utils/identifiers'

export function onlineTrackUrl(track) {
  if (!track) return undefined
  if (isUuid(track.id)) {
    const prefix = { soulseek: '/soulseek/stream/', ytmusic: '/ytdlp/stream/' }[track.source]
    if (prefix && track.external_id) return `${API_URL}${prefix}${track.external_id}`
    return `${API_URL}/tracks/${track.id}/stream`
  }
  if (track.stream_url) return track.stream_url
  if (track.id) return `${API_URL}/tracks/${track.id}/stream`
  if (track.file_path?.startsWith('http')) return track.file_path
  if (track.file_path) return `${SERVER_URL}${track.file_path.startsWith('/') ? '' : '/'}${track.file_path}`
  return undefined
}

export function retryTrackUrl(source, useOriginalFormat) {
  const url = new URL(source)
  const api = new URL(API_URL, window.location.href)
  if (url.origin !== api.origin || !url.pathname.startsWith(api.pathname.replace(/\/$/, '') + '/')) {
    return source
  }

  if (useOriginalFormat) {
    if (url.searchParams.get('fmt') === 'adts') url.searchParams.delete('fmt')
    if (url.searchParams.get('quality') === 'low') url.searchParams.delete('quality')
  }
  url.searchParams.set('_media_retry', String(Date.now()))
  return url.href
}
