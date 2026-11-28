import { useEffect, useState } from 'react'
import { LOADING_TITLE } from '../copy'
import { useGameFlow, useGameFlowDispatch } from '../store/game-flow-context'
import { PooGlyph } from '../components/PooGlyph'
import { DogGlyph } from '../components/DogGlyph'
import { Loader } from '../components/Loader'
import { TrashCanGlyph } from '../components/TrashCan'

export const LOAD_TIMEOUT_MS = 8000
export const ASSETS_READY_MS = 900

export type ResolveAssets = (onProgress: (percent: number) => void) => Promise<unknown>

const art = Object.values(import.meta.glob<string>('../art/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
}))

const defaultResolveAssets: ResolveAssets = (onProgress) => {
  let loaded = 0
  onProgress(0)

  return Promise.all([
    new Promise((resolve) => setTimeout(resolve, ASSETS_READY_MS)),
    ...art.map(async (src) => {
      const image = new Image()
      image.src = src
      await image.decode()
      loaded += 1
      onProgress(Math.round(loaded / art.length * 100))
    }),
  ])
}

export function LoadingScreen({ resolveAssets }: { resolveAssets?: ResolveAssets } = {}) {
  const dispatch = useGameFlowDispatch()
  const loadError = useGameFlow((state) => state.loadError)
  const [attempt, setAttempt] = useState(0)
  const [progress, setProgress] = useState<number>()

  useEffect(() => {
    let finished = false

    const fail = () => {
      if (finished) return
      finished = true
      clearTimeout(timer)
      dispatch({ type: 'LOAD_TIMEOUT' })
    }

    const timer = setTimeout(fail, LOAD_TIMEOUT_MS)

    void (resolveAssets ?? defaultResolveAssets)((percent) => {
      if (!finished) setProgress(percent)
    }).then(
      () => {
        if (finished) return
        finished = true
        clearTimeout(timer)
        dispatch({ type: 'ASSETS_READY' })
      },
      fail,
    )

    return () => {
      finished = true
      clearTimeout(timer)
    }
  }, [dispatch, attempt, resolveAssets])

  return (
    <main
      data-testid="loading-screen"
      className="game-panel loading-panel"
    >
      {loadError ? (
        <div
          data-testid="loading-error"
          role="alert"
          className="flex flex-col items-center gap-5"
        >
          <p className="text-xl font-bold">הטעינה נכשלה</p>
          <button
            type="button"
            data-testid="loading-retry"
            onClick={() => {
              setProgress(undefined)
              setAttempt((value) => value + 1)
              dispatch({ type: 'LOAD_RETRY' })
            }}
            className="game-button min-h-11 min-w-11"
          >
            נסה שוב
          </button>
        </div>
      ) : (
        <>
          <Loader progress={progress} />
          <h1 className="game-title">{LOADING_TITLE}</h1>
          <div className="loading-dog">
            <DogGlyph size={226} />
            <PooGlyph size={48} />
          </div>
          <TrashCanGlyph size={86} />
        </>
      )}
    </main>
  )
}
