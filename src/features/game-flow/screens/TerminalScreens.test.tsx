// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { StoreApi } from 'zustand/vanilla'
import { createGameFlowStore, type GameFlowStore } from '../store/game-flow.store'
import { GameFlowStoreProvider } from '../store/game-flow-context'
import { render, click, type Rendered } from '../../../test/render'
import { PostGameScreen } from './PostGameScreen'
import { VictoryScreen } from './VictoryScreen'
import { EXIT_LABEL, LOSS_TITLE, RESTART_LABEL, WIN_TITLE } from '../copy'

let active: Rendered | null = null

function goToPostGame(): StoreApi<GameFlowStore> {
  const store = createGameFlowStore()
  store.getState().dispatch({ type: 'ASSETS_READY' })
  store.getState().dispatch({ type: 'TAP_START' })

  for (let i = 0; i < 7; i++) {
    store.getState().dispatch({ type: 'SELECT_LEVEL', levelId: 1 })
    store.getState().dispatch({ type: 'INTRO_COMPLETE' })
    store.getState().settleRound('failure')
    if (store.getState().screen === 'postLevel') {
      store.getState().dispatch({ type: 'RESULT_ACK' })
    }
  }

  return store
}

function goToVictory(): StoreApi<GameFlowStore> {
  const store = createGameFlowStore()
  store.setState({ currentLevel: 10 })
  store.getState().dispatch({ type: 'ASSETS_READY' })
  store.getState().dispatch({ type: 'TAP_START' })
  store.getState().dispatch({ type: 'SELECT_LEVEL', levelId: 10 })
  store.getState().dispatch({ type: 'INTRO_COMPLETE' })
  store.getState().settleRound('success')

  return store
}

function mountPostGame(store: StoreApi<GameFlowStore>) {
  function Harness() {
    return (
      <GameFlowStoreProvider store={store}>
        <PostGameScreen />
      </GameFlowStoreProvider>
    )
  }
  active = render(<Harness />)
  return store
}

function mountVictory(store: StoreApi<GameFlowStore>) {
  function Harness() {
    return (
      <GameFlowStoreProvider store={store}>
        <VictoryScreen />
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

describe('PostGameScreen (loss, R-8.1a–R-8.4, AC-11, AC-12)', () => {
  it('reaches postGame after 7 failures (STRIKE_LIMIT=6)', () => {
    const store = goToPostGame()
    expect(store.getState().screen).toBe('postGame')
  })

  it('shows "הפסדת" title with DOM order title → buttons → face (AC-12)', () => {
    mountPostGame(goToPostGame())

    const children = Array.from(
      active?.container.querySelector('[data-testid="terminal-screen"]')?.children ?? [],
    )

    expect(children[0]?.getAttribute('data-testid')).toBe('post-game-title')
    expect(children[1]?.getAttribute('data-testid')).toBe('terminal-buttons')
    expect(children[2]?.tagName).toBe('svg')

    expect(children[0]?.textContent).toBe(LOSS_TITLE)
  })

  it('shows a sad poo face', () => {
    mountPostGame(goToPostGame())

    const svg = active?.container.querySelector('[data-testid="terminal-screen"] svg')
    const moodPath = svg?.querySelector('path[stroke="#3B2412"]')
    expect(moodPath?.getAttribute('d')).toContain('M16.6 28.4')
  })

  it('has restart and exit buttons with accessible labels (NFR-5)', () => {
    mountPostGame(goToPostGame())

    const restart = active?.container.querySelector('[data-testid="post-game-restart"]')
    const exit = active?.container.querySelector('[data-testid="post-game-exit"]')

    expect(restart?.textContent).toBe(RESTART_LABEL)
    expect(restart?.getAttribute('aria-label')).toBe(RESTART_LABEL)
    expect(exit?.textContent).toBe(EXIT_LABEL)
    expect(exit?.getAttribute('aria-label')).toBe(EXIT_LABEL)
  })

  it('dispatches TAP_RESTART on restart click', () => {
    const store = goToPostGame()
    mountPostGame(store)

    click(active?.container.querySelector('[data-testid="post-game-restart"]'))

    expect(store.getState().screen).toBe('levels')
    expect(store.getState().currentLevel).toBe(1)
  })

  it('dispatches TAP_EXIT on exit click', () => {
    const store = goToPostGame()
    mountPostGame(store)

    click(active?.container.querySelector('[data-testid="post-game-exit"]'))

    expect(store.getState().screen).toBe('info')
  })
})

describe('VictoryScreen (win, R-8.5–R-8.8, AC-11, AC-12)', () => {
  it('reaches victory on success at level 10', () => {
    const store = goToVictory()
    expect(store.getState().screen).toBe('victory')
  })

  it('shows "ניצחת!" title with DOM order title → buttons → face (AC-12)', () => {
    mountVictory(goToVictory())

    const children = Array.from(
      active?.container.querySelector('[data-testid="terminal-screen"]')?.children ?? [],
    )

    expect(children[0]?.getAttribute('data-testid')).toBe('victory-title')
    expect(children[1]?.getAttribute('data-testid')).toBe('terminal-buttons')
    expect(children[2]?.tagName).toBe('svg')

    expect(children[0]?.textContent).toBe(WIN_TITLE)
  })

  it('shows a happy poo face', () => {
    mountVictory(goToVictory())

    const svg = active?.container.querySelector('[data-testid="terminal-screen"] svg')
    const moodPath = svg?.querySelector('path[stroke="#3B2412"]')
    expect(moodPath?.getAttribute('d')).toContain('M16.6 26.4')
  })

  it('has restart and exit buttons with accessible labels (NFR-5)', () => {
    mountVictory(goToVictory())

    const restart = active?.container.querySelector('[data-testid="victory-restart"]')
    const exit = active?.container.querySelector('[data-testid="victory-exit"]')

    expect(restart?.textContent).toBe(RESTART_LABEL)
    expect(restart?.getAttribute('aria-label')).toBe(RESTART_LABEL)
    expect(exit?.textContent).toBe(EXIT_LABEL)
    expect(exit?.getAttribute('aria-label')).toBe(EXIT_LABEL)
  })

  it('dispatches TAP_RESTART on restart click', () => {
    const store = goToVictory()
    mountVictory(store)

    click(active?.container.querySelector('[data-testid="victory-restart"]'))

    expect(store.getState().screen).toBe('levels')
    expect(store.getState().currentLevel).toBe(1)
  })

  it('dispatches TAP_EXIT on exit click', () => {
    const store = goToVictory()
    mountVictory(store)

    click(active?.container.querySelector('[data-testid="victory-exit"]'))

    expect(store.getState().screen).toBe('info')
  })
})
