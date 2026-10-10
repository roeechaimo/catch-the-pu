import { createFileRoute } from '@tanstack/react-router'
import { PostGameScreen } from '../features/game-flow/screens/PostGameScreen'
import { ScreenGate } from '../features/game-flow/screens/ScreenGate'

export const Route = createFileRoute('/postgame')({
  component: () => (
    <ScreenGate allowed={['postGame']}>
      <PostGameScreen />
    </ScreenGate>
  ),
})
