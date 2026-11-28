import { DogGlyph } from '../components/DogGlyph'
import { PooGlyph } from '../components/PooGlyph'
import { buildRetryCopy, INFO_CTA, LOADING_TITLE } from '../copy'
import { useGameFlowDispatch } from '../store/game-flow-context'

export function InfoScreen() {
  const dispatch = useGameFlowDispatch()

  return (
    <main data-testid="info-screen" className="game-panel info-panel">
      <div className="info-illustration" aria-hidden="true">
        <DogGlyph size={174} />
        <PooGlyph size={53} />
      </div>
      <div className="info-copy">
        <h1 className="game-title">{LOADING_TITLE}</h1>
        <p data-testid="info-copy">{buildRetryCopy()}</p>
        <button
          type="button"
          data-testid="info-cta"
          onClick={() => dispatch({ type: 'TAP_START' })}
          className="game-button min-h-11 min-w-11"
        >
          {INFO_CTA}
        </button>
      </div>
    </main>
  )
}
