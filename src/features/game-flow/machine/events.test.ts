import { describe, expect, it } from 'vitest'
import type { ExtractEvent, GameFlowEvent, GameFlowEventType } from './events'

type Equals<A, B> =
  (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false

type RoundEnded = ExtractEvent<'ROUND_ENDED'>
type SelectLevel = ExtractEvent<'SELECT_LEVEL'>

const roundEndedCarriesSnapshot: Equals<
  RoundEnded,
  {
    readonly type: 'ROUND_ENDED'
    readonly outcome: 'success' | 'failure'
    readonly remainingMs: number
    readonly collectedCount: number
  }
> = true

const selectLevelCarriesId: Equals<
  SelectLevel,
  { readonly type: 'SELECT_LEVEL'; readonly levelId: number }
> = true

const tapStartIsUnit: Equals<ExtractEvent<'TAP_START'>, { readonly type: 'TAP_START' }> = true

const eventTypeUnion: Equals<
  GameFlowEventType,
  | 'ASSETS_READY'
  | 'LOAD_TIMEOUT'
  | 'LOAD_RETRY'
  | 'TAP_START'
  | 'SELECT_LEVEL'
  | 'INTRO_COMPLETE'
  | 'ROUND_ENDED'
  | 'RESULT_ACK'
  | 'TAP_RESTART'
  | 'TAP_EXIT'
> = true

const eventIsDiscriminated: Equals<
  GameFlowEvent,
  | ExtractEvent<'ASSETS_READY'>
  | ExtractEvent<'LOAD_TIMEOUT'>
  | ExtractEvent<'LOAD_RETRY'>
  | ExtractEvent<'TAP_START'>
  | ExtractEvent<'SELECT_LEVEL'>
  | ExtractEvent<'INTRO_COMPLETE'>
  | ExtractEvent<'ROUND_ENDED'>
  | ExtractEvent<'RESULT_ACK'>
  | ExtractEvent<'TAP_RESTART'>
  | ExtractEvent<'TAP_EXIT'>
> = true

describe('GameFlowEvent discriminated union', () => {
  it('ROUND_ENDED carries the frozen settlement snapshot (plan §2.3)', () => {
    expect(roundEndedCarriesSnapshot).toBe(true)
  })

  it('SELECT_LEVEL carries the selected level id', () => {
    expect(selectLevelCarriesId).toBe(true)
  })

  it('narrows the union by the type tag', () => {
    expect(tapStartIsUnit).toBe(true)
    expect(eventIsDiscriminated).toBe(true)
  })

  it('exposes exactly 10 event types', () => {
    expect(eventTypeUnion).toBe(true)
  })
})
