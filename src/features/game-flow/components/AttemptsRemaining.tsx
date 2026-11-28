import { useGameFlow } from '../store/game-flow-context'
import { selectAttemptsRemaining } from '../store/game-flow.store'

export function AttemptsRemaining() {
  const remaining = useGameFlow(selectAttemptsRemaining)

  return (
    <p className="attempts-remaining" data-testid="attempts-remaining" data-low={remaining <= 1}>
      ניסיונות שנותרו: <bdi>{remaining}</bdi>
    </p>
  )
}
