import { CountdownTimer } from '../components/CountdownTimer'
import { PooPiece, pooPieceStyle } from '../components/PooPiece'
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
  const store = useGameFlowStore()
  const syncCountdown = useCountdown()

  const collectPiece = (id: string) => {
    syncCountdown()
    store.getState().collectPiece(id)
  }
  useRoundEnd()

  const firstPiece = pieceLocations[0]

  return (
    <RoundYard playing count={collectedCount} hud={<CountdownTimer />}>
      {pieceLocations.filter((coord) => !collectedIds?.includes(coord.id)).map((coord) => (
        <PooPiece key={coord.id} coord={coord} pieceId={coord.id} onCollect={() => collectPiece(coord.id)} />
      ))}
      {firstPiece && collectedCount === 0 && (
        <img className="tap-hint" src={glove} alt="" width={49} style={pooPieceStyle(firstPiece)} />
      )}
    </RoundYard>
  )
}
