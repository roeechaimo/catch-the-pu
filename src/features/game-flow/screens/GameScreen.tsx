import { useRef } from 'react'
import { DraggablePooPiece } from '../components/DraggablePooPiece'
import { AttemptsRemaining } from '../components/AttemptsRemaining'
import { CountdownTimer } from '../components/CountdownTimer'
import { pooPieceStyle } from '../components/PooPiece'
import { RoundYard } from '../components/RoundYard'
import glove from '../art/glove.webp'
import { useGameFlow, useGameFlowStore } from '../store/game-flow-context'
import { useCountdown } from '../hooks/useCountdown'
import { useRoundEnd } from '../hooks/useRoundEnd'

const EMPTY_PIECES = [] as const

export function GameScreen() {
  const pieceLocations = useGameFlow((s) => s.round?.pieceLocations ?? EMPTY_PIECES)
  const collectedCount = useGameFlow((s) => s.round?.collectedCount ?? 0)
  const collectedIds = useGameFlow((s) => s.round?.collectedPieceIds)
  const binRef = useRef<HTMLDivElement>(null)
  const store = useGameFlowStore()
  const syncCountdown = useCountdown()

  const collectPiece = (id: string) => {
    syncCountdown()
    store.getState().collectPiece(id)
  }
  useRoundEnd()

  const firstPiece = pieceLocations[0]

  return (
    <RoundYard
      playing
      count={collectedCount}
      binRef={binRef}
      hud={
        <div className="game-hud">
          <div className="game-hud-status">
            <CountdownTimer />
            <AttemptsRemaining />
          </div>
          {collectedCount === 0 && <p className="drag-instruction">גרור את הקקי לפח</p>}
        </div>
      }
    >
      {pieceLocations.filter((coord) => !collectedIds?.includes(coord.id)).map((coord) => (
        <DraggablePooPiece
          key={coord.id}
          coord={coord}
          binRef={binRef}
          onCollect={() => collectPiece(coord.id)}
        />
      ))}
      {firstPiece && collectedCount === 0 && (
        <img className="drag-hint" src={glove} alt="" width={49} style={pooPieceStyle(firstPiece)} />
      )}
    </RoundYard>
  )
}
