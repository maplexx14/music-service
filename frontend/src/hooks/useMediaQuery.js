import { useCallback, useSyncExternalStore } from 'react'

export const COMPACT_LAYOUT_QUERY = '(max-width: 768px), (pointer: coarse) and (orientation: landscape) and (max-height: 500px)'

export function useMediaQuery(query) {
  const subscribe = useCallback((onChange) => {
    const media = window.matchMedia(query)
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [query])
  return useSyncExternalStore(subscribe, () => window.matchMedia(query).matches, () => false)
}

export function useCompactLayout() {
  return useMediaQuery(COMPACT_LAYOUT_QUERY)
}
