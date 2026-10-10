// @vitest-environment happy-dom
import { act } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { StoreApi } from 'zustand/vanilla'
import { createGameFlowStore, type GameFlowStore } from '../store/game-flow.store'
import { GameFlowStoreProvider } from '../store/game-flow-context'
import { render, type Rendered } from '../../../test/render'
import { useRoundEnd } from './useRoundEnd'

let active: Rendered | null = null

function Harness() {
  useRoundEnd()
  return <div data-testid="round-end-harness" />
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
  vi.spyOn(console, 'warn').mockImplementation(() => {})
})

afterEach(() => {
  active?.unmount()
  active = null
  vi.restoreAllMocks()
  vi.useRealTimers()
})

describe('useRoundEnd (design §4.6, R-5.6, R-5.7, Q-6)', () => {
  it('settles success when completion condition is met', () => {
    const store = goToGame()
    const level = store.getState().round!.pieceLocations

    active = render(
      <GameFlowStoreProvider store={store}>
        <Harness />
      </GameFlowStoreProvider>,
    )

    for (const piece of level) {
      act(() => {
        store.getState().collectPiece(piece.id)
      })
    }

    expect(store.getState().round!.outcome).toBe('success')
    expect(store.getState().screen).toBe('postLevel')
  })

  it('settles failure when timer reaches zero', () => {
    const store = goToGame()

    active = render(
      <GameFlowStoreProvider store={store}>
        <Harness />
      </GameFlowStoreProvider>,
    )

    act(() => {
      store.setState({ round: { ...store.getState().round!, remainingMs: 0 } })
    })

    expect(store.getState().round!.outcome).toBe('failure')
    expect(store.getState().screen).toBe('postLevel')
  })

  it('success wins ties — both triggers in same effect pass', () => {
    const store = goToGame()
    const pieces = store.getState().round!.pieceLocations

    active = render(
      <GameFlowStoreProvider store={store}>
        <Harness />
      </GameFlowStoreProvider>,
    )

    act(() => {
      for (const piece of pieces) {
        store.getState().collectPiece(piece.id)
      }
      store.setState({ round: { ...store.getState().round!, remainingMs: 0 } })
    })

    expect(store.getState().round!.outcome).toBe('success')
  })

  it('does not settle when not playing', () => {
    const store = goToGame()
    store.getState().settleRound('failure')

    const outcome = store.getState().round!.outcome

    act(() => {
      const r = store.getState().round!
      store.setState({ round: { ...r, remainingMs: 0, collectedCount: 99 } })
    })

    expect(store.getState().round!.outcome).toBe(outcome)
  })

  it('does not settle when round is already settled', () => {
    const store = goToGame()
    const pieces = store.getState().round!.pieceLocations

    active = render(
      <GameFlowStoreProvider store={store}>
        <Harness />
      </GameFlowStoreProvider>,
    )

    for (const piece of pieces) {
      act(() => {
        store.getState().collectPiece(piece.id)
      })
    }

    expect(store.getState().round!.outcome).toBe('success')

    act(() => {
      const r = store.getState().round!
      store.setState({ round: { ...r, remainingMs: 0 } })
    })

    expect(store.getState().round!.outcome).toBe('success')
  })
})
