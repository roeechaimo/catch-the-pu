import { useEffect, useRef } from 'react'
import { DogGlyph } from './DogGlyph'

export const DOG_WALK_MS = 2400
export const DOG_POOP_MS = 400

export function DogAnimation({ onDone }: { onDone: () => void }) {
  const walkRef = useRef<HTMLDivElement | null>(null)
  const poopRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const walkEl = walkRef.current
    const poopEl = poopRef.current
    if (!walkEl || !poopEl) return

    let done = false
    const finish = () => {
      if (done) return
      done = true
      walkEl.style.willChange = 'auto'
      poopEl.style.willChange = 'auto'
      onDone()
    }

    const onWalkEnd = () => {
      walkEl.style.willChange = 'auto'
      walkEl.classList.remove('animate-dog-walk')
      poopEl.classList.add('animate-dog-poop')
    }

    const onPoopEnd = () => {
      poopEl.style.willChange = 'auto'
      finish()
    }

    walkEl.addEventListener('animationend', onWalkEnd, { once: true })
    poopEl.addEventListener('animationend', onPoopEnd, { once: true })
    const fallback = setTimeout(finish, DOG_WALK_MS + DOG_POOP_MS + 160)

    return () => {
      walkEl.removeEventListener('animationend', onWalkEnd)
      poopEl.removeEventListener('animationend', onPoopEnd)
      clearTimeout(fallback)
    }
  }, [onDone])

  return (
    <div
      ref={walkRef}
      data-testid="dog-animation"
      className="pointer-events-none absolute inset-x-0 bottom-[18%] flex justify-center animate-dog-walk"
      style={{ willChange: 'transform' }}
    >
      <div ref={poopRef} data-testid="dog-poop" style={{ willChange: 'transform' }}>
        <DogGlyph size={140} />
      </div>
    </div>
  )
}
