import { useCallback, useEffect, useRef } from 'react'
import { useGameFlow, useGameFlowStore } from '../store/game-flow-context'

export const COUNTDOWN_INTERVAL_MS = 250

export function useCountdown(): () => void {
  const store = useGameFlowStore()
  const screen = useGameFlow((s) => s.screen)
  const phase = useGameFlow((s) => s.phase)
  const lastTick = useRef<number | null>(null)

  const sync = useCallback(() => {
    if (lastTick.current === null) return
    const now = performance.now()
    const elapsed = now - lastTick.current
    lastTick.current = now
    store.getState().tick(elapsed)
  }, [store])

  useEffect(() => {
    if (screen !== 'game' || phase !== 'playing') return

    lastTick.current = performance.now()
    const interval = setInterval(sync, COUNTDOWN_INTERVAL_MS)
    document.addEventListener('visibilitychange', sync)

    return () => {
      lastTick.current = null
      clearInterval(interval)
      document.removeEventListener('visibilitychange', sync)
    }
  }, [screen, phase, sync])

  return sync
}
