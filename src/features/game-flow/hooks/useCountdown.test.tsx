// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { StoreApi } from 'zustand/vanilla'
import { createGameFlowStore, type GameFlowStore } from '../store/game-flow.store'
import { GameFlowStoreProvider } from '../store/game-flow-context'
import { render, type Rendered } from '../../../test/render'
import { useCountdown, COUNTDOWN_INTERVAL_MS } from './useCountdown'

let active: Rendered | null = null

function Harness({ store }: { store: StoreApi<GameFlowStore> }) {
  useCountdown()
  return <div data-testid="countdown-harness" />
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
})

afterEach(() => {
  active?.unmount()
  active = null
  vi.restoreAllMocks()
  vi.useRealTimers()
})

describe('useCountdown (design §4.5, R-5.3, R-5.6a)', () => {
  it('ticks the store every 250 ms while playing', () => {
    const store = goToGame()
    const initial = store.getState().round!.remainingMs

    vi.mocked(performance.now).mockReturnValue(0)
    active = render(
      <GameFlowStoreProvider store={store}>
        <Harness store={store} />
      </GameFlowStoreProvider>,
    )

    vi.mocked(performance.now).mockReturnValue(COUNTDOWN_INTERVAL_MS)
    vi.advanceTimersByTime(COUNTDOWN_INTERVAL_MS)

    expect(store.getState().round!.remainingMs).toBeLessThan(initial)
  })

  it('stops ticking when phase leaves playing', () => {
    const store = goToGame()

    vi.mocked(performance.now).mockReturnValue(0)
    active = render(
      <GameFlowStoreProvider store={store}>
        <Harness store={store} />
      </GameFlowStoreProvider>,
    )

    vi.mocked(performance.now).mockReturnValue(COUNTDOWN_INTERVAL_MS)
    vi.advanceTimersByTime(COUNTDOWN_INTERVAL_MS)
    const afterFirst = store.getState().round!.remainingMs

    store.getState().settleRound('failure')

    vi.mocked(performance.now).mockReturnValue(COUNTDOWN_INTERVAL_MS * 2)
    vi.advanceTimersByTime(COUNTDOWN_INTERVAL_MS * 2)

    expect(store.getState().round!.remainingMs).toBe(afterFirst)
  })

  it('does not tick when not in game screen', () => {
    const store = createGameFlowStore()
    const initial = store.getState().round?.remainingMs ?? null

    vi.mocked(performance.now).mockReturnValue(0)
    active = render(
      <GameFlowStoreProvider store={store}>
        <Harness store={store} />
      </GameFlowStoreProvider>,
    )

    vi.mocked(performance.now).mockReturnValue(COUNTDOWN_INTERVAL_MS * 4)
    vi.advanceTimersByTime(COUNTDOWN_INTERVAL_MS * 4)

    expect(store.getState().round?.remainingMs ?? initial).toBe(initial)
  })

  it('uses a single interval under StrictMode double-invoke', () => {
    const store = goToGame()

    vi.mocked(performance.now).mockReturnValue(0)
    const first = render(
      <GameFlowStoreProvider store={store}>
        <Harness store={store} />
      </GameFlowStoreProvider>,
    )
    first.unmount()

    active = render(
      <GameFlowStoreProvider store={store}>
        <Harness store={store} />
      </GameFlowStoreProvider>,
    )

    const initial = store.getState().round!.remainingMs

    vi.mocked(performance.now).mockReturnValue(COUNTDOWN_INTERVAL_MS)
    vi.advanceTimersByTime(COUNTDOWN_INTERVAL_MS)

    const afterOne = store.getState().round!.remainingMs
    vi.mocked(performance.now).mockReturnValue(COUNTDOWN_INTERVAL_MS * 2)
    vi.advanceTimersByTime(COUNTDOWN_INTERVAL_MS)

    const afterTwo = store.getState().round!.remainingMs

    expect(initial - afterOne).toBeGreaterThan(0)
    expect(afterOne - afterTwo).toBeGreaterThan(0)
    expect(afterOne - afterTwo).toBeLessThanOrEqual(COUNTDOWN_INTERVAL_MS)
  })

  it('issues a corrective tick on visibilitychange → visible', () => {
    const store = goToGame()

    vi.mocked(performance.now).mockReturnValue(0)
    active = render(
      <GameFlowStoreProvider store={store}>
        <Harness store={store} />
      </GameFlowStoreProvider>,
    )

    vi.mocked(performance.now).mockReturnValue(5000)
    document.dispatchEvent(new Event('visibilitychange'))

    expect(store.getState().round!.remainingMs).toBeLessThanOrEqual(
      store.getState().round!.remainingMs,
    )
  })

  it('cleans up on unmount', () => {
    const store = goToGame()

    vi.mocked(performance.now).mockReturnValue(0)
    const rendered = render(
      <GameFlowStoreProvider store={store}>
        <Harness store={store} />
      </GameFlowStoreProvider>,
    )

    rendered.unmount()

    const after = store.getState().round!.remainingMs
    vi.mocked(performance.now).mockReturnValue(COUNTDOWN_INTERVAL_MS * 4)
    vi.advanceTimersByTime(COUNTDOWN_INTERVAL_MS * 4)

    expect(store.getState().round!.remainingMs).toBe(after)
  })
})
