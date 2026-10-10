import { useCallback, useEffect, useRef, useState } from 'react'
import { PRE_GAME_COPY } from '../copy'
import { DogAnimation } from '../components/DogAnimation'
import { PlayField } from '../components/PlayField'
import { PooPiece } from '../components/PooPiece'
import { TrashCan } from '../components/TrashCan'
import { useGameFlow, useGameFlowDispatch } from '../store/game-flow-context'

export const PRE_GAME_AUTO_ADVANCE_MS = 3000

export function PreGameScreen() {
  const dispatch = useGameFlowDispatch()
  const pieceLocations = useGameFlow((s) => s.round?.pieceLocations ?? [])
  const levelId = useGameFlow((s) => s.round?.levelId ?? 1)

  const [revealed, setRevealed] = useState(0)
  const [showCopy, setShowCopy] = useState(false)
  const startedRef = useRef(false)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const handleDogDone = useCallback(() => {
    setShowCopy(true)
  }, [])

  useEffect(() => {
    setRevealed(0)
    setShowCopy(false)
    startedRef.current = false
    if (timerRef.current) {
      clearTimeout(timerRef.current)
      timerRef.current = null
    }

    const step = 100
    const total = pieceLocations.length
    if (total === 0) return

    const interval = setInterval(() => {
      setRevealed((prev) => {
        if (prev >= total) {
          clearInterval(interval)
          return prev
        }
        return prev + 1
      })
    }, step)

    return () => clearInterval(interval)
  }, [pieceLocations, levelId])

  useEffect(() => {
    if (!showCopy) return
    if (startedRef.current) return
    startedRef.current = true

    timerRef.current = setTimeout(() => {
      dispatch({ type: 'INTRO_COMPLETE' })
    }, PRE_GAME_AUTO_ADVANCE_MS)

    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current)
        timerRef.current = null
      }
    }
  }, [showCopy, dispatch])

  return (
    <main data-testid="pre-game-screen" className="flex h-dvh flex-col items-center justify-between p-4">
      <div className="w-full max-w-3xl flex-1">
        <PlayField>
          {pieceLocations.map((coord, i) => (
            <PooPiece
              key={coord.id}
              coord={coord}
              pieceId={coord.id}
              hidden={i >= revealed}
            />
          ))}
          <DogAnimation onDone={handleDogDone} />
        </PlayField>
      </div>

      {showCopy && (
        <p
          data-testid="pre-game-copy"
          className="mb-2 text-center text-2xl font-bold animate-fade-in"
        >
          {PRE_GAME_COPY}
        </p>
      )}

      <div className="pb-4">
        <TrashCan size={80} />
      </div>
    </main>
  )
}
