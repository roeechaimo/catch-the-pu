import { createFileRoute } from '@tanstack/react-router'
import { PreGameScreen } from '../features/game-flow/screens/PreGameScreen'
import { GameScreen } from '../features/game-flow/screens/GameScreen'
import { ScreenGate } from '../features/game-flow/screens/ScreenGate'

export const Route = createFileRoute('/play')({
  component: () => (
    <>
      <ScreenGate allowed={['preGame']}>
        <PreGameScreen />
      </ScreenGate>
      <ScreenGate allowed={['game']}>
        <GameScreen />
      </ScreenGate>
    </>
  ),
})
