// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act } from 'react'
import type { StoreApi } from 'zustand/vanilla'
import { createGameFlowStore, type GameFlowStore } from '../store/game-flow.store'
import { GameFlowStoreProvider } from '../store/game-flow-context'
import { render, type Rendered } from '../../../test/render'
import { GameScreen } from './GameScreen'

let active: Rendered | null = null

function goToGame(levelId: number = 1): StoreApi<GameFlowStore> {
  const store = createGameFlowStore()
  store.getState().dispatch({ type: 'ASSETS_READY' })
  store.getState().dispatch({ type: 'TAP_START' })
  store.getState().dispatch({ type: 'SELECT_LEVEL', levelId })
  store.getState().dispatch({ type: 'INTRO_COMPLETE' })
  return store
}

function mount(store: StoreApi<GameFlowStore>) {
  function Harness() {
    return (
      <GameFlowStoreProvider store={store}>
        <GameScreen />
      </GameFlowStoreProvider>
    )
  }
  active = render(<Harness />)
  return store
}

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  active?.unmount()
  active = null
  vi.useRealTimers()
})

describe('GameScreen (R-5.1–R-5.4, AC-5, AC-6)', () => {
  it('shows countdown timer at top with Math.ceil(remainingMs/1000) seconds', () => {
    const store = goToGame()
    mount(store)

    const round = store.getState().round
    expect(round).not.toBeNull()

    const timer = active?.container.querySelector('[data-testid="countdown-timer"]')
    expect(timer).not.toBeNull()

    const seconds = active?.container.querySelector('[data-testid="countdown-seconds"]')
    expect(seconds?.textContent).toBe(String(Math.ceil((round?.remainingMs ?? 0) / 1000)))
  })

  it('shows trash can at bottom with collected count starting at "0" (R-5.1, R-5.2, AC-6)', () => {
    const store = goToGame()
    mount(store)

    const trash = active?.container.querySelector('[data-testid="trash-can"]')
    expect(trash).not.toBeNull()

    const count = active?.container.querySelector('[data-testid="trash-count"]')
    expect(count?.textContent).toBe('0')
  })

  it('renders one PooPiece per pieceLocation from the same store field (R-5.4, AC-5)', () => {
    const store = goToGame()
    mount(store)

    const round = store.getState().round
    expect(round).not.toBeNull()

    const pieces = active?.container.querySelectorAll('[data-testid^="poo-piece-"]')
    expect(pieces?.length).toBe(round?.pieceLocations.length)
  })

  it('piece DOM coordinates deep-match round.pieceLocations (AC-5 continuity)', () => {
    const store = goToGame()
    mount(store)

    const round = store.getState().round
    expect(round).not.toBeNull()

    const pieces = Array.from(
      active?.container.querySelectorAll<HTMLElement>('[data-testid^="poo-piece-"]') ?? [],
    )

    for (const [i, piece] of pieces.entries()) {
      const coord = round?.pieceLocations[i]
      expect(coord, `piece ${i}`).toBeDefined()
      expect(piece.style.left).toBe(`${(coord?.x ?? 0) * 100}%`)
      expect(piece.style.top).toBe(`${(coord?.y ?? 0) * 100}%`)
    }
  })

  it('trash can count updates when pieces are collected', () => {
    const store = goToGame()
    mount(store)

    const round = store.getState().round
    const firstPiece = round?.pieceLocations[0]
    expect(firstPiece).toBeDefined()

    act(() => {
      store.getState().collectPiece(firstPiece?.id ?? '')
    })

    const count = active?.container.querySelector('[data-testid="trash-count"]')
    expect(count?.textContent).toBe('1')
  })

  it('countdown decreases after tick is applied', () => {
    const store = goToGame()
    mount(store)

    const initial = active?.container.querySelector('[data-testid="countdown-seconds"]')
    const initialVal = Number(initial?.textContent)

    act(() => {
      store.getState().tick(5000)
    })

    const after = active?.container.querySelector('[data-testid="countdown-seconds"]')
    expect(Number(after?.textContent)).toBeLessThan(initialVal)
  })
})
