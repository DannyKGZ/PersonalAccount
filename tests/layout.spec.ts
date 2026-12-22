import { test, expect } from '@playwright/test'

test('Кабинет адаптируется к экрану без горизонтальной прокрутки', async ({page}) => {
  await page.goto('./')
  await expect(page.getByRole('heading', {name: 'Подбираем товары'})).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
  for (const width of [1440, 1280, 1040, 940, 768, 720, 600, 390, 360, 320]) {
    await page.setViewportSize({width, height: 960})
    if (process.env.SCREENSHOTS) await page.screenshot({path: '.scratch/' + width + '.png'})
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
  }
})
