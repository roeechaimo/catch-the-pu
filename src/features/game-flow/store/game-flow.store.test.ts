import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { StoreApi } from 'zustand/vanilla'
import { MAX_ATTEMPTS_PER_LEVEL } from './level-config'
import {
  createGameFlowStore,
  initialState,
  selectSecondsRemaining,
  selectStrikeCount,
  type GameFlowStore,
} from './game-flow.store'

function enterActiveRound(
  store: StoreApi<GameFlowStore>,
  levelId = 1,
): void {
  const api = store.getState()
  api.dispatch({ type: 'ASSETS_READY' })
  api.dispatch({ type: 'TAP_START' })
  api.dispatch({ type: 'SELECT_LEVEL', levelId })
  api.dispatch({ type: 'INTRO_COMPLETE' })
}

function makeStore(): StoreApi<GameFlowStore> {
  return createGameFlowStore()
}

function advanceToLevel(store: StoreApi<GameFlowStore>, targetLevel: number): void {
  let guard = 0
  while (store.getState().currentLevel < targetLevel) {
    guard += 1
    if (guard > 500) throw new Error('advanceToLevel did not converge')

    const { currentLevel, screen, dispatch } = store.getState()

    if (screen === 'loading') {
      dispatch({ type: 'ASSETS_READY' })
      continue
    }
    if (screen === 'info') {
      dispatch({ type: 'TAP_START' })
      continue
    }
    if (screen === 'levels') {
      dispatch({ type: 'SELECT_LEVEL', levelId: currentLevel })
      continue
    }
    if (screen === 'preGame') {
      dispatch({ type: 'INTRO_COMPLETE' })
      continue
    }
    if (screen === 'game') {
      store.getState().settleRound('success')
      continue
    }
    if (screen === 'postLevel') {
      dispatch({ type: 'RESULT_ACK' })
      continue
    }
    throw new Error(`advanceToLevel reached unexpected screen ${screen}`)
  }

  let drain = 0
  while (store.getState().screen !== 'levels') {
    drain += 1
    if (drain > 50) throw new Error('advanceToLevel could not return to levels')
    const { screen, dispatch } = store.getState()
    if (screen === 'postLevel') {
      dispatch({ type: 'RESULT_ACK' })
      continue
    }
    throw new Error(`advanceToLevel drain hit unexpected screen ${screen}`)
  }
}

beforeEach(() => {
  vi.spyOn(console, 'warn').mockImplementation(() => undefined)
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('initial state', () => {
  it('starts on the loading screen at level 1 with no strikes', () => {
    const store = makeStore()
    const state = store.getState()

    expect(state.screen).toBe('loading')
    expect(state.phase).toBe('idle')
    expect(state.currentLevel).toBe(1)
    expect(state.strikesByLevel).toEqual({})
    expect(state.round).toBeNull()
    expect(state.lastOutcome).toBeNull()
    expect(state.loadError).toBe(false)
    expect(selectStrikeCount(state)).toBe(0)
  })

  it('initialState() is referentially fresh each call', () => {
    expect(initialState()).not.toBe(initialState())
    expect(initialState()).toEqual(initialState())
  })
})

describe('dispatch → transition → state', () => {
  it('walks loading → info → levels → preGame → game', () => {
    const store = makeStore()
    const { dispatch } = store.getState()

    dispatch({ type: 'ASSETS_READY' })
    expect(store.getState().screen).toBe('info')

    dispatch({ type: 'TAP_START' })
    expect(store.getState().screen).toBe('levels')

    dispatch({ type: 'SELECT_LEVEL', levelId: 1 })
    expect(store.getState().screen).toBe('preGame')
    expect(store.getState().round?.status).toBe('preGame')

    dispatch({ type: 'INTRO_COMPLETE' })
    const state = store.getState()
    expect(state.screen).toBe('game')
    expect(state.phase).toBe('playing')
    expect(state.round?.status).toBe('active')
  })

  it('refuses SELECT_LEVEL for a locked level', () => {
    const store = makeStore()
    const { dispatch } = store.getState()

    dispatch({ type: 'ASSETS_READY' })
    dispatch({ type: 'TAP_START' })
    dispatch({ type: 'SELECT_LEVEL', levelId: 9 })

    expect(store.getState().screen).toBe('levels')
    expect(store.getState().round).toBeNull()
  })

  it('sets loadError on LOAD_TIMEOUT and clears it on LOAD_RETRY / ASSETS_READY', () => {
    const store = makeStore()
    const { dispatch } = store.getState()

    dispatch({ type: 'LOAD_TIMEOUT' })
    expect(store.getState().loadError).toBe(true)
    expect(store.getState().screen).toBe('loading')

    dispatch({ type: 'LOAD_RETRY' })
    expect(store.getState().loadError).toBe(false)

    dispatch({ type: 'LOAD_TIMEOUT' })
    expect(store.getState().loadError).toBe(true)

    dispatch({ type: 'ASSETS_READY' })
    expect(store.getState().loadError).toBe(false)
    expect(store.getState().screen).toBe('info')
  })
})

describe('settleRound write-once race (R-5.6, NFR-4)', () => {
  it('first writer wins: failure then success → failure sticks', () => {
    const store = makeStore()
    enterActiveRound(store)

    store.getState().settleRound('failure')
    store.getState().settleRound('success')

    const state = store.getState()
    expect(state.round?.outcome).toBe('failure')
    expect(state.lastOutcome).toBe('failure')
    expect(state.screen).toBe('postLevel')
    expect(state.strikesByLevel[1]).toBe(1)
    expect(console.warn).toHaveBeenCalledTimes(1)
  })

  it('first writer wins: success then failure → success sticks', () => {
    const store = makeStore()
    enterActiveRound(store)

    store.getState().settleRound('success')
    store.getState().settleRound('failure')

    const state = store.getState()
    expect(state.round?.outcome).toBe('success')
    expect(state.lastOutcome).toBe('success')
    expect(state.screen).toBe('postLevel')
    expect(state.strikesByLevel[1]).toBeUndefined()
    expect(state.currentLevel).toBe(1)
    expect(console.warn).toHaveBeenCalledTimes(1)
  })

  it('freezes the result snapshot against later ticks', () => {
    const store = makeStore()
    enterActiveRound(store)

    store.getState().settleRound('success')

    const snapshot = store.getState().round?.resultSnapshot
    expect(snapshot).not.toBeNull()

    store.getState().tick(10_000)

    expect(store.getState().round?.resultSnapshot).toEqual(snapshot)
    expect(selectSecondsRemaining(store.getState())).toBe(
      Math.ceil((snapshot?.remainingMs ?? 0) / 1000),
    )
  })

  it('ignores settleRound outside the game screen', () => {
    const store = makeStore()
    store.getState().settleRound('failure')

    expect(store.getState().round).toBeNull()
    expect(store.getState().lastOutcome).toBeNull()
  })
})

describe('tick gating (design §4.8)', () => {
  it('is a no-op before INTRO_COMPLETE so the intro cannot burn countdown time', () => {
    const store = makeStore()
    enterActiveRoundWithoutIntro(store)

    const before = store.getState().round?.remainingMs
    store.getState().tick(5_000)

    expect(store.getState().round?.remainingMs).toBe(before)
  })

  it('decrements while playing and stops at zero', () => {
    const store = makeStore()
    enterActiveRound(store)

    store.getState().tick(5_000)
    const level = 30_000
    expect(store.getState().round?.remainingMs).toBe(level - 5_000)

    store.getState().tick(1_000_000)
    expect(store.getState().round?.remainingMs).toBe(0)
  })

  it('is a no-op once the round is settled', () => {
    const store = makeStore()
    enterActiveRound(store)
    store.getState().settleRound('success')

    const remaining = store.getState().round?.remainingMs
    store.getState().tick(1_000)

    expect(store.getState().round?.remainingMs).toBe(remaining)
  })

  it('ignores negative deltas', () => {
    const store = makeStore()
    enterActiveRound(store)

    const before = store.getState().round?.remainingMs
    store.getState().tick(-10_000)

    expect(store.getState().round?.remainingMs).toBe(before)
  })
})

describe('strike accounting (R-9.2)', () => {
  it('increments exactly once per failed round', () => {
    const store = makeStore()

    for (let attempt = 1; attempt < MAX_ATTEMPTS_PER_LEVEL; attempt += 1) {
      enterActiveRound(store, 1)
      store.getState().settleRound('failure')

      expect(store.getState().strikesByLevel[1], `attempt ${attempt}`).toBe(attempt)
      expect(store.getState().screen).toBe('postLevel')

      store.getState().dispatch({ type: 'RESULT_ACK' })
      expect(store.getState().screen).toBe('levels')
      expect(store.getState().currentLevel).toBe(1)
    }

    expect(store.getState().strikesByLevel[1]).toBe(MAX_ATTEMPTS_PER_LEVEL - 1)
  })

  it('routes the fifth failure to postGame', () => {
    const store = makeStore()

    for (let attempt = 1; attempt < MAX_ATTEMPTS_PER_LEVEL; attempt += 1) {
      enterActiveRound(store, 1)
      store.getState().settleRound('failure')
      store.getState().dispatch({ type: 'RESULT_ACK' })
    }

    enterActiveRound(store, 1)
    store.getState().settleRound('failure')

    expect(store.getState().screen).toBe('postLevel')
    store.getState().dispatch({ type: 'RESULT_ACK' })
    expect(store.getState().screen).toBe('postGame')
    expect(store.getState().strikesByLevel[1]).toBe(MAX_ATTEMPTS_PER_LEVEL)
  })

  it('does not increment strikes on success', () => {
    const store = makeStore()
    enterActiveRound(store, 1)
    store.getState().settleRound('success')

    expect(store.getState().strikesByLevel[1]).toBeUndefined()
  })

  it('keeps strike counts per level, not globally', () => {
    const store = makeStore()

    enterActiveRound(store, 1)
    store.getState().settleRound('failure')
    store.getState().dispatch({ type: 'RESULT_ACK' })

    enterActiveRound(store, 1)
    store.getState().settleRound('failure')

    expect(store.getState().strikesByLevel[1]).toBe(2)
    expect(store.getState().strikesByLevel[2]).toBeUndefined()
  })
})

describe('terminal screens (R-8)', () => {
  function reachPostGame(): StoreApi<GameFlowStore> {
    const store = makeStore()
    for (let attempt = 0; attempt < MAX_ATTEMPTS_PER_LEVEL; attempt += 1) {
      enterActiveRound(store, 1)
      store.getState().settleRound('failure')
      if (store.getState().screen === 'postLevel') {
        store.getState().dispatch({ type: 'RESULT_ACK' })
      }
    }
    expect(store.getState().screen).toBe('postGame')
    return store
  }

  it('TAP_RESTART resets strikes and returns to level 1', () => {
    const store = reachPostGame()

    store.getState().dispatch({ type: 'TAP_RESTART' })

    const state = store.getState()
    expect(state.screen).toBe('levels')
    expect(state.currentLevel).toBe(1)
    expect(state.strikesByLevel).toEqual({})
    expect(state.round).toBeNull()
    expect(state.lastOutcome).toBeNull()
  })

  it('TAP_EXIT preserves strikes and level (design §4.9)', () => {
    const store = reachPostGame()

    store.getState().dispatch({ type: 'TAP_EXIT' })

    const state = store.getState()
    expect(state.screen).toBe('info')
    expect(state.strikesByLevel[1]).toBe(MAX_ATTEMPTS_PER_LEVEL)
    state.dispatch({ type: 'TAP_START' })
    expect(store.getState().screen).toBe('levels')
    expect(store.getState().strikesByLevel).toEqual({})
  })

  it('victory appears on success at the final level and offers the same exits', () => {
    const store = makeStore()
    advanceToLevel(store, 12)

    expect(store.getState().currentLevel).toBe(12)
    expect(store.getState().screen).toBe('levels')

    enterActiveRound(store, 12)
    store.getState().settleRound('success')
    expect(store.getState().screen).toBe('postLevel')
    store.getState().dispatch({ type: 'RESULT_ACK' })
    expect(store.getState().screen).toBe('victory')

    store.getState().dispatch({ type: 'TAP_RESTART' })
    expect(store.getState().screen).toBe('levels')
    expect(store.getState().currentLevel).toBe(1)
  })
})

describe('resetProgress (R-8.4)', () => {
  it('zeroes strikes, round and outcome, and returns to level 1', () => {
    const store = makeStore()

    advanceToLevel(store, 3)
    enterActiveRound(store, 3)
    store.getState().settleRound('failure')
    store.getState().dispatch({ type: 'RESULT_ACK' })

    expect(store.getState().currentLevel).toBe(3)
    expect(store.getState().strikesByLevel[3]).toBe(1)

    store.getState().resetProgress()

    const state = store.getState()
    expect(state.strikesByLevel).toEqual({})
    expect(state.currentLevel).toBe(1)
    expect(state.round).toBeNull()
    expect(state.lastOutcome).toBeNull()
  })
})

describe('syncFromRoute (risk #3, AC-14)', () => {
  it('accepts a matching landing', () => {
    const store = makeStore()
    store.getState().syncFromRoute('/')

    expect(store.getState().screen).toBe('loading')
  })

  it('redirects an illegal /play landing to levels', () => {
    const store = makeStore()
    store.getState().syncFromRoute('/play')

    expect(store.getState().screen).toBe('levels')
  })

  it.each(['/result', '/postgame', '/victory', '/info', '/levels'])(
    'redirects an illegal %s landing to levels',
    (path) => {
      const store = makeStore()
      store.getState().syncFromRoute(path)

      expect(store.getState().screen).toBe('levels')
    },
  )

  it('ignores unknown paths', () => {
    const store = makeStore()
    store.getState().syncFromRoute('/nonsense')

    expect(store.getState().screen).toBe('loading')
  })

  it('keeps /play legal while mid-round', () => {
    const store = makeStore()
    enterActiveRound(store)

    store.getState().syncFromRoute('/play')
    expect(store.getState().screen).toBe('game')

    store.getState().syncFromRoute('/play')
    expect(store.getState().screen).toBe('game')
  })
})

function enterActiveRoundWithoutIntro(store: StoreApi<GameFlowStore>): void {
  const api = store.getState()
  api.dispatch({ type: 'ASSETS_READY' })
  api.dispatch({ type: 'TAP_START' })
  api.dispatch({ type: 'SELECT_LEVEL', levelId: 1 })
}
