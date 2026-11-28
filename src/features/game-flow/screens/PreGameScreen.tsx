import { useCallback, useEffect, useState } from 'react'
import { PRE_GAME_COPY } from '../copy'
import { DogAnimation } from '../components/DogAnimation'
import { PooPiece } from '../components/PooPiece'
import { RoundYard } from '../components/RoundYard'
import { useGameFlow, useGameFlowDispatch } from '../store/game-flow-context'

export const PRE_GAME_AUTO_ADVANCE_MS = 3000

const EMPTY_PIECES = [] as const

export function PreGameScreen() {
  const dispatch = useGameFlowDispatch()
  const pieceLocations = useGameFlow((s) => s.round?.pieceLocations ?? EMPTY_PIECES)

  const [depositedCount, setDepositedCount] = useState(0)
  const [showCopy, setShowCopy] = useState(false)

  const handleDogDone = useCallback(() => {
    setShowCopy(true)
  }, [])

  useEffect(() => {
    if (!showCopy) return

    const timer = setTimeout(() => {
      dispatch({ type: 'INTRO_COMPLETE' })
    }, PRE_GAME_AUTO_ADVANCE_MS)

    return () => clearTimeout(timer)
  }, [showCopy, dispatch])

  return (
    <RoundYard hud={showCopy && <p data-testid="pre-game-copy" className="speech-bubble">{PRE_GAME_COPY}</p>}>
      {pieceLocations.slice(0, depositedCount).map((coord) => (
        <PooPiece key={coord.id} coord={coord} pieceId={coord.id} />
      ))}
      <DogAnimation pieces={pieceLocations} onDrop={setDepositedCount} onDone={handleDogDone} />
    </RoundYard>
  )
}
