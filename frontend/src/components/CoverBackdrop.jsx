import { useEffect, useMemo } from 'react'
import { resolveCoverUrl } from '../utils/media'
import { useCoverTint } from '../hooks/useThemeColor'
import { heroImageStyle, useHeroCover } from '../hooks/useHeroCover'
import { useScreen } from '../hooks/useScreen'

// Стили CoverBackdrop в Artist.css совмещают приглушённый цвет обложки и
// изображение с плавным затемнением. Плейлисты используют обложку в шапке
// при любом размере исходного изображения.
export function useCoverBackdrop(coverUrl, { forceHero = false } = {}) {
  const thumb = resolveCoverUrl(coverUrl, 'thumb')
  const tint = useCoverTint(thumb)
  const heroUrl = resolveCoverUrl(coverUrl, 'hero')
  const heroInfo = useHeroCover(heroUrl, { guessOnChange: true })
  const hero = useMemo(() => {
    const cover = heroInfo ?? (forceHero && heroUrl ? { url: heroUrl } : null)
    return cover ? { ...cover, thumb } : null
  }, [forceHero, heroInfo, heroUrl, thumb])
  return { tint, hero }
}

// art — своя картинка во весь верх вместо обложки (сердце «Понравившихся»
// без обложки); у страницы тогда тоже has-cover-hero.
// iOS в PWA сама темнит зону под часами по theme-color, а у приложения он
// почти чёрный — над обложкой во весь верх выходила тёмная полоса. Пока
// страница на экране, статус-бар в цвет её шапки; уходим — возвращаем.
function useHeaderThemeColor(color) {
  const { active } = useScreen()
  useEffect(() => {
    if (!active || !color) return undefined
    const meta = document.querySelector('meta[name="theme-color"]')
    if (!meta) return undefined
    const previous = meta.getAttribute('content')
    meta.setAttribute('content', color)
    return () => meta.setAttribute('content', previous)
  }, [active, color])
}

function CoverBackdrop({ tint, hero, art, zoomOut = false }) {
  useHeaderThemeColor(hero || art ? tint : null)
  return (
    <div className="cover-backdrop" aria-hidden="true">
      {/* Новый цвет проявляется слоем поверх нейтрального (opacity ведёт
          композитор), а не transition background-color по всей странице. */}
      {tint && <div key={tint} className="cover-backdrop-tint" style={{ backgroundColor: tint }} />}
      {art ? (
        <div className="cover-backdrop-hero">{art}</div>
      ) : hero && (
        <div
          className={`cover-backdrop-hero${zoomOut ? ' cover-backdrop-hero--zoomed-out' : ''}`}
          style={zoomOut ? { '--cover-photo-background': `url("${hero.thumb || hero.url}")` } : undefined}
        >
          <img
            key={zoomOut ? `zoomed-out:${hero.url}` : hero.url}
            className="cover-backdrop-hero-img"
            src={hero.url}
            style={zoomOut ? undefined : heroImageStyle(hero)}
            alt=""
            data-no-fade=""
            decoding="async"
            draggable={false}
            onLoad={zoomOut ? ({ currentTarget: image }) => {
              if (image.naturalHeight) {
                image.style.setProperty('--cover-photo-aspect', String(image.naturalWidth / image.naturalHeight))
              }
            } : undefined}
            onError={({ currentTarget: image }) => {
              if (hero.thumb && hero.thumb !== image.getAttribute('src')) image.src = hero.thumb
              else image.hidden = true
            }}
          />
        </div>
      )}
    </div>
  )
}

export default CoverBackdrop
