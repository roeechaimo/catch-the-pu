// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { StoreApi } from 'zustand/vanilla'
import { createGameFlowStore, type GameFlowStore } from '../store/game-flow.store'
import { GameFlowStoreProvider } from '../store/game-flow-context'
import { LEVELS } from '../store/level-config'
import { render, click, type Rendered } from '../../../test/render'
import { levelNodeState } from '../components/LevelsRoadMap'
import { LevelsScreen } from './LevelsScreen'

let active: Rendered | null = null

function mount(store: StoreApi<GameFlowStore>) {
  function Harness() {
    return (
      <GameFlowStoreProvider store={store}>
        <LevelsScreen />
      </GameFlowStoreProvider>
    )
  }
  active = render(<Harness />)
  return store
}

function advanceToLevels(store: StoreApi<GameFlowStore>, targetLevel: number) {
  store.getState().dispatch({ type: 'ASSETS_READY' })
  store.getState().dispatch({ type: 'TAP_START' })

  let guard = 0
  while (store.getState().currentLevel < targetLevel) {
    guard += 1
    if (guard > 200) throw new Error('advanceToLevels did not converge')
    const { currentLevel, screen } = store.getState()

    if (screen === 'levels') {
      store.getState().dispatch({ type: 'SELECT_LEVEL', levelId: currentLevel })
    } else if (screen === 'preGame') {
      store.getState().dispatch({ type: 'INTRO_COMPLETE' })
    } else if (screen === 'game') {
      store.getState().settleRound('success')
    } else if (screen === 'postLevel') {
      store.getState().dispatch({ type: 'RESULT_ACK' })
    } else {
      throw new Error(`unexpected screen ${screen}`)
    }
  }
}

afterEach(() => {
  active?.unmount()
  active = null
  vi.restoreAllMocks()
})

describe('levelNodeState (R-3.5, R-3.6)', () => {
  it('marks earlier levels completed, the current one current, later ones locked', () => {
    expect(levelNodeState(1, 4)).toBe('completed')
    expect(levelNodeState(4, 4)).toBe('current')
    expect(levelNodeState(5, 4)).toBe('locked')
    expect(levelNodeState(12, 12)).toBe('current')
  })
})

describe('LevelsScreen (R-3.1–R-3.6, AC-3)', () => {
  it('shows all levels in ascending order on a road', () => {
    mount(createGameFlowStore())

    const nodes = Array.from(active?.container.querySelectorAll('[data-testid^="level-"]') ?? [])
    expect(nodes).toHaveLength(LEVELS.length)
    expect(nodes.map((n) => n.getAttribute('data-testid'))).toEqual(
      LEVELS.map((l) => `level-${l.id}`),
    )
  })

  it('places the marker on level 1 on first entry (AC-3)', () => {
    const store = mount(createGameFlowStore())

    expect(store.getState().currentLevel).toBe(1)
    expect(active?.container.querySelector('[data-testid="you-are-here"]')).not.toBeNull()
    expect(
      active?.container.querySelector('[data-testid="level-1"]')?.getAttribute('data-state'),
    ).toBe('current')
    expect(
      active?.container.querySelector('[data-testid="level-2"]')?.getAttribute('data-state'),
    ).toBe('locked')
  })

  it('moves the marker as progress advances (R-3.4)', () => {
    const store = createGameFlowStore()
    advanceToLevels(store, 3)

    mount(store)

    expect(store.getState().currentLevel).toBe(3)
    expect(
      active?.container.querySelector('[data-testid="level-3"]')?.getAttribute('data-state'),
    ).toBe('current')
    expect(
      active?.container.querySelector('[data-testid="level-1"]')?.getAttribute('data-state'),
    ).toBe('completed')
    expect(
      active?.container.querySelector('[data-testid="level-4"]')?.getAttribute('data-state'),
    ).toBe('locked')
  })

  it('ignores clicks on locked levels and only plays the current one (R-3.5, R-3.6)', () => {
    const store = createGameFlowStore()
    advanceToLevels(store, 1)
    mount(store)

    click(active?.container.querySelector('[data-testid="level-5"]'))

    expect(store.getState().screen).toBe('levels')
    expect(store.getState().round).toBeNull()

    click(active?.container.querySelector('[data-testid="level-1"]'))

    expect(store.getState().screen).toBe('preGame')
    expect(store.getState().round?.levelId).toBe(1)
  })

  it('only enables the current level button', () => {
    const store = createGameFlowStore()
    advanceToLevels(store, 1)
    mount(store)

    const nodes = Array.from(
      active?.container.querySelectorAll<HTMLButtonElement>('[data-testid^="level-"]') ?? [],
    )
    const enabled = nodes.filter((node) => !node.disabled)

    expect(enabled).toHaveLength(1)
    expect(enabled[0]?.getAttribute('data-testid')).toBe('level-1')
  })

  it('reaches the pre-game screen after selecting the current level (AC-3)', () => {
    const store = createGameFlowStore()
    advanceToLevels(store, 1)
    mount(store)

    click(active?.container.querySelector('[data-testid="level-1"]'))

    expect(store.getState().screen).toBe('preGame')
    expect(store.getState().round?.levelId).toBe(1)
    expect(store.getState().round?.pieceLocations).toHaveLength(LEVELS[0]?.target ?? 0)
  })
})
