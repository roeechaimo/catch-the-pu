import { expect, test } from '@playwright/test'
import { dragPiece } from './drag-piece'

const TEST_QS = '?test=1'

test.describe('final level victory (AC-11)', () => {
  test('collecting all level 12 pieces shows the result before victory', async ({ page }) => {
    await page.goto(`/${TEST_QS}`)
    await expect(page.locator('[data-testid="info-screen"]')).toBeVisible({ timeout: 5_000 })
    await page.getByRole('button', { name: 'התחל' }).click()
    await expect(page.locator('[data-testid="levels-screen"]')).toBeVisible()

    await page.evaluate(() => {
      const store = (window as unknown as Record<string, unknown>).__gameFlowStore as {
        setState: (p: Record<string, unknown>) => void
      }
      store.setState({ currentLevel: 12 })
    })

    await expect(page.locator('[data-testid="level-12"]')).toHaveAttribute('data-state', 'current')
    await page.locator('[data-testid="level-12"]').click()
    await expect(page.locator('[data-testid="pre-game-screen"]')).toBeVisible()

    await expect(page.getByTestId('game-screen')).toBeVisible({ timeout: 15_000 })
    const bin = page.getByTestId('trash-can')
    const pieces = page.getByRole('button', { name: 'אסוף חתיכת קקי' })
    await expect(pieces).toHaveCount(26)
    for (let i = 0; i < 26; i += 1) {
      await dragPiece(page, pieces.first(), bin)
    }
    await expect(page.getByTestId('post-level-title')).toHaveText('הצלחת')
    await expect(page.getByTestId('trash-count')).toHaveText('26')

    await expect(page.locator('[data-testid="victory-title"]')).toBeVisible()
    await expect(page.getByText('ניצחת!')).toBeVisible()
    await expect(page.getByRole('button', { name: 'התחל מחדש' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'סיים' })).toBeVisible()
  })
})
