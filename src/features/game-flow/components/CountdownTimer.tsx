import { ClockGlyph } from './ClockGlyph'
import { useGameFlow } from '../store/game-flow-context'
import { selectSecondsRemaining } from '../store/game-flow.store'

export function CountdownTimer() {
  const seconds = useGameFlow(selectSecondsRemaining)

  return (
    <div
      data-testid="countdown-timer"
      className="flex items-center gap-2 rounded-full bg-white/90 px-4 py-2 shadow-sm"
    >
      <ClockGlyph size={32} />
      <span
        data-testid="countdown-seconds"
        className="text-2xl font-bold tabular-nums text-stone-800"
      >
        {seconds}
      </span>
    </div>
  )
}
