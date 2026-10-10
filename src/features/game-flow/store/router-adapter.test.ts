import { describe, expect, it } from 'vitest'
import type { StoreApi } from 'zustand/vanilla'
import { createGameFlowStore, type GameFlowStore } from './game-flow.store'
import {
  createRouterAdapter,
  shouldReplace,
  syncFromRoute,
  type NavigateOptions,
  type RouterLike,
} from './router-adapter'

function makeFakeRouter(): { router: RouterLike; calls: NavigateOptions[] } {
  const calls: NavigateOptions[] = []
  const router: RouterLike = {
    navigate(options) {
      calls.push(options)
    },
  }
  return { router, calls }
}

function makeStore(): StoreApi<GameFlowStore> {
  return createGameFlowStore()
}

function enterActiveRound(store: StoreApi<GameFlowStore>, levelId = 1): void {
  const api = store.getState()
  api.dispatch({ type: 'ASSETS_READY' })
  api.dispatch({ type: 'TAP_START' })
  api.dispatch({ type: 'SELECT_LEVEL', levelId })
  api.dispatch({ type: 'INTRO_COMPLETE' })
}

describe('shouldReplace', () => {
  it('collapses every game-decided transition so history has no spam', () => {
    expect(shouldReplace('preGame', 'game')).toBe(true)
    expect(shouldReplace('game', 'postLevel')).toBe(true)
    expect(shouldReplace('game', 'postGame')).toBe(true)
    expect(shouldReplace('game', 'victory')).toBe(true)
    expect(shouldReplace('postLevel', 'levels')).toBe(true)
    expect(shouldReplace('preGame', 'levels')).toBe(true)
    expect(shouldReplace('postGame', 'levels')).toBe(true)
    expect(shouldReplace('postGame', 'info')).toBe(true)
    expect(shouldReplace('victory', 'levels')).toBe(true)
    expect(shouldReplace('victory', 'info')).toBe(true)
  })

  it('pushes user-initiated entry screens so the back button stays meaningful', () => {
    expect(shouldReplace('loading', 'info')).toBe(false)
    expect(shouldReplace('info', 'levels')).toBe(false)
    expect(shouldReplace('levels', 'preGame')).toBe(false)
  })
})

describe('createRouterAdapter', () => {
  it('navigates on screen change using the design §4.4 mapping', () => {
    const store = makeStore()
    const { router, calls } = makeFakeRouter()
    const unsubscribe = createRouterAdapter(store, router)

    store.getState().dispatch({ type: 'ASSETS_READY' })
    store.getState().dispatch({ type: 'TAP_START' })

    expect(calls).toEqual([
      { to: '/info', replace: false },
      { to: '/levels', replace: false },
    ])

    unsubscribe()
  })

  it('uses replace semantics through the transient play chain', () => {
    const store = makeStore()
    const { router, calls } = makeFakeRouter()
    const unsubscribe = createRouterAdapter(store, router)

    enterActiveRound(store)
    store.getState().settleRound('success')

    expect(calls).toEqual([
      { to: '/info', replace: false },
      { to: '/levels', replace: false },
      { to: '/play', replace: false },
      { to: '/result', replace: true },
    ])

    unsubscribe()
  })

  it('does not navigate when the screen is unchanged', () => {
    const store = makeStore()
    const { router, calls } = makeFakeRouter()
    const unsubscribe = createRouterAdapter(store, router)

    store.getState().dispatch({ type: 'LOAD_TIMEOUT' })
    store.getState().dispatch({ type: 'LOAD_RETRY' })

    expect(calls).toEqual([])

    unsubscribe()
  })

  it('stops navigating after unsubscribe', () => {
    const store = makeStore()
    const { router, calls } = makeFakeRouter()
    const unsubscribe = createRouterAdapter(store, router)

    unsubscribe()
    store.getState().dispatch({ type: 'ASSETS_READY' })

    expect(calls).toEqual([])
  })
})

describe('syncFromRoute (risk #3, AC-14)', () => {
  it('redirects an illegal /play landing to /levels', () => {
    const store = makeStore()
    const { router, calls } = makeFakeRouter()

    syncFromRoute(store, router, '/play')

    expect(store.getState().screen).toBe('levels')
    expect(calls.at(-1)).toEqual({ to: '/levels', replace: true })
  })

  it('accepts /play while a round is active', () => {
    const store = makeStore()
    const { router, calls } = makeFakeRouter()
    enterActiveRound(store)
    calls.length = 0

    syncFromRoute(store, router, '/play')

    expect(store.getState().screen).toBe('game')
    expect(calls).toEqual([])
  })

  it('accepts /result only while showing the post-level screen', () => {
    const store = makeStore()
    const { router, calls } = makeFakeRouter()

    syncFromRoute(store, router, '/result')
    expect(store.getState().screen).toBe('levels')
    expect(calls.at(-1)).toEqual({ to: '/levels', replace: true })
  })

  it('redirects illegal /postgame and /victory landings', () => {
    for (const path of ['/postgame', '/victory']) {
      const store = makeStore()
      const { router, calls } = makeFakeRouter()

      syncFromRoute(store, router, path)

      expect(store.getState().screen, path).toBe('levels')
      expect(calls.at(-1), path).toEqual({ to: '/levels', replace: true })
    }
  })

  it('ignores unknown paths entirely', () => {
    const store = makeStore()
    const { router, calls } = makeFakeRouter()

    syncFromRoute(store, router, '/definitely-not-a-route')

    expect(store.getState().screen).toBe('loading')
    expect(calls).toEqual([])
  })
})
