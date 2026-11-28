// @vitest-environment happy-dom
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { act, useCallback } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createGameFlowStore } from '../store/game-flow.store'
import { GameFlowStoreProvider } from '../store/game-flow-context'
import { render, type Rendered } from '../../../test/render'
import {
  ASSETS_READY_MS,
  LOAD_TIMEOUT_MS,
  LoadingScreen,
  type ResolveAssets,
} from './LoadingScreen'

let active: Rendered | null = null

function mount(store = createGameFlowStore(), resolveAssets?: ResolveAssets) {
  function Harness() {
    const stable = useCallback(resolveAssets ?? (() => Promise.resolve()), [resolveAssets])
    return (
      <GameFlowStoreProvider store={store}>
        <LoadingScreen resolveAssets={stable} />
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

describe('LoadingScreen (R-1.1–R-1.7, AC-1)', () => {
  it('renders loader, title, dog and trash can in that vertical order (AC-1)', () => {
    mount()

    const nodes = Array.from(
      active?.container.querySelectorAll('[data-testid="loader"], h1, img') ?? [],
    )

    expect(nodes[0]?.getAttribute('data-testid')).toBe('loader')
    expect(nodes[1]?.tagName).toBe('H1')
    expect(nodes[1]?.textContent).toBe('תפוס את הקקי')
    expect(nodes[2]?.getAttribute('src')).toContain('dog.webp')
    expect(nodes[3]?.getAttribute('src')).toContain('piece.webp')
    expect(nodes[4]?.getAttribute('src')).toContain('bin.webp')
    expect(nodes).toHaveLength(5)
  })

  it('auto-dispatches ASSETS_READY once the assets resolve (R-1.6)', async () => {
    const store = mount(createGameFlowStore(), () => new Promise((r) => setTimeout(r, 250)))

    expect(store.getState().screen).toBe('loading')

    await act(async () => {
      await vi.advanceTimersByTimeAsync(250)
    })

    expect(store.getState().screen).toBe('info')
    expect(store.getState().loadError).toBe(false)
  })

  it('dispatches LOAD_TIMEOUT when assets never resolve (R-1.7)', async () => {
    const store = mount(createGameFlowStore(), () => new Promise(() => {}))

    await act(async () => {
      await vi.advanceTimersByTimeAsync(LOAD_TIMEOUT_MS)
    })

    expect(store.getState().loadError).toBe(true)
    expect(active?.container.querySelector('[data-testid="loading-error"]')).not.toBeNull()
  })

  it('keeps the retry prompt when assets resolve after the timeout', async () => {
    const store = mount(createGameFlowStore(), () => new Promise((resolve) => {
      setTimeout(resolve, LOAD_TIMEOUT_MS + 100)
    }))

    await act(async () => {
      await vi.advanceTimersByTimeAsync(LOAD_TIMEOUT_MS + 100)
    })

    expect(store.getState().screen).toBe('loading')
    expect(store.getState().loadError).toBe(true)
  })

  it('exposes a retry button that dispatches LOAD_RETRY and clears the error', async () => {
    let attempts = 0
    const store = createGameFlowStore()

    mount(store, () => {
      attempts += 1
      return attempts === 1 ? new Promise(() => {}) : Promise.resolve()
    })

    await act(async () => {
      await vi.advanceTimersByTimeAsync(LOAD_TIMEOUT_MS)
    })
    expect(store.getState().loadError).toBe(true)

    const retry = active?.container.querySelector('[data-testid="loading-retry"]')
    expect(retry?.className).toContain('min-h-11')
    expect(retry?.className).toContain('min-w-11')

    await act(async () => {
      retry?.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))
      await vi.advanceTimersByTimeAsync(0)
    })

    expect(store.getState().loadError).toBe(false)
    expect(store.getState().screen).toBe('info')
  })

  it('arms one timeout per mount and ignores it after success (StrictMode-safe)', async () => {
    const store = createGameFlowStore()
    const resolve: ResolveAssets = () => new Promise((r) => setTimeout(r, ASSETS_READY_MS))

    const first = render(
      <GameFlowStoreProvider store={store}>
        <LoadingScreen resolveAssets={resolve} />
      </GameFlowStoreProvider>,
    )
    first.unmount()

    active = render(
      <GameFlowStoreProvider store={store}>
        <LoadingScreen resolveAssets={resolve} />
      </GameFlowStoreProvider>,
    )

    await act(async () => {
      await vi.advanceTimersByTimeAsync(LOAD_TIMEOUT_MS + ASSETS_READY_MS)
    })

    expect(store.getState().screen).toBe('info')
    expect(store.getState().loadError).toBe(false)
  })

  it('never reads Date.now() or window during render (SSR safety, plan §6.1)', () => {
    const source = readFileSync(join(import.meta.dirname, './LoadingScreen.tsx'), 'utf8')
    const body = source.slice(source.indexOf('export function LoadingScreen'))

    expect(body).not.toContain('Date.now')
    expect(body).not.toContain('window.')
  })
})
