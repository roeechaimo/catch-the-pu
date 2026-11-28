import { useEffect, useRef } from 'react'
import type { PieceCoord } from '../store/level-config'
import { DogGlyph } from './DogGlyph'

export const DOG_ENTER_MS = 420
export const DOG_DROP_STEP_MS = 108
const DOG_EXIT_MS = 420

export function DogAnimation({ pieces, onDone }: {
  pieces: readonly PieceCoord[]
  onDone: () => void
}) {
  const pathRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const path = pathRef.current
    if (!path) return

    const duration = DOG_ENTER_MS + Math.max(0, pieces.length - 1) * DOG_DROP_STEP_MS + DOG_EXIT_MS
    const first = pieces[0]
    const last = pieces.at(-1)
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const animation = !reducedMotion && first && last && typeof path.animate === 'function'
      ? path.animate([
        { transform: `translate(-20%, ${first.y * 100}%)`, offset: 0 },
        ...pieces.map((piece, index) => ({
          transform: `translate(${piece.x * 100}%, ${piece.y * 100}%)`,
          offset: (DOG_ENTER_MS + index * DOG_DROP_STEP_MS) / duration,
        })),
        { transform: `translate(120%, ${last.y * 100}%)`, offset: 1 },
      ], { duration, fill: 'both' })
      : null
    // Cancellation is expected when the player leaves the intro early.
    void animation?.finished.catch(() => {})
    const timer = window.setTimeout(onDone, reducedMotion ? 0 : duration)

    return () => {
      animation?.cancel()
      window.clearTimeout(timer)
    }
  }, [pieces, onDone])

  return (
    <div ref={pathRef} className="dog-path" data-testid="dog-animation">
      <DogGlyph size={104} />
    </div>
  )
}
