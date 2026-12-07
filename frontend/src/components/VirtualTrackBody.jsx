import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useVirtualizer } from '@tanstack/react-virtual'
import { useScreen } from '../hooks/useScreen'

// Keep native table semantics and use the screen's existing scroll container.
export default function VirtualTrackBody({ tracks, children, columns = 6, as: Root = 'tbody', className }) {
  const body = useRef(null)
  const { scrollerRef, active } = useScreen()
  const [margin, setMargin] = useState(0)
  const [scrollElement, setScrollElement] = useState(null)
  useEffect(() => { setScrollElement(scrollerRef?.current || null) }, [scrollerRef, active])
  const enabled = tracks.length > 50 && Boolean(scrollerRef)
  const virtual = useVirtualizer({
    count: tracks.length,
    getScrollElement: () => scrollElement,
    estimateSize: () => 72,
    getItemKey: index => tracks[index].id,
    overscan: 6,
    scrollMargin: margin,
    enabled: enabled && Boolean(scrollElement),
  })
  useLayoutEffect(() => {
    if (!enabled || !active) return undefined
    const element = scrollElement
    const update = () => {
      if (element && body.current) setMargin(body.current.getBoundingClientRect().top - element.getBoundingClientRect().top + element.scrollTop)
    }
    update()
    const observer = new ResizeObserver(update)
    if (element) observer.observe(element)
    // Headers can change height when artwork and fonts finish loading.
    if (body.current?.parentElement?.parentElement) observer.observe(body.current.parentElement.parentElement)
    return () => observer.disconnect()
  }, [enabled, active, scrollElement])
  const items = virtual.getVirtualItems()
  const before = items.length ? Math.max(0, items[0].start - margin) : 0
  const after = items.length ? Math.max(0, virtual.getTotalSize() - (items.at(-1).end - margin)) : virtual.getTotalSize() || tracks.length * 72
  const spacer = height => Root === 'tbody'
    ? <tr aria-hidden="true" className="virtual-track-spacer"><td colSpan={columns} style={{ height, padding: 0, border: 0 }} /></tr>
    : <div aria-hidden="true" style={{ height }} />
  return <Root ref={body} className={className}>
    {enabled ? <>
      {spacer(before)}
      {items.map(item => children(tracks[item.index], item.index, virtual.measureElement))}
      {spacer(after)}
    </> : tracks.map((track, index) => children(track, index))}
  </Root>
}
