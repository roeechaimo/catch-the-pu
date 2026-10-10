import { useEffect, useRef } from 'react'
import { ClockGlyph } from '../components/ClockGlyph'
import { OutcomeGlyph } from '../components/OutcomeGlyph'
import { TrashCan } from '../components/TrashCan'
import { FAILURE_TITLE, SUCCESS_TITLE } from '../copy'
import { useGameFlow, useGameFlowDispatch } from '../store/game-flow-context'

export const POST_LEVEL_AUTO_ADVANCE_MS = 3000

export function PostLevelScreen() {
  const dispatch = useGameFlowDispatch()
  const outcome = useGameFlow((s) => s.lastOutcome)
  const snapshot = useGameFlow((s) => s.round?.resultSnapshot ?? null)

  const variant: 'success' | 'failure' = outcome === 'success' ? 'success' : 'failure'
  const title = variant === 'success' ? SUCCESS_TITLE : FAILURE_TITLE
  const seconds = Math.ceil((snapshot?.remainingMs ?? 0) / 1000)
  const collected = snapshot?.collectedCount ?? 0

  const startedRef = useRef(false)

  useEffect(() => {
    if (startedRef.current) return
    startedRef.current = true
    const timer = setTimeout(() => {
      dispatch({ type: 'RESULT_ACK' })
    }, POST_LEVEL_AUTO_ADVANCE_MS)
    return () => clearTimeout(timer)
  }, [dispatch])

  return (
    <main
      data-testid="post-level-screen"
      className="flex h-dvh flex-col items-center justify-center gap-6 p-6"
    >
      <h1
        data-testid="post-level-title"
        className={`text-4xl font-extrabold ${
          variant === 'success' ? 'text-emerald-600' : 'text-red-600'
        }`}
      >
        {title}
      </h1>

      <div data-testid="post-level-clock-row" className="flex items-center gap-2">
        <ClockGlyph size={40} />
        <span
          data-testid="post-level-seconds"
          className="text-2xl font-bold tabular-nums text-stone-800"
        >
          {seconds}
        </span>
        <OutcomeGlyph outcome={variant} size={36} />
      </div>

      <div
        data-testid="post-level-collected"
        className="text-xl font-semibold text-stone-700"
      >
        {collected}
      </div>

      <TrashCan count={collected} size={80} />
    </main>
  )
}
