'use client'

import type { PointerEvent } from 'react'
import type { Zoom } from './scene'

interface Props {
  duration: number
  time: number
  trim: { start: number; end: number }
  zooms: Zoom[]
  selected?: number
  pps: number
  onSeek: (time: number) => void
  onTrim: (trim: { start: number; end: number }) => void
  onZoom: (id: number, patch: Partial<Zoom>) => void
  onSelect: (id?: number) => void
  onAdd: (at: number) => void
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

function drag(event: PointerEvent, move: (dx: number) => void) {
  event.preventDefault()
  event.stopPropagation()
  const origin = event.clientX
  const onMove = (next: globalThis.PointerEvent) => move(next.clientX - origin)
  const onUp = () => {
    window.removeEventListener('pointermove', onMove)
    window.removeEventListener('pointerup', onUp)
  }
  window.addEventListener('pointermove', onMove)
  window.addEventListener('pointerup', onUp)
}

export function Timeline({ duration, time, trim, zooms, selected, pps, onSeek, onTrim, onZoom, onSelect, onAdd }: Props) {
  const step = pps >= 80 ? 1 : pps >= 30 ? 2 : pps >= 15 ? 5 : 10
  const ticks = Array.from({ length: Math.floor(duration / step) + 1 }, (_, index) => index * step)

  function scrub(event: PointerEvent<HTMLDivElement>) {
    const box = event.currentTarget.getBoundingClientRect()
    const x0 = event.clientX
    const at = (x: number) => onSeek(clamp((x - box.left) / pps, 0, duration))
    at(x0)
    drag(event, (dx) => at(x0 + dx))
  }

  return (
    <div className="tl-scroll">
      <div className="tl-inner" style={{ width: duration * pps }}>
        <div className="tl-ruler" onPointerDown={scrub}>
          {ticks.map((tick) => <span key={tick} style={{ left: tick * pps }}>{Math.floor(tick / 60)}:{String(tick % 60).padStart(2, '0')}</span>)}
        </div>
        <div className="tl-track">
          <span className="tl-label">Video</span>
          <div className="tl-dim" style={{ left: 0, width: trim.start * pps }} />
          <div className="tl-dim" style={{ left: trim.end * pps, right: 0 }} />
          <div className="tl-clip" style={{ left: trim.start * pps, width: (trim.end - trim.start) * pps }}>
            <i className="tl-handle" style={{ left: 0 }} aria-label="Trim start" onPointerDown={(e) => { const s = trim.start; drag(e, (dx) => onTrim({ ...trim, start: clamp(s + dx / pps, 0, trim.end - 0.3) })) }} />
            <i className="tl-handle" style={{ right: 0 }} aria-label="Trim end" onPointerDown={(e) => { const s = trim.end; drag(e, (dx) => onTrim({ ...trim, end: clamp(s + dx / pps, trim.start + 0.3, duration) })) }} />
          </div>
        </div>
        <div className="tl-track" onDoubleClick={(e) => { if (e.target === e.currentTarget) onAdd((e.clientX - e.currentTarget.getBoundingClientRect().left) / pps) }}>
          <span className="tl-label">Zoom (double-click to add)</span>
          {zooms.map((zoom) => (
            <div key={zoom.id} className="tl-zoom" aria-current={zoom.id === selected} style={{ left: zoom.start * pps, width: Math.max(12, (zoom.end - zoom.start) * pps) }}
              onPointerDown={(e) => { onSelect(zoom.id); const length = zoom.end - zoom.start; const s = zoom.start; drag(e, (dx) => { const start = clamp(s + dx / pps, 0, duration - length); onZoom(zoom.id, { start, end: start + length }) }) }}>
              {zoom.scale.toFixed(1)}x
              <i className="tl-handle" style={{ right: 0 }} aria-label="Resize zoom" onPointerDown={(e) => { const s = zoom.end; drag(e, (dx) => onZoom(zoom.id, { end: clamp(s + dx / pps, zoom.start + 0.5, duration) })) }} />
            </div>
          ))}
        </div>
        <div className="tl-head" style={{ left: time * pps }} />
      </div>
    </div>
  )
}