import type { LevelId } from '../store/level-config'
import {
  isFinalLevel,
  isPlayableLevel,
  outcomeIs,
  strikeLimitExceeded,
} from './guards'
import type {
  ExtractEvent,
  GameFlowEvent,
  GameFlowEventType,
  Outcome,
  Phase,
  Screen,
} from './events'

export type TransitionEffect =
  | { readonly type: 'START_ROUND'; readonly levelId: LevelId }
  | { readonly type: 'INCREMENT_STRIKES'; readonly levelId: LevelId }
  | { readonly type: 'ADVANCE_LEVEL' }
  | { readonly type: 'RESET_PROGRESS' }
  | { readonly type: 'START_TIMER' }
  | { readonly type: 'SET_LOAD_ERROR'; readonly value: boolean }

export interface TransitionContext {
  readonly currentLevel: LevelId
  readonly strikesForCurrent: number
  readonly isFinal: boolean
}

export interface TransitionResult {
  readonly next: Screen | null
  readonly phase?: Phase
  readonly effects: readonly TransitionEffect[]
}

export interface TransitionInput {
  readonly screen: Screen
  readonly phase: Phase
  readonly currentLevel: LevelId
  readonly strikesByLevel: Readonly<Record<LevelId, number>>
  readonly lastOutcome: Outcome | null
}

type TransitionFn<E extends GameFlowEventType> = (
  ev: ExtractEvent<E>,
  ctx: TransitionContext,
) => TransitionResult

export type TransitionTable = {
  readonly [S in Screen]: {
    readonly [E in GameFlowEventType]?: TransitionFn<E>
  }
}

export type Pair<S extends Screen, E extends GameFlowEventType> = `${S}:${E}`

export const ALLOWED_IDLE_PAIRS = {
  loading: [
    'TAP_START',
    'SELECT_LEVEL',
    'INTRO_COMPLETE',
    'ROUND_ENDED',
    'RESULT_ACK',
    'TAP_RESTART',
    'TAP_EXIT',
  ],
  info: [
    'ASSETS_READY',
    'LOAD_TIMEOUT',
    'LOAD_RETRY',
    'SELECT_LEVEL',
    'INTRO_COMPLETE',
    'ROUND_ENDED',
    'RESULT_ACK',
    'TAP_RESTART',
    'TAP_EXIT',
  ],
  levels: [
    'ASSETS_READY',
    'LOAD_TIMEOUT',
    'LOAD_RETRY',
    'TAP_START',
    'INTRO_COMPLETE',
    'ROUND_ENDED',
    'RESULT_ACK',
    'TAP_RESTART',
    'TAP_EXIT',
  ],
  preGame: [
    'ASSETS_READY',
    'LOAD_TIMEOUT',
    'LOAD_RETRY',
    'TAP_START',
    'SELECT_LEVEL',
    'ROUND_ENDED',
    'RESULT_ACK',
    'TAP_RESTART',
    'TAP_EXIT',
  ],
  game: [
    'ASSETS_READY',
    'LOAD_TIMEOUT',
    'LOAD_RETRY',
    'TAP_START',
    'SELECT_LEVEL',
    'INTRO_COMPLETE',
    'RESULT_ACK',
    'TAP_RESTART',
    'TAP_EXIT',
  ],
  postLevel: [
    'ASSETS_READY',
    'LOAD_TIMEOUT',
    'LOAD_RETRY',
    'TAP_START',
    'SELECT_LEVEL',
    'INTRO_COMPLETE',
    'ROUND_ENDED',
    'TAP_RESTART',
    'TAP_EXIT',
  ],
  postGame: [
    'ASSETS_READY',
    'LOAD_TIMEOUT',
    'LOAD_RETRY',
    'TAP_START',
    'SELECT_LEVEL',
    'INTRO_COMPLETE',
    'ROUND_ENDED',
    'RESULT_ACK',
  ],
  victory: [
    'ASSETS_READY',
    'LOAD_TIMEOUT',
    'LOAD_RETRY',
    'TAP_START',
    'SELECT_LEVEL',
    'INTRO_COMPLETE',
    'ROUND_ENDED',
    'RESULT_ACK',
  ],
} as const satisfies { readonly [S in Screen]: readonly GameFlowEventType[] }

const IDLE_RESULT: TransitionResult = { next: null, effects: [] }

function failureDestination(
  ctx: TransitionContext,
): { readonly next: Screen; readonly effects: readonly TransitionEffect[] } {
  const strikesAfter = ctx.strikesForCurrent + 1
  return strikeLimitExceeded(strikesAfter)
    ? {
        next: 'postGame',
        effects: [{ type: 'INCREMENT_STRIKES', levelId: ctx.currentLevel }],
      }
    : {
        next: 'postLevel',
        effects: [{ type: 'INCREMENT_STRIKES', levelId: ctx.currentLevel }],
      }
}

export const transitionTable = {
  loading: {
    ASSETS_READY: () => ({
      next: 'info',
      phase: 'idle',
      effects: [{ type: 'SET_LOAD_ERROR', value: false }],
    }),
    LOAD_TIMEOUT: () => ({
      next: 'loading',
      phase: 'idle',
      effects: [{ type: 'SET_LOAD_ERROR', value: true }],
    }),
    LOAD_RETRY: () => ({
      next: 'loading',
      phase: 'idle',
      effects: [{ type: 'SET_LOAD_ERROR', value: false }],
    }),
  },
  info: {
    TAP_START: () => ({ next: 'levels', phase: 'idle', effects: [] }),
  },
  levels: {
    SELECT_LEVEL: (ev, ctx) =>
      isPlayableLevel(ev.levelId, ctx.currentLevel)
        ? {
            next: 'preGame',
            phase: 'idle',
            effects: [{ type: 'START_ROUND', levelId: ev.levelId }],
          }
        : IDLE_RESULT,
  },
  preGame: {
    INTRO_COMPLETE: () => ({
      next: 'game',
      phase: 'playing',
      effects: [{ type: 'START_TIMER' }],
    }),
  },
  game: {
    ROUND_ENDED: (ev, ctx) => {
      if (outcomeIs(ev.outcome, 'success')) {
        return ctx.isFinal
          ? { next: 'victory', phase: 'idle', effects: [] }
          : {
              next: 'postLevel',
              phase: 'roundEnd',
              effects: [{ type: 'ADVANCE_LEVEL' }],
            }
      }
      const failure = failureDestination(ctx)
      return {
        next: failure.next,
        phase: 'idle',
        effects: failure.effects,
      }
    },
  },
  postLevel: {
    RESULT_ACK: () => ({ next: 'levels', phase: 'idle', effects: [] }),
  },
  postGame: {
    TAP_RESTART: () => ({
      next: 'levels',
      phase: 'idle',
      effects: [{ type: 'RESET_PROGRESS' }],
    }),
    TAP_EXIT: () => ({ next: 'info', phase: 'idle', effects: [] }),
  },
  victory: {
    TAP_RESTART: () => ({
      next: 'levels',
      phase: 'idle',
      effects: [{ type: 'RESET_PROGRESS' }],
    }),
    TAP_EXIT: () => ({ next: 'info', phase: 'idle', effects: [] }),
  },
} satisfies TransitionTable

type Table = typeof transitionTable

type HandledOrIdle = {
  [S in Screen]:
    | Pair<S, keyof Table[S] & GameFlowEventType>
    | Pair<S, (typeof ALLOWED_IDLE_PAIRS)[S][number]>
}[Screen]

export type MissingTransition = Exclude<Pair<Screen, GameFlowEventType>, HandledOrIdle>

export type AssertNever<T extends never> = T

export type _AssertAllTransitionsCovered = AssertNever<MissingTransition>

type AnyRowFn = (ev: GameFlowEvent, ctx: TransitionContext) => TransitionResult

export function transition(
  input: TransitionInput,
  ev: GameFlowEvent,
): TransitionResult {
  const rows = transitionTable[input.screen] as Partial<
    Record<GameFlowEventType, AnyRowFn>
  >
  const row = rows[ev.type]

  if (!row) {
    if (import.meta.env.DEV) {
      console.warn(
        `[game-flow] ignored event ${ev.type} on screen ${input.screen} (no transition)`,
      )
    }
    return IDLE_RESULT
  }

  const ctx: TransitionContext = {
    currentLevel: input.currentLevel,
    strikesForCurrent: input.strikesByLevel[input.currentLevel] ?? 0,
    isFinal: isFinalLevel(input.currentLevel),
  }

  return row(ev, ctx)
}
