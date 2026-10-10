// @vitest-environment happy-dom
import { act } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { StoreApi } from 'zustand/vanilla'
import { createGameFlowStore, type GameFlowStore } from '../store/game-flow.store'
import { GameFlowStoreProvider } from '../store/game-flow-context'
import { render, type Rendered } from '../../../test/render'
import { useCountdown } from './useCountdown'
import { useRoundEnd } from './useRoundEnd'

let active: Rendered | null = null

function Harness() {
  useCountdown()
  useRoundEnd()
  return <div data-testid="settlement-harness" />
}

function goToGame(): StoreApi<GameFlowStore> {
  const store = createGameFlowStore()
  store.getState().dispatch({ type: 'ASSETS_READY' })
  store.getState().dispatch({ type: 'TAP_START' })
  store.getState().dispatch({ type: 'SELECT_LEVEL', levelId: 1 })
  store.getState().dispatch({ type: 'INTRO_COMPLETE' })
  return store
}

beforeEach(() => {
  vi.useFakeTimers()
  vi.spyOn(performance, 'now')
  vi.spyOn(console, 'warn').mockImplementation(() => {})
})

afterEach(() => {
  active?.unmount()
  active = null
  vi.restoreAllMocks()
  vi.useRealTimers()
})

describe('settlement end-to-end (T-D3, Milestone D)', () => {
  it('timer-zero → exactly one ROUND_ENDED, screen postLevel, frozen snapshot', () => {
    const store = goToGame()
    const dispatchSpy = vi.spyOn(store.getState(), 'dispatch')

    vi.mocked(performance.now).mockReturnValue(0)
    active = render(
      <GameFlowStoreProvider store={store}>
        <Harness />
      </GameFlowStoreProvider>,
    )

    act(() => {
      const r = store.getState().round!
      store.setState({ round: { ...r, remainingMs: 0 } })
    })

    expect(store.getState().screen).toBe('postLevel')

    const roundEndedCalls = dispatchSpy.mock.calls.filter(
      ([e]) => e.type === 'ROUND_ENDED',
    )
    expect(roundEndedCalls).toHaveLength(1)

    const snapshot = store.getState().round!.resultSnapshot!
    expect(snapshot.remainingMs).toBe(0)
    expect(snapshot.collectedCount).toBe(0)

    act(() => {
      const r = store.getState().round!
      store.setState({ round: { ...r, remainingMs: 500 } })
    })

    expect(store.getState().round!.resultSnapshot!.remainingMs).toBe(0)
  })

  it('double-trigger race → single resolution', () => {
    const store = goToGame()
    const dispatchSpy = vi.spyOn(store.getState(), 'dispatch')

    vi.mocked(performance.now).mockReturnValue(0)
    active = render(
      <GameFlowStoreProvider store={store}>
        <Harness />
      </GameFlowStoreProvider>,
    )

    act(() => {
      const pieces = store.getState().round!.pieceLocations
      for (const piece of pieces) {
        store.getState().collectPiece(piece.id)
      }
      const r = store.getState().round!
      store.setState({ round: { ...r, remainingMs: 0 } })
    })

    const roundEndedCalls = dispatchSpy.mock.calls.filter(
      ([e]) => e.type === 'ROUND_ENDED',
    )
    expect(roundEndedCalls).toHaveLength(1)
    expect(store.getState().round!.outcome).toBe('success')
  })

  it('later ticks do not mutate the frozen snapshot', () => {
    const store = goToGame()

    vi.mocked(performance.now).mockReturnValue(0)
    active = render(
      <GameFlowStoreProvider store={store}>
        <Harness />
      </GameFlowStoreProvider>,
    )

    act(() => {
      const r = store.getState().round!
      store.setState({ round: { ...r, remainingMs: 0 } })
    })

    const before = store.getState().round!.resultSnapshot!

    act(() => {
      vi.mocked(performance.now).mockReturnValue(1000)
      vi.advanceTimersByTime(1000)
    })

    expect(store.getState().round!.resultSnapshot!).toEqual(before)
  })
})
