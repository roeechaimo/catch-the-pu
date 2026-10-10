import { useEffect, useRef } from 'react'
import { DogGlyph } from './DogGlyph'

export const DOG_WALK_MS = 2400

export function DogAnimation({ onDone }: { onDone: () => void }) {
  const ref = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return

    let done = false
    const handle = () => {
      if (done) return
      done = true
      onDone()
    }

    el.addEventListener('animationend', handle, { once: true })
    const fallback = setTimeout(handle, DOG_WALK_MS + 120)

    return () => {
      el.removeEventListener('animationend', handle)
      clearTimeout(fallback)
    }
  }, [onDone])

  return (
    <div
      ref={ref}
      data-testid="dog-animation"
      className="pointer-events-none absolute inset-x-0 bottom-[18%] flex justify-center animate-dog-walk"
      style={{ willChange: 'transform' }}
    >
      <DogGlyph size={140} />
    </div>
  )
}
