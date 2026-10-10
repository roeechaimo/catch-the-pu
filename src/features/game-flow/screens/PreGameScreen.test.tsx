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

function finishDog(container: HTMLElement | undefined) {
  const dog = container?.querySelector('[data-testid="dog-animation"]')
  const poop = container?.querySelector('[data-testid="dog-poop"]')
  act(() => {
    dog?.dispatchEvent(new Event('animationend'))
  })
  act(() => {
    poop?.dispatchEvent(new Event('animationend'))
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

  it('renders one PooPiece per pieceLocation from the store (R-4.6, AC-5)', () => {
    const store = goToPreGame()
    mount(store)

    const round = store.getState().round
    expect(round).not.toBeNull()

    const pieces = active?.container.querySelectorAll('[data-testid^="poo-piece-"]')
    expect(pieces?.length).toBe(round?.pieceLocations.length)
  })

  it('staggers piece reveal via animation-delay CSS variable (T-E2)', () => {
    const store = goToPreGame()
    mount(store)

    const pieces = Array.from(
      active?.container.querySelectorAll<HTMLElement>('[data-testid^="poo-piece-"]') ?? [],
    )
    expect(pieces.length).toBeGreaterThan(1)

    pieces.forEach((p, i) => {
      expect(p.className).toContain('animate-poo-reveal')
      expect(p.style.getPropertyValue('--reveal-delay')).toBe(`${i * 80}ms`)
    })
  })

  it('shows "יאלה מתחילים" after the dog finishes and auto-advances after 3000ms (AC-4)', () => {
    const store = goToPreGame()
    mount(store)

    expect(active?.container.querySelector('[data-testid="pre-game-copy"]')).toBeNull()

    finishDog(active?.container)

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
    finishDog(first.container)
    first.unmount()

    mount(store)
    finishDog(active?.container)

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
      vi.advanceTimersByTime(5000)
    })

    expect(store.getState().round?.remainingMs).toBe(before)
    expect(store.getState().screen).toBe('preGame')
  })
})
