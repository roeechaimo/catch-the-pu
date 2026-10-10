import { PooGlyph } from '../components/PooGlyph'
import { TerminalScreen } from '../components/TerminalScreen'
import { EXIT_LABEL, LOSS_TITLE, RESTART_LABEL } from '../copy'
import { useGameFlowDispatch } from '../store/game-flow-context'

export function PostGameScreen() {
  const dispatch = useGameFlowDispatch()

  return (
    <TerminalScreen
      title={LOSS_TITLE}
      titleTestId="post-game-title"
      mood="sad"
      buttons={[
        {
          testId: 'post-game-restart',
          label: RESTART_LABEL,
          onClick: () => dispatch({ type: 'TAP_RESTART' }),
        },
        {
          testId: 'post-game-exit',
          label: EXIT_LABEL,
          onClick: () => dispatch({ type: 'TAP_EXIT' }),
        },
      ]}
    >
      <PooGlyph size={120} mood="sad" />
    </TerminalScreen>
  )
}
