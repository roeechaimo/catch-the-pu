import { useEffect } from 'react'
import { useGameFlow } from '../store/game-flow-context'
import { useGameFlowStore } from '../store/game-flow-context'
import type { GameFlowStore } from '../store/game-flow.store'
import { getLevel } from '../store/level-config'

export function useRoundEnd(): void {
  const store = useGameFlowStore()
  const screen = useGameFlow((s) => s.screen)
  const phase = useGameFlow((s) => s.phase)
  const remainingMs = useGameFlow((s) => s.round?.remainingMs ?? null)
  const collectedCount = useGameFlow((s) => s.round?.collectedCount ?? 0)
  const currentLevel = useGameFlow((s) => s.currentLevel)

  useEffect(() => {
    if (screen !== 'game' || phase !== 'playing') return

    const level = getLevel(currentLevel)
    if (!level) return

    const target = level.completionCondition.target
    const collected = collectedCount

    if (collected >= target) {
      store.getState().settleRound('success')
      return
    }

    if (remainingMs !== null && remainingMs <= 0) {
      store.getState().settleRound('failure')
    }
  }, [screen, phase, remainingMs, collectedCount, currentLevel, store])
}
