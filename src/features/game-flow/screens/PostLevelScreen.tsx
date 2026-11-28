import { useEffect } from 'react'
import { AttemptsRemaining } from '../components/AttemptsRemaining'
import { ClockGlyph } from '../components/ClockGlyph'
import { OutcomeGlyph } from '../components/OutcomeGlyph'
import { PooGlyph } from '../components/PooGlyph'
import { formatRoundTime } from '../components/CountdownTimer'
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

  useEffect(() => {
    const timer = setTimeout(() => {
      dispatch({ type: 'RESULT_ACK' })
    }, POST_LEVEL_AUTO_ADVANCE_MS)
    return () => clearTimeout(timer)
  }, [dispatch])

  return (
    <main data-testid="post-level-screen" data-outcome={variant} className="game-panel result-panel">
      <h1 data-testid="post-level-title" className="game-title">{title}</h1>

      <div data-testid="post-level-clock-row" className="result-clock">
        <ClockGlyph size={38} />
        <bdi data-testid="post-level-seconds">{formatRoundTime(seconds)}</bdi>
        <OutcomeGlyph outcome={variant} size={35} />
      </div>

      {variant === 'failure' && <AttemptsRemaining />}

      <div className="result-score">
        <bdi data-testid="post-level-collected">{collected}</bdi>
        <span>חתיכות קקי נאספו</span>
      </div>

      <div className="result-pile">
        {Array.from({ length: Math.min(collected, 6) }, (_, i) => <PooGlyph key={i} size={32} />)}
        <TrashCan count={collected} size={94} />
      </div>
    </main>
  )
}
