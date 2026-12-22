import { test, expect, type Page } from '@playwright/test'

// Headless Chromium normally hides the scrollbar that causes the layout shift.
test.use({ launchOptions: { ignoreDefaultArgs: ['--hide-scrollbars'] } })

function layout(page: Page) {
  return page.evaluate(() => ({
    scrollY: window.scrollY,
    blocks: [...document.querySelectorAll('.bar, h1, .tracking, .invoice, .positions')].map(element => {
      const { x, y, width, height } = element.getBoundingClientRect()
      return { x, y, width, height }
    }),
  }))
}

for (const width of [1280, 390]) {
  test('Окна не сдвигают содержимое заявки при ширине ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    await page.goto('./')
    await expect(page.locator('.tracking')).toBeVisible()
    await page.evaluate(() => document.fonts.ready)
    const dialog = page.getByRole('dialog')

    for (const selector of ['.demo', '.requisites', '.account', '.nav-active', 'nav button:last-child', '.review']) {
      if (selector === '.review') {
        await page.locator('.demo').click()
        await dialog.getByText('Нужно согласование').click()
        await page.evaluate(() => window.scrollTo(0, 100))
      }
      const before = await layout(page)
      await page.locator(selector).click()
      await expect(dialog).toBeVisible()
      expect(await layout(page), selector + ' при открытии').toEqual(before)
      await dialog.getByRole('button', { name: 'Закрыть' }).click()
      await expect(dialog).toHaveCount(0)
      expect(await layout(page), selector + ' после закрытия').toEqual(before)
    }
  })
}
