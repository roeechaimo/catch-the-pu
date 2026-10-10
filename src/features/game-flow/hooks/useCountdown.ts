import { useEffect, useRef } from 'react'
import { useGameFlow, useGameFlowStore } from '../store/game-flow-context'
import type { GameFlowStore } from '../store/game-flow.store'

export const COUNTDOWN_INTERVAL_MS = 250

export function useCountdown(): void {
  const store = useGameFlowStore()
  const screen = useGameFlow((s) => s.screen)
  const phase = useGameFlow((s) => s.phase)
  const lastTickRef = useRef<number>(0)

  useEffect(() => {
    if (screen !== 'game' || phase !== 'playing') return

    const tick = (deltaMs: number) => {
      store.getState().tick(deltaMs)
    }

    const intervalId = setInterval(() => {
      const now = performance.now()
      const delta = now - lastTickRef.current
      lastTickRef.current = now
      tick(Math.min(delta, COUNTDOWN_INTERVAL_MS))
    }, COUNTDOWN_INTERVAL_MS)

    lastTickRef.current = performance.now()

    const onVisibilityChange = () => {
      if (document.visibilityState !== 'visible') return
      const now = performance.now()
      const elapsed = now - lastTickRef.current
      lastTickRef.current = now
      if (elapsed > COUNTDOWN_INTERVAL_MS) {
        tick(elapsed)
      }
    }

    document.addEventListener('visibilitychange', onVisibilityChange)

    return () => {
      clearInterval(intervalId)
      document.removeEventListener('visibilitychange', onVisibilityChange)
    }
  }, [screen, phase, store])
}
