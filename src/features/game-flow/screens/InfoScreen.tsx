import { buildRetryCopy, INFO_CTA } from '../copy'
import { useGameFlowDispatch } from '../store/game-flow-context'

export function InfoScreen() {
  const dispatch = useGameFlowDispatch()

  return (
    <main
      data-testid="info-screen"
      className="mx-auto flex min-h-dvh w-full max-w-prose flex-col items-center justify-center gap-8 px-6 py-10 text-center"
    >
      <p
        data-testid="info-copy"
        className="text-pretty text-lg leading-relaxed text-stone-700"
      >
        {buildRetryCopy()}
      </p>

      <button
        type="button"
        data-testid="info-cta"
        onClick={() => dispatch({ type: 'TAP_START' })}
        className="inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-2xl bg-amber-600 px-10 py-3 text-xl font-bold text-white transition hover:bg-amber-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700"
      >
        {INFO_CTA}
      </button>
    </main>
  )
}
