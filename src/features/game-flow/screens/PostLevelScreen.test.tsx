// @vitest-environment happy-dom
import { act } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { StoreApi } from 'zustand/vanilla'
import { createGameFlowStore, type GameFlowStore } from '../store/game-flow.store'
import { GameFlowStoreProvider } from '../store/game-flow-context'
import { render, type Rendered } from '../../../test/render'
import { POST_LEVEL_AUTO_ADVANCE_MS, PostLevelScreen } from './PostLevelScreen'
import { SUCCESS_TITLE, FAILURE_TITLE } from '../copy'

let active: Rendered | null = null

function goToPostLevel(outcome: 'success' | 'failure'): StoreApi<GameFlowStore> {
  const store = createGameFlowStore()
  store.getState().dispatch({ type: 'ASSETS_READY' })
  store.getState().dispatch({ type: 'TAP_START' })
  store.getState().dispatch({ type: 'SELECT_LEVEL', levelId: 1 })
  store.getState().dispatch({ type: 'INTRO_COMPLETE' })
  store.getState().settleRound(outcome)
  return store
}

function mount(store: StoreApi<GameFlowStore>) {
  function Harness() {
    return (
      <GameFlowStoreProvider store={store}>
        <PostLevelScreen />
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

describe('PostLevelScreen success (R-6.1s–R-6.5s, R-6.7, AC-7)', () => {
  it('shows "Successful" title', () => {
    const store = goToPostLevel('success')
    mount(store)

    expect(active?.container.querySelector('[data-testid="post-level-title"]')?.textContent).toBe(
      SUCCESS_TITLE,
    )
  })

  it('shows clock row with remaining time and check glyph', () => {
    const store = goToPostLevel('success')
    mount(store)

    expect(
      active?.container.querySelector('[data-testid="post-level-clock-row"]'),
    ).not.toBeNull()

    expect(
      active?.container.querySelector('[data-testid="outcome-glyph-success"]'),
    ).not.toBeNull()
  })

  it('shows collected count and trash can with same number', () => {
    const store = goToPostLevel('success')
    mount(store)

    const snapshot = store.getState().round?.resultSnapshot
    expect(snapshot).not.toBeNull()

    const count = active?.container.querySelector('[data-testid="post-level-collected"]')
    expect(count?.textContent).toBe(String(snapshot?.collectedCount))

    const trashCount = active?.container.querySelector('[data-testid="trash-count"]')
    expect(trashCount?.textContent).toBe(String(snapshot?.collectedCount))
  })

  it('auto-advances to levels after 3000 ms (R-6.7, Q-4)', () => {
    const store = goToPostLevel('success')
    mount(store)

    expect(store.getState().screen).toBe('postLevel')

    act(() => {
      vi.advanceTimersByTime(POST_LEVEL_AUTO_ADVANCE_MS)
    })

    expect(store.getState().screen).toBe('levels')
  })
})

describe('PostLevelScreen failure (R-6.1f–R-6.3f, AC-8)', () => {
  it('shows "Failed" title', () => {
    const store = goToPostLevel('failure')
    mount(store)

    expect(active?.container.querySelector('[data-testid="post-level-title"]')?.textContent).toBe(
      FAILURE_TITLE,
    )
  })

  it('shows cross glyph instead of check', () => {
    const store = goToPostLevel('failure')
    mount(store)

    expect(
      active?.container.querySelector('[data-testid="outcome-glyph-failure"]'),
    ).not.toBeNull()
  })

  it('auto-advances to levels after 3000 ms, identical to success', () => {
    const store = goToPostLevel('failure')
    mount(store)

    act(() => {
      vi.advanceTimersByTime(POST_LEVEL_AUTO_ADVANCE_MS)
    })

    expect(store.getState().screen).toBe('levels')
  })
})

describe('PostLevelScreen StrictMode safety', () => {
  it('dispatches RESULT_ACK exactly once even under double-mount', () => {
    const store = goToPostLevel('success')

    const first = render(
      <GameFlowStoreProvider store={store}>
        <PostLevelScreen />
      </GameFlowStoreProvider>,
    )
    first.unmount()

    mount(store)

    act(() => {
      vi.advanceTimersByTime(POST_LEVEL_AUTO_ADVANCE_MS)
    })

    expect(store.getState().screen).toBe('levels')
  })
})
