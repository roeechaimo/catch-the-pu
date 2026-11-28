import { PooGlyph } from '../components/PooGlyph'
import { TerminalScreen } from '../components/TerminalScreen'
import { EXIT_LABEL, RESTART_LABEL, WIN_TITLE } from '../copy'
import { useGameFlowDispatch } from '../store/game-flow-context'

export function VictoryScreen() {
  const dispatch = useGameFlowDispatch()

  return (
    <TerminalScreen
      title={WIN_TITLE}
      titleTestId="victory-title"
      mood="happy"
      buttons={[
        {
          testId: 'victory-restart',
          label: RESTART_LABEL,
          onClick: () => dispatch({ type: 'TAP_RESTART' }),
        },
        {
          testId: 'victory-exit',
          label: EXIT_LABEL,
          onClick: () => dispatch({ type: 'TAP_EXIT' }),
        },
      ]}
    >
      <PooGlyph size={178} mood="happy" />
    </TerminalScreen>
  )
}
