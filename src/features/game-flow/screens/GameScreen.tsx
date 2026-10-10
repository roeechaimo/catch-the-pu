import { CountdownTimer } from '../components/CountdownTimer'
import { PlayField } from '../components/PlayField'
import { PooPiece } from '../components/PooPiece'
import { TrashCan } from '../components/TrashCan'
import { useGameFlow } from '../store/game-flow-context'
import { useCountdown } from '../hooks/useCountdown'
import { useRoundEnd } from '../hooks/useRoundEnd'

export function GameScreen() {
  const pieceLocations = useGameFlow((s) => s.round?.pieceLocations ?? [])
  const collectedCount = useGameFlow((s) => s.round?.collectedCount ?? 0)
  useCountdown()
  useRoundEnd()

  return (
    <main
      data-testid="game-screen"
      className="flex h-dvh flex-col items-center justify-between p-4"
    >
      <div className="w-full flex justify-center pt-2">
        <CountdownTimer />
      </div>

      <div className="w-full max-w-3xl flex-1">
        <PlayField>
          {pieceLocations.map((coord) => (
            <PooPiece key={coord.id} coord={coord} pieceId={coord.id} />
          ))}
        </PlayField>
      </div>

      <div className="pb-4">
        <TrashCan count={collectedCount} size={80} />
      </div>
    </main>
  )
}
