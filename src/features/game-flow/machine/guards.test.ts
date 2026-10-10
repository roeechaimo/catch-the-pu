import { describe, expect, it } from 'vitest'
import { LEVELS, STRIKE_LIMIT } from '../store/level-config'
import {
  isFinalLevel,
  isPlayableLevel,
  outcomeIs,
  strikeLimitExceeded,
  successWinsTie,
} from './guards'

describe('strikeLimitExceeded', () => {
  it('does not fire at exactly the limit (resolved Q-2)', () => {
    expect(strikeLimitExceeded(6)).toBe(false)
    expect(strikeLimitExceeded(STRIKE_LIMIT)).toBe(false)
  })

  it('fires on the 7th failure', () => {
    expect(strikeLimitExceeded(7)).toBe(true)
    expect(strikeLimitExceeded(STRIKE_LIMIT + 1)).toBe(true)
  })

  it('is false below the limit', () => {
    expect(strikeLimitExceeded(0)).toBe(false)
    expect(strikeLimitExceeded(5)).toBe(false)
  })
})

describe('isFinalLevel', () => {
  it('recognises level 10 as final on the real config', () => {
    expect(LEVELS).toHaveLength(10)
    expect(isFinalLevel(10)).toBe(true)
  })

  it('does not treat level 9 as final', () => {
    expect(isFinalLevel(9)).toBe(false)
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
