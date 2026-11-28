import { useEffect, useRef } from 'react'
import type { PieceCoord } from '../store/level-config'
import { DogGlyph } from './DogGlyph'
import styles from './DogAnimation.module.css'

const ENTER_MS = 1_100
const WALK_MS = 135
const SQUAT_MS = 185
const EXIT_MS = 520

type TimedFrame = Keyframe & { at: number }

function timedKeyframes(frames: TimedFrame[], duration: number): Keyframe[] {
  return frames.map(({ at, ...frame }) => ({ ...frame, offset: at / duration }))
}

function buildDogPath(pieces: readonly PieceCoord[]) {
  const start = { x: -0.35, y: pieces[0]?.y ?? 0.5 }
  const last = pieces.at(-1) ?? start
  const travel: TimedFrame[] = [{ at: 0, transform: position(start) }]
  const pose: TimedFrame[] = []
  const drops: number[] = []
  let cursor = 0
  let previous: Pick<PieceCoord, 'x' | 'y'> = start
  let facing = 1

  function position({ x, y }: Pick<PieceCoord, 'x' | 'y'>) {
    return `translate(${x * 100}%, ${y * 100}%)`
  }

  function setPose(at: number, motion = '') {
    pose.push({ at, transform: `scaleX(${facing}) ${motion}`.trim() })
  }

  function walkTo(next: Pick<PieceCoord, 'x' | 'y'>, duration: number) {
    facing = Math.sign(next.x - previous.x) || facing
    setPose(cursor)
    const steps = Math.max(1, Math.round(duration / 185))

    for (let step = 0; step < steps; step += 1) {
      setPose(cursor + (step + 0.4) * duration / steps, 'translateY(-4px) rotate(-3deg)')
      setPose(cursor + (step + 1) * duration / steps)
    }

    cursor += duration
    travel.push({ at: cursor, transform: position(next) })
    previous = next
  }

  pieces.forEach((piece, index) => {
    walkTo(piece, index === 0 ? ENTER_MS : WALK_MS)
    const drop = cursor + 85
    drops.push(drop)
    setPose(drop, 'translateY(5px) rotate(10deg) scaleY(0.84)')
    setPose(drop + 25, 'translateY(5px) rotate(10deg) scaleY(0.84)')

    cursor += SQUAT_MS
    setPose(cursor)
    travel.push({ at: cursor, transform: position(piece) })
  })

  walkTo({ x: 1.35, y: last.y }, EXIT_MS)

  return {
    travel: timedKeyframes(travel, cursor),
    pose: timedKeyframes(pose, cursor),
    drops,
    duration: cursor,
  }
}

export function DogAnimation({ pieces, onDrop, onDone }: {
  pieces: readonly PieceCoord[]
  onDrop: (count: number) => void
  onDone: () => void
}) {
  const pathRef = useRef<HTMLDivElement>(null)
  const poseRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const path = pathRef.current
    const pose = poseRef.current
    if (!path || !pose) return

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reducedMotion || pieces.length === 0 || typeof path.animate !== 'function') {
      const timer = window.setTimeout(() => {
        onDrop(pieces.length)
        onDone()
      }, 0)
      return () => window.clearTimeout(timer)
    }

    const timeline = buildDogPath(pieces)
    const options: KeyframeAnimationOptions = { duration: timeline.duration, fill: 'both' }
    const animations = [path.animate(timeline.travel, options), pose.animate(timeline.pose, options)]

    // Leaving the intro cancels the browser animations and all pending drops.
    for (const animation of animations) void animation.finished.catch(() => {})

    const dropTimers = timeline.drops.map((at, index) => window.setTimeout(() => {
      onDrop(index + 1)
    }, at))
    const doneTimer = window.setTimeout(onDone, timeline.duration)

    return () => {
      for (const animation of animations) animation.cancel()
      for (const timer of dropTimers) window.clearTimeout(timer)
      window.clearTimeout(doneTimer)
    }
  }, [pieces, onDrop, onDone])

  return (
    <div ref={pathRef} className={styles.path} data-testid="dog-animation">
      <div ref={poseRef} className={styles.pose}>
        <DogGlyph size={104} />
      </div>
    </div>
  )
}
