import { createFileRoute } from '@tanstack/react-router'
import { PostLevelScreen } from '../features/game-flow/screens/PostLevelScreen'
import { ScreenGate } from '../features/game-flow/screens/ScreenGate'

export const Route = createFileRoute('/result')({
  component: () => (
    <ScreenGate allowed={['postLevel']}>
      <PostLevelScreen />
    </ScreenGate>
  ),
})
