import { expect, test, type Page } from '@playwright/test'

const TEST_QS = '?test=1'

async function assertNoHorizontalOverflow(page: Page): Promise<void> {
  const overflow = await page.evaluate(() => {
    return document.documentElement.scrollWidth > document.documentElement.clientWidth
  })
  expect(overflow, 'no horizontal overflow').toBe(false)
}

async function gotoInfo(page: Page): Promise<void> {
  await page.goto(`/${TEST_QS}`)
  await expect(page.locator('[data-testid="info-screen"]')).toBeVisible({ timeout: 5_000 })
}

async function gotoLevels(page: Page): Promise<void> {
  await gotoInfo(page)
  await page.getByRole('button', { name: 'התחל' }).click()
  await expect(page.locator('[data-testid="levels-screen"]')).toBeVisible()
}

async function gotoPostLevel(page: Page): Promise<void> {
  await gotoLevels(page)
  await page.locator('[data-testid="level-1"]').click()
  await expect(page.locator('[data-testid="pre-game-screen"]')).toBeVisible()
  await page.evaluate(() => {
    const store = (window as unknown as Record<string, unknown>).__gameFlowStore as {
      getState: () => {
        dispatch: (e: { type: string }) => void
        settleRound: (o: 'success') => void
      }
    }
    store.getState().dispatch({ type: 'INTRO_COMPLETE' })
    store.getState().settleRound('success')
  })
  await expect(page.locator('[data-testid="post-level-screen"]')).toBeVisible()
}

test.describe('RTL layout (AC-13, NFR-2, NFR-3)', () => {
  test('document is RTL on every screen', async ({ page }) => {
    await page.goto(`/${TEST_QS}`)
    await expect(page.locator('[data-testid="info-screen"]')).toBeVisible({ timeout: 5_000 })
    expect(await page.evaluate(() => document.dir)).toBe('rtl')
    expect(await page.evaluate(() => document.documentElement.lang)).toBe('he')

    await page.getByRole('button', { name: 'התחל' }).click()
    await expect(page.locator('[data-testid="levels-screen"]')).toBeVisible()
    expect(await page.evaluate(() => document.dir)).toBe('rtl')

    await page.locator('[data-testid="level-1"]').click()
    await expect(page.locator('[data-testid="pre-game-screen"]')).toBeVisible()
    expect(await page.evaluate(() => document.dir)).toBe('rtl')
  })

  test('outcome glyph sits left of the clock in RTL (flex auto-mirror)', async ({ page }) => {
    await gotoPostLevel(page)

    const clockRow = page.locator('[data-testid="post-level-clock-row"]')
    await expect(clockRow).toBeVisible()

    const positions = await clockRow.evaluate((row) => {
      const children = Array.from(row.children)
      return children.map((child) => {
        const rect = child.getBoundingClientRect()
        return { left: rect.left, right: rect.right }
      })
    })

    expect(positions.length).toBeGreaterThanOrEqual(3)
    const clock = positions[0]!
    const outcome = positions[2]!
    expect(outcome.right).toBeLessThanOrEqual(clock.left + 1)
  })

  test('no horizontal overflow on any screen at 375px', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 })

    await gotoInfo(page)
    await assertNoHorizontalOverflow(page)

    await page.getByRole('button', { name: 'התחל' }).click()
    await expect(page.locator('[data-testid="levels-screen"]')).toBeVisible()
    await assertNoHorizontalOverflow(page)

    await page.locator('[data-testid="level-1"]').click()
    await expect(page.locator('[data-testid="pre-game-screen"]')).toBeVisible()
    await assertNoHorizontalOverflow(page)

    await page.evaluate(() => {
      const store = (window as unknown as Record<string, unknown>).__gameFlowStore as {
        getState: () => { dispatch: (e: { type: string }) => void }
      }
      store.getState().dispatch({ type: 'INTRO_COMPLETE' })
    })
    await expect(page.locator('[data-testid="game-screen"]')).toBeVisible()
    await assertNoHorizontalOverflow(page)

    await page.evaluate(() => {
      const store = (window as unknown as Record<string, unknown>).__gameFlowStore as {
        getState: () => { settleRound: (o: 'success') => void }
      }
      store.getState().settleRound('success')
    })
    await expect(page.locator('[data-testid="post-level-screen"]')).toBeVisible()
    await assertNoHorizontalOverflow(page)
  })
})
