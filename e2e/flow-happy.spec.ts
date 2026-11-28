import { expect, test } from '@playwright/test'

test.describe('flow-happy (AC-1, AC-2, AC-3, AC-9)', () => {
  test('loading → info → levels → pre-game → game → post-level → levels with marker on 2', async ({
    page,
  }) => {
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
    await expect(pieces).toHaveCount(8)
    await pieces.first().click()
    await expect(pieces).toHaveCount(7)
    await expect(page.getByTestId('trash-count')).toHaveText('1')
    await pieces.first().press('Enter')
    for (let i = 0; i < 6; i += 1) {
      await pieces.first().click()
    }

    await expect(page.locator('[data-testid="post-level-screen"]')).toBeVisible({ timeout: 5_000 })

    await expect(page.locator('[data-testid="levels-screen"]')).toBeVisible({ timeout: 10_000 })
    await expect(page.locator('[data-testid="you-are-here"]')).toBeVisible()
    await expect(page.locator('[data-testid="level-2"]')).toHaveAttribute('data-state', 'current')
  })
})
