import { describe, expect, it } from 'vitest'
import type { GameFlowEvent, Screen } from './events'
import { EVENT_TYPES, SCREENS } from './events'
import { transition, type TransitionInput } from './transitions'

const CONTEXTS: readonly Omit<TransitionInput, 'screen'>[] = [
  { phase: 'idle', currentLevel: 1, strikesByLevel: {}, lastOutcome: null },
  { phase: 'idle', currentLevel: 12, strikesByLevel: {}, lastOutcome: 'success' },
  { phase: 'idle', currentLevel: 1, strikesByLevel: { 1: 3 }, lastOutcome: null },
  { phase: 'idle', currentLevel: 1, strikesByLevel: { 1: 4 }, lastOutcome: null },
  { phase: 'idle', currentLevel: 1, strikesByLevel: { 1: 5 }, lastOutcome: 'failure' },
]

function eventsForScreen(): readonly GameFlowEvent[] {
  const base: GameFlowEvent[] = []
  for (const type of EVENT_TYPES) {
    if (type === 'SELECT_LEVEL') {
      base.push({ type, levelId: 1 }, { type, levelId: 12 })
      continue
    }
    if (type === 'ROUND_ENDED') {
      base.push(
        { type, outcome: 'success', remainingMs: 0, collectedCount: 0 },
        { type, outcome: 'failure', remainingMs: 0, collectedCount: 0 },
      )
      continue
    }
    base.push({ type } as GameFlowEvent)
  }
  return base
}

function exploreGraph(): {
  readonly outgoing: Record<Screen, Set<Screen>>
  readonly reachable: Set<Screen>
} {
  const outgoing = Object.fromEntries(
    SCREENS.map((screen) => [screen, new Set<Screen>()]),
  ) as Record<Screen, Set<Screen>>

  for (const screen of SCREENS) {
    for (const ev of eventsForScreen()) {
      for (const ctx of CONTEXTS) {
        const result = transition({ ...ctx, screen }, ev)
        if (result.next !== null) {
          outgoing[screen].add(result.next)
        }
      }
    }
  }

  const reachable = new Set<Screen>(['loading'])
  const queue: Screen[] = ['loading']
  while (queue.length > 0) {
    const current = queue.shift()
    if (!current) break
    for (const next of outgoing[current]) {
      if (!reachable.has(next)) {
        reachable.add(next)
        queue.push(next)
      }
    }
  }

  return { outgoing, reachable }
}

describe('dead-end audit (AC-14, R-9.3)', () => {
  it('reaches every screen from loading', () => {
    const { reachable } = exploreGraph()
    expect([...reachable].sort()).toEqual([...SCREENS].sort())
  })

  it('gives every reachable screen at least one outgoing transition', () => {
    const { outgoing, reachable } = exploreGraph()
    for (const screen of reachable) {
      expect(
        outgoing[screen].size,
        `${screen} has no outgoing transition`,
      ).toBeGreaterThan(0)
    }
  })

  it('gives both terminal screens exactly the restart/exit exits', () => {
    const { outgoing } = exploreGraph()
    expect([...outgoing.postGame].sort()).toEqual(['info', 'levels'])
    expect([...outgoing.victory].sort()).toEqual(['info', 'levels'])
  })

  it('never points a screen at an unknown target', () => {
    const { outgoing } = exploreGraph()
    const screens = new Set<string>(SCREENS)
    for (const [screen, targets] of Object.entries(outgoing)) {
      for (const target of targets) {
        expect(screens.has(target), `${screen} → ${target}`).toBe(true)
      }
    }
  })
})
