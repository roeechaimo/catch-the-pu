import { useEffect, useState } from 'react'
import { LOADING_TITLE } from '../copy'
import { useGameFlow, useGameFlowDispatch } from '../store/game-flow-context'
import { DogGlyph } from '../components/DogGlyph'
import { Loader } from '../components/Loader'
import { TrashCanGlyph } from '../components/TrashCan'

export const LOAD_TIMEOUT_MS = 8000
export const ASSETS_READY_MS = 900

export type ResolveAssets = () => Promise<unknown>

const defaultResolveAssets: ResolveAssets = () =>
  new Promise((resolve) => {
    setTimeout(resolve, ASSETS_READY_MS)
  })

export function LoadingScreen({ resolveAssets }: { resolveAssets?: ResolveAssets } = {}) {
  const dispatch = useGameFlowDispatch()
  const loadError = useGameFlow((state) => state.loadError)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let cancelled = false

    const fail = () => {
      if (!cancelled) dispatch({ type: 'LOAD_TIMEOUT' })
    }

    const timer = setTimeout(fail, LOAD_TIMEOUT_MS)

    void (resolveAssets ?? defaultResolveAssets)().then(
      () => {
        if (cancelled) return
        clearTimeout(timer)
        dispatch({ type: 'ASSETS_READY' })
      },
      fail,
    )

    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [dispatch, attempt, resolveAssets])

  return (
    <main
      data-testid="loading-screen"
      className="mx-auto flex min-h-dvh w-full max-w-prose flex-col items-center justify-center gap-6 px-6 py-10 text-center"
    >
      {loadError ? (
        <div
          data-testid="loading-error"
          role="alert"
          className="flex flex-col items-center gap-5"
        >
          <p className="text-lg font-semibold text-red-700">הטעינה נכשלה</p>
          <button
            type="button"
            data-testid="loading-retry"
            onClick={() => {
              setAttempt((value) => value + 1)
              dispatch({ type: 'LOAD_RETRY' })
            }}
            className="inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-2xl bg-amber-600 px-8 py-3 text-lg font-bold text-white transition hover:bg-amber-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700"
          >
            נסה שוב
          </button>
        </div>
      ) : (
        <>
          <Loader />
          <h1 className="text-4xl font-extrabold tracking-tight text-stone-800 sm:text-5xl">
            {LOADING_TITLE}
          </h1>
          <DogGlyph size={168} />
          <TrashCanGlyph size={96} />
        </>
      )}
    </main>
  )
}
