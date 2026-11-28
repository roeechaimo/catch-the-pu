import { createStore, type StoreApi } from 'zustand/vanilla'
import type { GameFlowEvent, Outcome, Phase, Screen } from '../machine/events'
import { transition, type TransitionEffect } from '../machine/transitions'
import type { LevelId, PieceCoord } from './level-config'
import {
  generatePieceLocations,
  getLevel,
  isFinalLevel,
  LEVELS,
  STRIKE_LIMIT,
} from './level-config'

export const PATH_BY_SCREEN: Record<Screen, string> = {
  loading: '/',
  info: '/info',
  levels: '/levels',
  preGame: '/play',
  game: '/play',
  postLevel: '/result',
  postGame: '/postgame',
  victory: '/victory',
}

export const LEGAL_SCREENS_BY_PATH: Readonly<Record<string, readonly Screen[]>> = {
  '/': ['loading'],
  '/info': ['info'],
  '/levels': ['levels'],
  '/play': ['preGame', 'game'],
  '/result': ['postLevel'],
  '/postgame': ['postGame'],
  '/victory': ['victory'],
}

export interface ResultSnapshot {
  readonly remainingMs: number
  readonly collectedCount: number
}

export interface ActiveRound {
  readonly levelId: LevelId
  readonly pieceLocations: readonly PieceCoord[]
  readonly collectedPieceIds: readonly string[]
  readonly collectedCount: number
  readonly remainingMs: number
  readonly status: 'preGame' | 'active' | 'settled'
  readonly outcome: Outcome | null
  readonly resultSnapshot: ResultSnapshot | null
}

export interface GameFlowState {
  readonly screen: Screen
  readonly phase: Phase
  readonly loadError: boolean
  readonly lastOutcome: Outcome | null
  readonly currentLevel: LevelId
  readonly strikesByLevel: Readonly<Record<LevelId, number>>
  readonly round: ActiveRound | null
}

export interface GameFlowActions {
  dispatch(event: GameFlowEvent): void
  startRound(levelId: LevelId): void
  tick(deltaMs: number): void
  collectPiece(pieceId: string): void
  settleRound(outcome: Outcome): void
  resetProgress(): void
  syncFromRoute(pathname: string): void
}

export type GameFlowStore = GameFlowState & GameFlowActions

export function initialState(): GameFlowState {
  return {
    screen: 'loading',
    phase: 'idle',
    loadError: false,
    lastOutcome: null,
    currentLevel: 1,
    strikesByLevel: {},
    round: null,
  }
}

function buildRound(levelId: LevelId): ActiveRound | null {
  const level = getLevel(levelId)
  if (!level) return null
  return {
    levelId,
    pieceLocations: generatePieceLocations(level),
    collectedPieceIds: [],
    collectedCount: 0,
    remainingMs: level.timeLimitMs,
    status: 'preGame',
    outcome: null,
    resultSnapshot: null,
  }
}

type MutableStatePatch = Partial<{
  -readonly [K in keyof GameFlowState]: GameFlowState[K]
}>

function applyEffect(
  effect: TransitionEffect,
  state: GameFlowStore,
  patch: MutableStatePatch,
): void {
  switch (effect.type) {
    case 'START_ROUND': {
      patch.round = buildRound(effect.levelId)
      return
    }
    case 'INCREMENT_STRIKES': {
      patch.strikesByLevel = {
        ...state.strikesByLevel,
        [effect.levelId]: (state.strikesByLevel[effect.levelId] ?? 0) + 1,
      }
      return
    }
    case 'ADVANCE_LEVEL': {
      patch.currentLevel = Math.min(state.currentLevel + 1, LEVELS.length)
      return
    }
    case 'RESET_PROGRESS': {
      patch.strikesByLevel = {}
      patch.currentLevel = 1
      patch.round = null
      patch.lastOutcome = null
      return
    }
    case 'START_TIMER': {
      patch.round = state.round ? { ...state.round, status: 'active' } : null
      return
    }
    case 'SET_LOAD_ERROR': {
      patch.loadError = effect.value
      return
    }
  }
}

function isActiveGameplay(state: GameFlowStore): boolean {
  return (
    state.screen === 'game' &&
    state.phase === 'playing' &&
    state.round !== null &&
    state.round.status === 'active' &&
    state.round.outcome === null
  )
}

export function createGameFlowStore(): StoreApi<GameFlowStore> {
  return createStore<GameFlowStore>((set, get) => ({
    ...initialState(),

    dispatch(event: GameFlowEvent): void {
      const state = get()
      const result = transition(state, event)
      if (result.next === null) return

      const patch: MutableStatePatch = {
        screen: result.next,
        phase: result.phase ?? 'idle',
      }

      if (event.type === 'ROUND_ENDED') {
        patch.lastOutcome = event.outcome
      }

      if (
        event.type === 'TAP_START' &&
        state.round?.status === 'settled'
      ) {
        // A terminal exit leaves the last run intact until Start begins a new one.
        applyEffect({ type: 'RESET_PROGRESS' }, state, patch)
      }

      for (const effect of result.effects) {
        applyEffect(effect, state, patch)
      }

      set(patch)
    },

    startRound(levelId: LevelId): void {
      const round = buildRound(levelId)
      if (!round) return
      set({ round })
    },

    tick(deltaMs: number): void {
      const state = get()
      if (!isActiveGameplay(state)) return
      const round = state.round
      if (!round) return
      const remainingMs = Math.max(0, round.remainingMs - Math.max(0, deltaMs))
      set({ round: { ...round, remainingMs } })
    },

    collectPiece(pieceId: string): void {
      const state = get()
      if (!isActiveGameplay(state)) return
      const round = state.round
      if (!round || round.remainingMs <= 0) return
      if (!round.pieceLocations.some((piece) => piece.id === pieceId)) return
      if (round.collectedPieceIds.includes(pieceId)) return

      const collectedPieceIds = [...round.collectedPieceIds, pieceId]
      set({
        round: {
          ...round,
          collectedPieceIds,
          collectedCount: collectedPieceIds.length,
        },
      })
    },

    settleRound(outcome: Outcome): void {
      const state = get()
      const round = state.round

      if (!round) return
      if (round.outcome !== null || round.status === 'settled') {
        if (import.meta.env.DEV) {
          console.warn('[game-flow] settleRound ignored — round already settled')
        }
        return
      }
      if (state.screen !== 'game') return

      const resultSnapshot: ResultSnapshot = {
        remainingMs: round.remainingMs,
        collectedCount: round.collectedCount,
      }

      set({
        round: { ...round, outcome, status: 'settled', resultSnapshot },
        phase: 'roundEnd',
        lastOutcome: outcome,
      })

      get().dispatch({
        type: 'ROUND_ENDED',
        outcome,
        remainingMs: resultSnapshot.remainingMs,
        collectedCount: resultSnapshot.collectedCount,
      })
    },

    resetProgress(): void {
      set({ strikesByLevel: {}, currentLevel: 1, round: null, lastOutcome: null })
    },

    syncFromRoute(pathname: string): void {
      const legal = LEGAL_SCREENS_BY_PATH[pathname]
      if (!legal) return
      const { screen } = get()
      if (legal.includes(screen) || screen === 'postLevel') return
      set({ screen: 'levels', phase: 'idle', round: null })
    },
  }))
}

export const selectStrikeCount = (state: GameFlowStore): number =>
  state.strikesByLevel[state.currentLevel] ?? 0

export const selectAttemptsRemaining = (state: GameFlowStore): number =>
  Math.max(0, 1 + STRIKE_LIMIT - selectStrikeCount(state))

export const selectIsFinalLevel = (state: GameFlowStore): boolean =>
  isFinalLevel(state.currentLevel)

export const selectSecondsRemaining = (state: GameFlowStore): number =>
  Math.ceil((state.round?.remainingMs ?? 0) / 1000)

export const selectRetryLimit = STRIKE_LIMIT
