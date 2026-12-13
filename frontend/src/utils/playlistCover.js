export function getPlaylistCoverImages(playlist, limit = 4) {
  if (!playlist) return []
  const custom = typeof playlist.cover_url === 'string' ? playlist.cover_url.trim() : ''
  if (custom) return [custom]

  const result = []
  const seen = new Set()
  const add = (value) => {
    if (result.length >= limit) return
    const url = typeof value === 'string' ? value.trim() : ''
    if (!url || seen.has(url)) return
    seen.add(url)
    result.push(url)
  }

  if (Array.isArray(playlist.cover_urls)) {
    for (const url of playlist.cover_urls) add(url)
  }
  if (result.length === 0 && Array.isArray(playlist.tracks)) {
    for (const track of playlist.tracks) add(track?.cover_url)
  }
  return result
}
