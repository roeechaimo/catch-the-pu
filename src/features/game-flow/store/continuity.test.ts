import { describe, expect, it } from 'vitest'
import type { StoreApi } from 'zustand/vanilla'
import { createGameFlowStore, type GameFlowStore } from './game-flow.store'
import { generatePieceLocations, getLevel, LEVELS } from './level-config'

function makeStore(): StoreApi<GameFlowStore> {
  return createGameFlowStore()
}

function advanceToLevel(store: StoreApi<GameFlowStore>, targetLevel: number): void {
  let guard = 0
  while (store.getState().currentLevel < targetLevel) {
    guard += 1
    if (guard > 500) throw new Error('advanceToLevel did not converge')

    const { currentLevel, screen, dispatch } = store.getState()

    if (screen === 'loading') {
      dispatch({ type: 'ASSETS_READY' })
    } else if (screen === 'info') {
      dispatch({ type: 'TAP_START' })
    } else if (screen === 'levels') {
      dispatch({ type: 'SELECT_LEVEL', levelId: currentLevel })
    } else if (screen === 'preGame') {
      dispatch({ type: 'INTRO_COMPLETE' })
    } else if (screen === 'game') {
      store.getState().settleRound('success')
    } else if (screen === 'postLevel') {
      dispatch({ type: 'RESULT_ACK' })
    } else {
      throw new Error(`advanceToLevel reached unexpected screen ${screen}`)
    }
  }

  let drain = 0
  while (store.getState().screen !== 'levels') {
    drain += 1
    if (drain > 50) throw new Error('advanceToLevel could not return to levels')
    const { screen, dispatch } = store.getState()
    if (screen === 'postLevel') {
      dispatch({ type: 'RESULT_ACK' })
      continue
    }
    throw new Error(`advanceToLevel drain hit unexpected screen ${screen}`)
  }
}

function enterPreGame(store: StoreApi<GameFlowStore>, levelId: number): void {
  if (levelId !== 1) {
    advanceToLevel(store, levelId)
  }
  const api = store.getState()
  if (api.screen === 'loading') api.dispatch({ type: 'ASSETS_READY' })
  if (store.getState().screen === 'info') store.getState().dispatch({ type: 'TAP_START' })
  store.getState().dispatch({ type: 'SELECT_LEVEL', levelId })
}

describe('continuity invariant (R-4.6 / R-5.4, AC-5)', () => {
  it('generates exactly target pieces for every level', () => {
    for (const level of LEVELS) {
      const store = makeStore()
      store.getState().startRound(level.id)

      expect(store.getState().round?.pieceLocations, `level ${level.id}`).toHaveLength(
        level.target,
      )
      expect(store.getState().round?.levelId).toBe(level.id)
    }
  })

  it('resolves piece locations once, at round start, and never recomputes them', () => {
    const store = makeStore()
    enterPreGame(store, 1)

    const beforeIntro = store.getState().round?.pieceLocations

    store.getState().dispatch({ type: 'INTRO_COMPLETE' })

    const afterIntro = store.getState().round?.pieceLocations

    expect(afterIntro).toBe(beforeIntro)
  })

  it('hands the identical coordinate objects to the pre-game reveal and the game render', () => {
    const store = makeStore()
    enterPreGame(store, 1)

    const preGameLocations = store.getState().round?.pieceLocations
    if (!preGameLocations) throw new Error('round not started')

    store.getState().dispatch({ type: 'INTRO_COMPLETE' })

    const gameLocations = store.getState().round?.pieceLocations
    if (!gameLocations) throw new Error('round lost')

    expect(gameLocations).toHaveLength(preGameLocations.length)
    for (const [index, piece] of preGameLocations.entries()) {
      expect(gameLocations[index], `piece ${index}`).toBe(piece)
      expect(gameLocations[index]?.id).toBe(piece.id)
      expect(gameLocations[index]?.x).toBe(piece.x)
      expect(gameLocations[index]?.y).toBe(piece.y)
    }
  })

  it('keeps the same coordinate set after collection updates the count', () => {
    const store = makeStore()
    enterPreGame(store, 1)
    store.getState().dispatch({ type: 'INTRO_COMPLETE' })

    const before = store.getState().round?.pieceLocations
    const first = before?.[0]
    if (!first) throw new Error('no pieces')

    store.getState().collectPiece(first.id)

    const after = store.getState().round?.pieceLocations
    expect(after).toBe(before)
    expect(store.getState().round?.collectedCount).toBe(1)
  })

  it('matches the pure generator output for a given level', () => {
    const level = getLevel(4)
    if (!level) throw new Error('missing level 4')

    const store = makeStore()
    enterPreGame(store, 4)

    expect(store.getState().round?.pieceLocations).toEqual(generatePieceLocations(level))
  })
})

describe('collectPiece', () => {
  it('ignores unknown piece ids', () => {
    const store = makeStore()
    enterPreGame(store, 1)
    store.getState().dispatch({ type: 'INTRO_COMPLETE' })

    store.getState().collectPiece('not-a-real-piece')

    expect(store.getState().round?.collectedCount).toBe(0)
  })

  it('ignores duplicate collection of the same piece', () => {
    const store = makeStore()
    enterPreGame(store, 1)
    store.getState().dispatch({ type: 'INTRO_COMPLETE' })

    const piece = store.getState().round?.pieceLocations[0]
    if (!piece) throw new Error('no pieces')

    store.getState().collectPiece(piece.id)
    store.getState().collectPiece(piece.id)

    expect(store.getState().round?.collectedCount).toBe(1)
  })

  it('ignores collection before the round is active', () => {
    const store = makeStore()
    enterPreGame(store, 1)

    const piece = store.getState().round?.pieceLocations[0]
    if (!piece) throw new Error('no pieces')

    store.getState().collectPiece(piece.id)

    expect(store.getState().round?.collectedCount).toBe(0)
  })

  it('ignores collection after settlement', () => {
    const store = makeStore()
    enterPreGame(store, 1)
    store.getState().dispatch({ type: 'INTRO_COMPLETE' })
    store.getState().settleRound('success')

    const piece = store.getState().round?.pieceLocations[0]
    if (!piece) throw new Error('no pieces')

    store.getState().collectPiece(piece.id)

    expect(store.getState().round?.collectedCount).toBe(0)
  })

  it('counts up to the level target', () => {
    const store = makeStore()
    enterPreGame(store, 1)
    store.getState().dispatch({ type: 'INTRO_COMPLETE' })

    const pieces = store.getState().round?.pieceLocations
    if (!pieces) throw new Error('no pieces')

    for (const piece of pieces) {
      store.getState().collectPiece(piece.id)
    }

    expect(store.getState().round?.collectedCount).toBe(pieces.length)
    expect(pieces.length).toBe(getLevel(1)?.target)
  })
})
