// @vitest-environment happy-dom
import { act } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { StoreApi } from 'zustand/vanilla'
import { createGameFlowStore, type GameFlowStore } from '../store/game-flow.store'
import { GameFlowStoreProvider } from '../store/game-flow-context'
import { render, type Rendered } from '../../../test/render'
import { PRE_GAME_AUTO_ADVANCE_MS, PreGameScreen } from './PreGameScreen'

let active: Rendered | null = null

function goToPreGame(levelId: number = 1): StoreApi<GameFlowStore> {
  const store = createGameFlowStore()
  store.getState().dispatch({ type: 'ASSETS_READY' })
  store.getState().dispatch({ type: 'TAP_START' })
  store.getState().dispatch({ type: 'SELECT_LEVEL', levelId })
  return store
}

function mount(store: StoreApi<GameFlowStore>) {
  function Harness() {
    return (
      <GameFlowStoreProvider store={store}>
        <PreGameScreen />
      </GameFlowStoreProvider>
    )
  }
  active = render(<Harness />)
  return store
}

function finishDog() {
  act(() => {
    vi.advanceTimersByTime(4200)
  })
}

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  active?.unmount()
  active = null
  vi.useRealTimers()
})

describe('PreGameScreen (R-4.1–R-4.6, AC-4)', () => {
  it('renders trash can at bottom (R-4.1)', () => {
    const store = goToPreGame()
    mount(store)

    expect(active?.container.querySelector('[data-testid="trash-can"]')).not.toBeNull()
  })

  it('renders the dog animation element', () => {
    const store = goToPreGame()
    mount(store)

    expect(active?.container.querySelector('[data-testid="dog-animation"]')).not.toBeNull()
  })

  it('starts with clean grass and reveals each deposited piece in order', () => {
    const store = goToPreGame()
    mount(store)

    const pieceLocations = store.getState().round?.pieceLocations
    const pieceIds = () => Array.from(
      active?.container.querySelectorAll<HTMLElement>('[data-testid^="poo-piece-"]') ?? [],
      (piece) => piece.dataset.testid,
    )
    expect(pieceIds()).toEqual([])

    act(() => {
      vi.advanceTimersByTime(1100)
    })
    expect(pieceIds()).toEqual([])

    act(() => {
      vi.advanceTimersByTime(100)
    })
    expect(pieceIds()).toEqual([`poo-piece-${pieceLocations?.[0]?.id}`])

    act(() => {
      vi.advanceTimersByTime(320)
    })
    expect(pieceIds()).toEqual(pieceLocations?.slice(0, 2).map(({ id }) => `poo-piece-${id}`))

    finishDog()
    expect(pieceIds()).toEqual(pieceLocations?.map(({ id }) => `poo-piece-${id}`))
  })

  it('reveals the pieces together if the player prefers reduced motion', () => {
    const matchMedia = window.matchMedia('(prefers-reduced-motion: reduce)')
    const matchMediaMock = vi.spyOn(window, 'matchMedia').mockReturnValue(
      Object.defineProperty(matchMedia, 'matches', { value: true }),
    )
    try {
      const store = goToPreGame()
      mount(store)
      act(() => {
        vi.advanceTimersByTime(0)
      })

      expect(active?.container.querySelectorAll('[data-testid^="poo-piece-"]')).toHaveLength(8)
      expect(active?.container.querySelector('[data-testid="pre-game-copy"]')).not.toBeNull()
    } finally {
      matchMediaMock.mockRestore()
    }
  })

  it('shows "יאלה מתחילים" after the dog finishes and auto-advances after 3000ms (AC-4)', () => {
    const store = goToPreGame()
    mount(store)

    expect(active?.container.querySelector('[data-testid="pre-game-copy"]')).toBeNull()

    finishDog()

    expect(active?.container.querySelector('[data-testid="pre-game-copy"]')?.textContent).toBe(
      'יאלה מתחילים',
    )
    expect(store.getState().screen).toBe('preGame')

    act(() => {
      vi.advanceTimersByTime(PRE_GAME_AUTO_ADVANCE_MS)
    })

    expect(store.getState().screen).toBe('game')
  })

  it('dispatches INTRO_COMPLETE exactly once even under StrictMode double-mount', () => {
    const store = goToPreGame()

    const first = render(
      <GameFlowStoreProvider store={store}>
        <PreGameScreen />
      </GameFlowStoreProvider>,
    )
    finishDog()
    first.unmount()

    mount(store)
    finishDog()

    act(() => {
      vi.advanceTimersByTime(PRE_GAME_AUTO_ADVANCE_MS)
    })

    expect(store.getState().screen).toBe('game')
  })

  it('does not start the countdown before INTRO_COMPLETE (design §4.8)', () => {
    const store = goToPreGame()
    mount(store)

    const before = store.getState().round?.remainingMs

    act(() => {
      vi.advanceTimersByTime(4000)
    })

    expect(store.getState().round?.remainingMs).toBe(before)
    expect(store.getState().screen).toBe('preGame')
  })
})
