import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { GameFlowEvent } from './events'
import { EVENT_TYPES, SCREENS } from './events'
import {
  transition,
  transitionTable,
  type TransitionInput,
  type TransitionResult,
} from './transitions'

function makeEvent(type: GameFlowEvent['type']): GameFlowEvent {
  switch (type) {
    case 'ASSETS_READY':
    case 'LOAD_TIMEOUT':
    case 'LOAD_RETRY':
    case 'TAP_START':
    case 'INTRO_COMPLETE':
    case 'RESULT_ACK':
    case 'TAP_RESTART':
    case 'TAP_EXIT':
      return { type }
    case 'SELECT_LEVEL':
      return { type, levelId: 1 }
    case 'ROUND_ENDED':
      return { type, outcome: 'success', remainingMs: 10_000, collectedCount: 1 }
  }
}

const BASE_INPUT: TransitionInput = {
  screen: 'loading',
  phase: 'idle',
  currentLevel: 1,
  strikesByLevel: {},
  lastOutcome: null,
}

type Expected = {
  readonly next: string | null
  readonly effectTypes: readonly string[]
}

const CANONICAL_MATRIX: Record<string, Expected> = {
  'loading:ASSETS_READY': { next: 'info', effectTypes: ['SET_LOAD_ERROR'] },
  'loading:LOAD_TIMEOUT': { next: 'loading', effectTypes: ['SET_LOAD_ERROR'] },
  'loading:LOAD_RETRY': { next: 'loading', effectTypes: ['SET_LOAD_ERROR'] },
  'loading:TAP_START': { next: null, effectTypes: [] },
  'loading:SELECT_LEVEL': { next: null, effectTypes: [] },
  'loading:INTRO_COMPLETE': { next: null, effectTypes: [] },
  'loading:ROUND_ENDED': { next: null, effectTypes: [] },
  'loading:RESULT_ACK': { next: null, effectTypes: [] },
  'loading:TAP_RESTART': { next: null, effectTypes: [] },
  'loading:TAP_EXIT': { next: null, effectTypes: [] },

  'info:ASSETS_READY': { next: null, effectTypes: [] },
  'info:LOAD_TIMEOUT': { next: null, effectTypes: [] },
  'info:LOAD_RETRY': { next: null, effectTypes: [] },
  'info:TAP_START': { next: 'levels', effectTypes: [] },
  'info:SELECT_LEVEL': { next: null, effectTypes: [] },
  'info:INTRO_COMPLETE': { next: null, effectTypes: [] },
  'info:ROUND_ENDED': { next: null, effectTypes: [] },
  'info:RESULT_ACK': { next: null, effectTypes: [] },
  'info:TAP_RESTART': { next: null, effectTypes: [] },
  'info:TAP_EXIT': { next: null, effectTypes: [] },

  'levels:ASSETS_READY': { next: null, effectTypes: [] },
  'levels:LOAD_TIMEOUT': { next: null, effectTypes: [] },
  'levels:LOAD_RETRY': { next: null, effectTypes: [] },
  'levels:TAP_START': { next: null, effectTypes: [] },
  'levels:SELECT_LEVEL': { next: 'preGame', effectTypes: ['START_ROUND'] },
  'levels:INTRO_COMPLETE': { next: null, effectTypes: [] },
  'levels:ROUND_ENDED': { next: null, effectTypes: [] },
  'levels:RESULT_ACK': { next: null, effectTypes: [] },
  'levels:TAP_RESTART': { next: null, effectTypes: [] },
  'levels:TAP_EXIT': { next: null, effectTypes: [] },

  'preGame:ASSETS_READY': { next: null, effectTypes: [] },
  'preGame:LOAD_TIMEOUT': { next: null, effectTypes: [] },
  'preGame:LOAD_RETRY': { next: null, effectTypes: [] },
  'preGame:TAP_START': { next: null, effectTypes: [] },
  'preGame:SELECT_LEVEL': { next: null, effectTypes: [] },
  'preGame:INTRO_COMPLETE': { next: 'game', effectTypes: ['START_TIMER'] },
  'preGame:ROUND_ENDED': { next: null, effectTypes: [] },
  'preGame:RESULT_ACK': { next: null, effectTypes: [] },
  'preGame:TAP_RESTART': { next: null, effectTypes: [] },
  'preGame:TAP_EXIT': { next: null, effectTypes: [] },

  'game:ASSETS_READY': { next: null, effectTypes: [] },
  'game:LOAD_TIMEOUT': { next: null, effectTypes: [] },
  'game:LOAD_RETRY': { next: null, effectTypes: [] },
  'game:TAP_START': { next: null, effectTypes: [] },
  'game:SELECT_LEVEL': { next: null, effectTypes: [] },
  'game:INTRO_COMPLETE': { next: null, effectTypes: [] },
  'game:ROUND_ENDED': { next: 'postLevel', effectTypes: [] },
  'game:RESULT_ACK': { next: null, effectTypes: [] },
  'game:TAP_RESTART': { next: null, effectTypes: [] },
  'game:TAP_EXIT': { next: null, effectTypes: [] },

  'postLevel:ASSETS_READY': { next: null, effectTypes: [] },
  'postLevel:LOAD_TIMEOUT': { next: null, effectTypes: [] },
  'postLevel:LOAD_RETRY': { next: null, effectTypes: [] },
  'postLevel:TAP_START': { next: null, effectTypes: [] },
  'postLevel:SELECT_LEVEL': { next: null, effectTypes: [] },
  'postLevel:INTRO_COMPLETE': { next: null, effectTypes: [] },
  'postLevel:ROUND_ENDED': { next: null, effectTypes: [] },
  'postLevel:RESULT_ACK': { next: 'levels', effectTypes: [] },
  'postLevel:TAP_RESTART': { next: null, effectTypes: [] },
  'postLevel:TAP_EXIT': { next: null, effectTypes: [] },

  'postGame:ASSETS_READY': { next: null, effectTypes: [] },
  'postGame:LOAD_TIMEOUT': { next: null, effectTypes: [] },
  'postGame:LOAD_RETRY': { next: null, effectTypes: [] },
  'postGame:TAP_START': { next: null, effectTypes: [] },
  'postGame:SELECT_LEVEL': { next: null, effectTypes: [] },
  'postGame:INTRO_COMPLETE': { next: null, effectTypes: [] },
  'postGame:ROUND_ENDED': { next: null, effectTypes: [] },
  'postGame:RESULT_ACK': { next: null, effectTypes: [] },
  'postGame:TAP_RESTART': { next: 'levels', effectTypes: ['RESET_PROGRESS'] },
  'postGame:TAP_EXIT': { next: 'info', effectTypes: [] },

  'victory:ASSETS_READY': { next: null, effectTypes: [] },
  'victory:LOAD_TIMEOUT': { next: null, effectTypes: [] },
  'victory:LOAD_RETRY': { next: null, effectTypes: [] },
  'victory:TAP_START': { next: null, effectTypes: [] },
  'victory:SELECT_LEVEL': { next: null, effectTypes: [] },
  'victory:INTRO_COMPLETE': { next: null, effectTypes: [] },
  'victory:ROUND_ENDED': { next: null, effectTypes: [] },
  'victory:RESULT_ACK': { next: null, effectTypes: [] },
  'victory:TAP_RESTART': { next: 'levels', effectTypes: ['RESET_PROGRESS'] },
  'victory:TAP_EXIT': { next: 'info', effectTypes: [] },
}

function run(screen: (typeof SCREENS)[number], type: (typeof EVENT_TYPES)[number]): TransitionResult {
  return transition({ ...BASE_INPUT, screen }, makeEvent(type))
}

beforeEach(() => {
  vi.spyOn(console, 'warn').mockImplementation(() => undefined)
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('transition table — exhaustive expected matrix', () => {
  it('covers every Screen × EventType pair (8 × 10 = 80)', () => {
    expect(Object.keys(CANONICAL_MATRIX)).toHaveLength(
      SCREENS.length * EVENT_TYPES.length,
    )
  })

  it('asserts the full matrix against an expected literal', () => {
    const seen: string[] = []

    for (const screen of SCREENS) {
      for (const type of EVENT_TYPES) {
        const key = `${screen}:${type}`
        const expected = CANONICAL_MATRIX[key]
        if (!expected) throw new Error(`no expected row for ${key}`)

        const actual = run(screen, type)
        seen.push(key)

        expect(actual.next, `${key} → next`).toBe(expected.next)
        expect(
          actual.effects.map((effect) => effect.type),
          `${key} → effects`,
        ).toEqual([...expected.effectTypes])
      }
    }

    expect(seen).toHaveLength(80)
    expect(new Set(seen).size).toBe(80)
  })

  it('never returns a next screen outside the Screen union', () => {
    const screens = new Set(SCREENS)
    for (const screen of SCREENS) {
      for (const type of EVENT_TYPES) {
        const { next } = run(screen, type)
        expect(next === null || screens.has(next)).toBe(true)
      }
    }
  })

  it('does not produce effects on illegal pairs', () => {
    for (const screen of SCREENS) {
      for (const type of EVENT_TYPES) {
        const key = `${screen}:${type}`
        if (CANONICAL_MATRIX[key]?.next !== null) continue
        const result = run(screen, type)
        expect(result.effects, `${key}`).toEqual([])
      }
    }
  })

  it('warns in dev for a stray event but never throws', () => {
    const result = transition({ ...BASE_INPUT, screen: 'info' }, {
      type: 'RESULT_ACK',
    })
    expect(result).toEqual({ next: null, effects: [] })
    expect(console.warn).toHaveBeenCalledTimes(1)
  })
})

describe('transition table — ROUND_ENDED guard branches', () => {
  function roundEnded(
    outcome: 'success' | 'failure',
    currentLevel: number,
    strikesForCurrent: number,
  ): TransitionResult {
    return transition(
      {
        ...BASE_INPUT,
        screen: 'game',
        currentLevel,
        strikesByLevel: { [currentLevel]: strikesForCurrent },
      },
      { type: 'ROUND_ENDED', outcome, remainingMs: 1_000, collectedCount: 1 },
    )
  }

  function acknowledge(outcome: 'success' | 'failure', level: number, strikes: number) {
    return transition(
      { ...BASE_INPUT, screen: 'postLevel', lastOutcome: outcome, currentLevel: level, strikesByLevel: { [level]: strikes } },
      { type: 'RESULT_ACK' },
    )
  }

  it.each([1, 10, 11])('advances level %s after showing the success result', (level) => {
    expect(roundEnded('success', level, 0).next).toBe('postLevel')
    expect(acknowledge('success', level, 0)).toEqual({
      next: 'levels', effects: [{ type: 'ADVANCE_LEVEL' }],
    })
  })

  it('shows the final level result before victory', () => {
    expect(roundEnded('success', 12, 0).next).toBe('postLevel')
    expect(acknowledge('success', 12, 0).next).toBe('victory')
  })

  it('records one strike on each failure and decides the destination after the result', () => {
    for (let strikes = 1; strikes <= 7; strikes += 1) {
      const result = roundEnded('failure', 1, strikes - 1)
      expect(result.next).toBe('postLevel')
      expect(result.effects).toEqual([{ type: 'INCREMENT_STRIKES', levelId: 1 }])
      expect(acknowledge('failure', 1, strikes).next).toBe(strikes === 7 ? 'postGame' : 'levels')
    }
  })
})
