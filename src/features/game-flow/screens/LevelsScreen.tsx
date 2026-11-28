import { useCallback } from 'react'
import { LevelsRoadMap } from '../components/LevelsRoadMap'
import { isPlayableLevel } from '../machine/guards'
import type { LevelId } from '../store/level-config'
import { useGameFlow, useGameFlowDispatch } from '../store/game-flow-context'

export function LevelsScreen() {
  const dispatch = useGameFlowDispatch()
  const currentLevel = useGameFlow((state) => state.currentLevel)

  const handleSelect = useCallback(
    (levelId: LevelId) => {
      if (!isPlayableLevel(levelId, currentLevel)) return
      dispatch({ type: 'SELECT_LEVEL', levelId })
    },
    [currentLevel, dispatch],
  )

  return (
    <main
      data-testid="levels-screen"
      className="game-panel map-panel"
    >
      <h1 className="map-title">בחר שלב</h1>
      <LevelsRoadMap currentLevel={currentLevel} onSelect={handleSelect} />
    </main>
  )
}
