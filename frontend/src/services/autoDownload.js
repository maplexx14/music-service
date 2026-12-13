import { useUiSettingsStore } from '../store/uiSettingsStore'
import { useAuthStore } from '../store/authStore'
import { usePlayerStore } from '../store/playerStore'
import { downloadTrack, getOfflineOwner, offlineTrackKey, useOfflineTracks } from './offlineTracks'
import { onlineTrackUrl } from './trackSource'
import { isOffline } from './connectivity'
import { createAutoDownloader } from './autoDownloadCore'

const autoDownloader = createAutoDownloader({
  isEnabled: () => useUiSettingsStore.getState().autoDownload,
  canDownload: () => {
    if (!useAuthStore.getState().isAuthenticated) return false
    if (isOffline()) return false
    if (!useOfflineTracks.getState().ready || !getOfflineOwner()) return false
    if (typeof navigator === 'undefined' || !navigator.serviceWorker?.controller) return false
    return typeof caches !== 'undefined'
  },
  getToken: () => useAuthStore.getState().token,
  getTrackKey: offlineTrackKey,
  hasDownloadUrl: (track) => Boolean(onlineTrackUrl(track)),
  isSaved: (key) => useOfflineTracks.getState().tracks.some((entry) => entry.key === key),
  isJobActive: (key) => Boolean(useOfflineTracks.getState().jobs[key]),
  download: (track, token, signal) => downloadTrack(track, token, { signal }),
})

if (typeof window !== 'undefined') {
  useUiSettingsStore.subscribe((state, prev) => {
    if (prev.autoDownload && !state.autoDownload) autoDownloader.cancelAll()
  })
  usePlayerStore.subscribe((state, prev) => {
    if (state.currentTrack?.id !== prev.currentTrack?.id) autoDownloader.onTrackChanged()
  })
  useOfflineTracks.subscribe((state, prev) => {
    if (state.userId !== prev.userId) autoDownloader.reset()
    else if (state.tracks.length < prev.tracks.length) autoDownloader.onTracksFreed()
  })
}

export function maybeAutoDownload(payload) {
  autoDownloader.maybeSchedule(payload)
}
