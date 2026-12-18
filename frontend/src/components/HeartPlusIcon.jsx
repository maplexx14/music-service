import { Check, Heart, Plus } from '@/components/icons'

/** Иконка «Добавить плейлист в любимые»: сердце с бейджем «+» или «✓». */
function HeartPlusIcon({ size = 20, filled = false }) {
  return (
    <span className="heart-plus-icon" style={{ width: size, height: size }}>
      <Heart size={size} filled={filled} />
      <span className={`heart-plus-badge${filled ? ' is-done' : ''}`} aria-hidden="true">
        {filled ? <Check size={9} strokeWidth={3} /> : <Plus size={9} strokeWidth={3} />}
      </span>
    </span>
  )
}

export default HeartPlusIcon
