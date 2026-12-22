import { test, expect } from '@playwright/test'

test('Кабинет адаптируется к экрану без горизонтальной прокрутки', async ({page}) => {
  await page.goto('./')
  await expect(page.getByRole('heading', {name: 'Подбираем товары'})).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
  for (const width of [1440, 1280, 1040, 940, 768, 720, 600, 390, 360, 320]) {
    await page.setViewportSize({width, height: 960})
    if (process.env.SCREENSHOTS) await page.screenshot({path: '.scratch/' + width + '.png'})
    const horizontalScroll = await page.evaluate(() => {
      window.scrollTo(document.documentElement.scrollWidth, 0)
      return window.scrollX
    })
    expect(horizontalScroll, 'Ширина экрана ' + width).toBe(0)
  }
})
