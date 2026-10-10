import type { LevelId } from '../store/level-config'

export type Screen =
  | 'loading'
  | 'info'
  | 'levels'
  | 'preGame'
  | 'game'
  | 'postLevel'
  | 'postGame'
  | 'victory'

export type Phase = 'idle' | 'playing' | 'roundEnd' | 'transitioning'

export type Outcome = 'success' | 'failure'

export type GameFlowEvent =
  | { readonly type: 'ASSETS_READY' }
  | { readonly type: 'LOAD_TIMEOUT' }
  | { readonly type: 'LOAD_RETRY' }
  | { readonly type: 'TAP_START' }
  | { readonly type: 'SELECT_LEVEL'; readonly levelId: LevelId }
  | { readonly type: 'INTRO_COMPLETE' }
  | {
      readonly type: 'ROUND_ENDED'
      readonly outcome: Outcome
      readonly remainingMs: number
      readonly collectedCount: number
    }
  | { readonly type: 'RESULT_ACK' }
  | { readonly type: 'TAP_RESTART' }
  | { readonly type: 'TAP_EXIT' }

export type GameFlowEventType = GameFlowEvent['type']

export type ExtractEvent<T extends GameFlowEventType> = Extract<
  GameFlowEvent,
  { type: T }
>

export const SCREENS: readonly Screen[] = [
  'loading',
  'info',
  'levels',
  'preGame',
  'game',
  'postLevel',
  'postGame',
  'victory',
]

export const EVENT_TYPES: readonly GameFlowEventType[] = [
  'ASSETS_READY',
  'LOAD_TIMEOUT',
  'LOAD_RETRY',
  'TAP_START',
  'SELECT_LEVEL',
  'INTRO_COMPLETE',
  'ROUND_ENDED',
  'RESULT_ACK',
  'TAP_RESTART',
  'TAP_EXIT',
]
