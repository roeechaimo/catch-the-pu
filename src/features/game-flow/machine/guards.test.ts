import { describe, expect, it } from 'vitest'
import { LEVELS, MAX_ATTEMPTS_PER_LEVEL } from '../store/level-config'
import {
  isFinalLevel,
  isPlayableLevel,
  outcomeIs,
  attemptLimitReached,
  successWinsTie,
} from './guards'

describe('attemptLimitReached', () => {
  it('fires on the fifth failure and remains true above the limit', () => {
    expect(attemptLimitReached(5)).toBe(true)
    expect(attemptLimitReached(MAX_ATTEMPTS_PER_LEVEL + 1)).toBe(true)
  })

  it('is false below the limit', () => {
    expect(attemptLimitReached(0)).toBe(false)
    expect(attemptLimitReached(4)).toBe(false)
  })
})

describe('isFinalLevel', () => {
  it('recognises level 12 as final on the real config', () => {
    expect(LEVELS).toHaveLength(12)
    expect(isFinalLevel(12)).toBe(true)
  })

  it('keeps the preceding levels non-final', () => {
    expect(isFinalLevel(10)).toBe(false)
    expect(isFinalLevel(11)).toBe(false)
  })
})

describe('outcomeIs', () => {
  it('matches only the requested outcome', () => {
    expect(outcomeIs('success', 'success')).toBe(true)
    expect(outcomeIs('success', 'failure')).toBe(false)
    expect(outcomeIs('failure', 'failure')).toBe(true)
    expect(outcomeIs('failure', 'success')).toBe(false)
  })
})

describe('isPlayableLevel', () => {
  it('allows only the current level (R-3.6 / Q-5)', () => {
    expect(isPlayableLevel(4, 4)).toBe(true)
    expect(isPlayableLevel(3, 4)).toBe(false)
    expect(isPlayableLevel(5, 4)).toBe(false)
  })
})

describe('successWinsTie', () => {
  it('encodes success-wins-ties (resolved Q-6)', () => {
    expect(successWinsTie()).toBe(true)
  })
})
