import { useLocation } from 'react-router-dom'
import { Pause, Play } from '@/components/icons'
import { usePlayerStore } from '../store/playerStore'

function ownsQueue({ currentTrack, playContext, queuePager }, { kind, playlistId }, pathname) {
  if (!currentTrack || !playContext) return false
  if (playContext.playlistId) return playContext.playlistId === playlistId

  // Older snapshots identify the playlist by its route. Links share one route.
  if (playContext.kind !== kind || playContext.path !== pathname) return false
  return !playlistId.startsWith('link:') || playlistId === `link:${queuePager?.params?.url}`
}

export default function PlaylistPlayButton({ tracks, playOptions, getQueuePager, source = null }) {
  const { pathname } = useLocation()
  const isCurrentPlaylist = (state) => ownsQueue(state, playOptions.context, pathname)
  const playing = usePlayerStore((state) => isCurrentPlaylist(state) ? state.isPlaying : null)
  const label = playing ? 'Пауза' : 'Воспроизвести'

  const handleClick = () => {
    const state = usePlayerStore.getState()
    if (isCurrentPlaylist(state)) {
      state.togglePlayPause('playlist')
    } else if (state.isShuffle) {
      state.shufflePlaylist(tracks, source, getQueuePager?.(), playOptions)
    } else {
      state.playPlaylist(tracks, 0, source, getQueuePager?.(), playOptions)
    }
  }

  return (
    <button
      type="button"
      className="btn btn--primary btn--lg play-button-large round-actions__play"
      onClick={handleClick}
      disabled={playing === null && !tracks?.length}
      aria-label={label}
    >
      {playing ? <Pause size={24} /> : <Play size={24} />}
      <span className="round-actions__label">{label}</span>
    </button>
  )
}
