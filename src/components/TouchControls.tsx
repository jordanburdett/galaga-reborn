import { useEffect, useRef } from 'react'
import { isTouchDevice } from '../utils/device.ts'

interface TouchControlsProps {
  onDelta: (dx: number) => void
  onFire: () => void
}

/**
 * Mobile touch controls: delta-based drag for movement, large fire button.
 * Only rendered on touch devices.
 */
export function TouchControls({ onDelta, onFire }: TouchControlsProps) {
  if (!isTouchDevice()) return null

  return <TouchControlsInner onDelta={onDelta} onFire={onFire} />
}

function TouchControlsInner({ onDelta, onFire }: TouchControlsProps) {
  const dragAreaRef = useRef<HTMLDivElement>(null)
  const touchStartXRef = useRef<number>(0)
  const activeTouchIdRef = useRef<number | null>(null)

  useEffect(() => {
    const el = dragAreaRef.current
    if (!el) return

    const handleTouchStart = (e: TouchEvent) => {
      if (activeTouchIdRef.current !== null) return
      const touch = e.changedTouches[0]
      activeTouchIdRef.current = touch.identifier
      touchStartXRef.current = touch.clientX
    }

    const handleTouchMove = (e: TouchEvent) => {
      e.preventDefault()
      for (let i = 0; i < e.changedTouches.length; i++) {
        const touch = e.changedTouches[i]
        if (touch.identifier !== activeTouchIdRef.current) continue
        const delta = touch.clientX - touchStartXRef.current
        touchStartXRef.current = touch.clientX
        onDelta(delta * 0.8)
      }
    }

    const handleTouchEnd = (e: TouchEvent) => {
      for (let i = 0; i < e.changedTouches.length; i++) {
        if (e.changedTouches[i].identifier === activeTouchIdRef.current) {
          activeTouchIdRef.current = null
        }
      }
    }

    el.addEventListener('touchstart', handleTouchStart, { passive: true })
    el.addEventListener('touchmove', handleTouchMove, { passive: false })
    el.addEventListener('touchend', handleTouchEnd, { passive: true })
    el.addEventListener('touchcancel', handleTouchEnd, { passive: true })

    return () => {
      el.removeEventListener('touchstart', handleTouchStart)
      el.removeEventListener('touchmove', handleTouchMove)
      el.removeEventListener('touchend', handleTouchEnd)
      el.removeEventListener('touchcancel', handleTouchEnd)
    }
  }, [onDelta])

  return (
    <div className="touch-controls" aria-hidden="true">
      {/* Full-width drag area */}
      <div
        ref={dragAreaRef}
        className="touch-controls__drag-area"
      />
      {/* Fire button — bottom right, min 56×56px */}
      <button
        className="touch-controls__fire-btn"
        onTouchStart={(e) => {
          e.preventDefault()
          onFire()
        }}
        aria-label="Fire"
        tabIndex={-1}
      >
        FIRE
      </button>
    </div>
  )
}
