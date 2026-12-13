import defaultCover from '../assets/default-cover.webp'
import { handleCoverError, resolveCoverUrl } from '../utils/media'
import { getPlaylistCoverImages } from '../utils/playlistCover'
import './PlaylistCover.css'

function PlaylistCover({
  playlist,
  className = '',
  alt = '',
  thumb = false,
  loading = 'lazy',
  decoding = 'async',
}) {
  const images = getPlaylistCoverImages(playlist)

  if (images.length === 0) {
    return (
      <img
        src={defaultCover}
        alt={alt}
        className={className}
        loading={loading}
        decoding={decoding}
        onError={handleCoverError}
      />
    )
  }

  if (images.length === 1) {
    return (
      <img
        src={resolveCoverUrl(images[0], thumb ? 'thumb' : false) || defaultCover}
        alt={alt}
        className={className}
        loading={loading}
        decoding={decoding}
        onError={handleCoverError}
      />
    )
  }

  return (
    <span
      className={`playlist-cover-collage playlist-cover-collage--${images.length} ${className}`.trim()}
      role={alt ? 'img' : undefined}
      aria-label={alt || undefined}
      aria-hidden={alt ? undefined : true}
    >
      {images.map((url, index) => (
        <img
          key={`${url}-${index}`}
          src={resolveCoverUrl(url, 'thumb') || defaultCover}
          alt=""
          className="playlist-cover-tile"
          loading={loading}
          decoding={decoding}
          onError={handleCoverError}
        />
      ))}
    </span>
  )
}

export default PlaylistCover
