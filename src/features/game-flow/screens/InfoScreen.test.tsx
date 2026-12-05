// @vitest-environment happy-dom
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { createGameFlowStore } from '../store/game-flow.store'
import { GameFlowStoreProvider } from '../store/game-flow-context'
import { MAX_ATTEMPTS_PER_LEVEL } from '../store/level-config'
import { buildRetryCopy } from '../copy'
import { InfoScreen } from './InfoScreen'
import { click, render, type Rendered } from '../../../test/render'

const VERBATIM = readFileSync(
  join(import.meta.dirname, '../__fixtures__/info-copy.txt'),
  'utf8',
)

let active: Rendered | null = null

afterEach(() => {
  active?.unmount()
  active = null
})

describe('InfoScreen (R-2.2, R-2.5, AC-2)', () => {
  it('renders the instruction copy character-for-character', () => {
    active = render(
      <GameFlowStoreProvider store={createGameFlowStore()}>
        <InfoScreen />
      </GameFlowStoreProvider>,
    )

    expect(active.container.querySelector('[data-testid="info-copy"]')?.textContent).toBe(
      VERBATIM,
    )
  })

  it('derives the attempt limit from MAX_ATTEMPTS_PER_LEVEL so copy and code cannot drift', () => {
    expect(MAX_ATTEMPTS_PER_LEVEL).toBe(5)
    expect(buildRetryCopy()).toBe(VERBATIM)
    expect(buildRetryCopy(9)).toContain('עד 9 ניסיונות')
  })

  it('exposes a primary CTA of at least 44x44 CSS pixels', () => {
    active = render(
      <GameFlowStoreProvider store={createGameFlowStore()}>
        <InfoScreen />
      </GameFlowStoreProvider>,
    )

    const cta = active.container.querySelector('[data-testid="info-cta"]')
    expect(cta?.textContent).toBe('התחל')
    expect(cta?.className).toContain('min-h-11')
    expect(cta?.className).toContain('min-w-11')
  })

  it('dispatches TAP_START and reaches the levels screen without navigating (AC-2)', () => {
    const store = createGameFlowStore()
    store.getState().dispatch({ type: 'ASSETS_READY' })
    expect(store.getState().screen).toBe('info')

    active = render(
      <GameFlowStoreProvider store={store}>
        <InfoScreen />
      </GameFlowStoreProvider>,
    )

    click(active.container.querySelector('[data-testid="info-cta"]'))

    expect(store.getState().screen).toBe('levels')
  })

  it('never navigates: the FSM is the only navigation authority (design §3.1)', () => {
    const source = readFileSync(join(import.meta.dirname, './InfoScreen.tsx'), 'utf8')

    expect(source).not.toContain('@tanstack/react-router')
    expect(source).not.toContain('navigate(')
    expect(source).toContain("dispatch({ type: 'TAP_START' })")
  })
})
