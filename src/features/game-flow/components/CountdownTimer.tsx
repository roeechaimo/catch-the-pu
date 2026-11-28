import { ClockGlyph } from './ClockGlyph'
import { useGameFlow } from '../store/game-flow-context'
import { selectSecondsRemaining } from '../store/game-flow.store'

export function formatRoundTime(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
}

export function CountdownTimer() {
  const seconds = useGameFlow(selectSecondsRemaining)

  return (
    <div data-testid="countdown-timer" className="yard-clock" data-urgent={seconds <= 5}>
      <ClockGlyph size={30} />
      <bdi data-testid="countdown-seconds">{formatRoundTime(seconds)}</bdi>
    </div>
  )
}
