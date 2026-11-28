import { expect, test } from '@playwright/test'
import { centerOf, dragPiece, dragPieceByTouch } from './drag-piece'

test.describe('flow-happy (AC-1, AC-2, AC-3, AC-9)', () => {
  test('loading → info → levels → pre-game → game → post-level → levels with marker on 2', async ({
    page,
  }, testInfo) => {
    await page.goto('/')

    await expect(page.locator('[data-testid="loading-screen"]')).toBeVisible()
    await expect(page.locator('[data-testid="info-screen"]')).toBeVisible({ timeout: 5_000 })

    await expect(page.getByRole('button', { name: 'התחל' })).toBeVisible()
    await page.getByRole('button', { name: 'התחל' }).click()

    await expect(page.locator('[data-testid="levels-screen"]')).toBeVisible()
    await expect(page.locator('[data-testid="you-are-here"]')).toBeVisible()
    await expect(page.locator('[data-testid="level-1"]')).toHaveAttribute('data-state', 'current')

    await page.locator('[data-testid="level-1"]').click()

    await expect(page.locator('[data-testid="pre-game-screen"]')).toBeVisible()
    await expect(page.locator('[data-testid="pre-game-copy"]')).toBeVisible({ timeout: 15_000 })
    await expect(page.getByText('יאלה מתחילים')).toBeVisible()

    await expect(page.locator('[data-testid="game-screen"]')).toBeVisible({ timeout: 10_000 })

    const pieces = page.getByRole('button', { name: 'אסוף חתיכת קקי' })
    const bin = page.getByTestId('trash-can')
    const first = pieces.first()
    await expect(pieces).toHaveCount(8)
    await expect(first).toHaveCSS('cursor', /url\(.+glove-cursor\.png/)
    const origin = await centerOf(first)

    await first.click()
    await dragPiece(page, first, { x: origin.x + 15, y: origin.y + 55 })
    await expect(page.getByTestId('trash-count')).toHaveText('0')
    await expect(pieces).toHaveCount(8)
    await expect.poll(() => centerOf(first)).toEqual(origin)

    if (testInfo.project.use.hasTouch) {
      await dragPieceByTouch(page, first, bin)
    } else {
      await dragPiece(page, first, bin)
    }
    await expect(pieces).toHaveCount(7)
    await expect(page.getByTestId('trash-count')).toHaveText('1')
    await expect(pieces.first()).toHaveCSS('cursor', /url\(.+glove-cursor\.png/)
    await pieces.first().press('Enter')
    for (let i = 0; i < 6; i += 1) {
      await dragPiece(page, pieces.first(), bin)
    }

    await expect(page.locator('[data-testid="post-level-screen"]')).toBeVisible({ timeout: 5_000 })

    await expect(page.locator('[data-testid="levels-screen"]')).toBeVisible({ timeout: 10_000 })
    await expect(page.locator('[data-testid="you-are-here"]')).toBeVisible()
    await expect(page.locator('[data-testid="level-2"]')).toHaveAttribute('data-state', 'current')
  })
})
