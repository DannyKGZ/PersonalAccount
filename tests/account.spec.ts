import { readFile } from 'node:fs/promises'
import { test, expect, type Page } from '@playwright/test'
import order from '../src/order.json' with { type: 'json' }

const formatted = (amount: number) => (amount / 100).toLocaleString('ru') + ' ₽'

async function openScenario(page: Page, name: string) {
  await page.getByTitle('Сменить сценарий заявки').click()
  await page.getByRole('dialog').getByRole('button', { name }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.getByTitle('Сменить сценарий заявки')).toHaveText(name)
}

test.beforeEach(async ({ page }) => {
  await page.goto('./')
  await expect(page.locator('h1')).toHaveText('Заявка № 853933')
})

test('10 строк, 9 предложений, сумма рассчитана в копейках', async ({ page }) => {
  let total = 0
  const rows = page.locator('tbody tr')
  await expect(rows).toHaveCount(10)
  for (const [index, item] of order.items.entries()) {
    const row = rows.nth(index)
    await expect(row).toContainText(item.clientName)
    await expect(row.locator('.qty')).toContainText(item.quantity + ' ' + item.unit)
    if (item.status === 'matched') {
      expect(item.unitPriceKopecks! * item.quantity).toBe(item.lineTotalKopecks)
      total += item.lineTotalKopecks!
      await expect(row).toContainText(item.supplierName!)
      await expect(row).toContainText(item.supplierSku!)
      await expect(row).toContainText(formatted(item.unitPriceKopecks!))
      await expect(row.locator('.line-total')).toContainText(formatted(item.lineTotalKopecks!))
      await expect(row.locator('.shipping')).toContainText(item.shippingEta!.replace('-', '–'))
    } else {
      await expect(row).toContainText('Ждёт подбора')
      await expect(row).not.toContainText('₽')
    }
  }
  expect(total).toBe(order.totalKopecks)
  expect(total).toBe(13178600)
  await expect(page.locator('.amount')).toHaveText(formatted(total))
  await expect(page.locator('.offer')).toHaveCount(9)
})

async function checkInvoice(page: Page, touch = false) {
  const original = await readFile('public/materials/invoice-demo.pdf')
  await expect(page.locator('footer')).toContainText('Счёт не предназначен для оплаты')
  for (const container of ['main', 'dialog']) {
    if (container === 'dialog') {
      const documents = page.getByRole('button', { name: 'Документы' })
      if (touch) await documents.tap()
      else await documents.click()
    }
    const download = page.waitForEvent('download')
    const link = page.locator(container).getByRole('link', {name: /Скачать счёт/})
    await expect(link).toBeVisible()
    await expect(page.locator(container === 'main' ? '.invoice' : 'dialog')).not.toContainText('Учебный счёт')
    if (touch) await link.tap()
    else await link.click()
    const file = await download
    expect(file.suggestedFilename()).toBe('invoice-demo.pdf')
    expect((await readFile(await file.path())).equals(original)).toBe(true)
  }
}

test('Скачивание из заявки и документов возвращает исходный PDF', async ({page}) => {
  await checkInvoice(page)
})

test('Фильтры и поиск на телефоне сохраняют общий итог', async ({page}) => {
  await page.setViewportSize({width: 390, height: 844})
  await page.getByRole('button', {name:'В подборе 1'}).click()
  await expect(page.locator('tbody tr')).toHaveCount(1)
  await expect(page.locator('tbody')).toContainText('Тройник DN160/110 45°')
  await expect(page.locator('.amount')).toHaveText('131 786 ₽')
  await page.getByRole('button', {name:'Подобраны 9'}).click()
  await expect(page.locator('tbody tr')).toHaveCount(9)
  const search = page.getByRole('textbox')
  for (const text of ['demo-001', 'sinikon', 'Ду110, 3 м']) {
    await search.fill(text)
    await expect(page.locator('tbody tr')).toHaveCount(1)
    await expect(page.locator('tbody')).toContainText('DEMO-001')
  }
  await search.fill('нет совпадений')
  await page.getByText('Показать все позиции').click()
  await expect(page.locator('tbody tr')).toHaveCount(10)
})

test('Оба входа в реквизиты показывают данные без повтора предупреждения', async ({page}) => {
  const {name, inn, kpp, address, email, note} = order.payer
  const dialog = page.getByRole('dialog')
  for (const label of ['Реквизиты покупателя', name]) {
    await page.getByRole('button', {name: label}).click()
    await expect(dialog.locator('dd')).toHaveText([name, inn, kpp, address, email])
    await expect(dialog).not.toContainText(note)
    await page.keyboard.press('Escape')
    await expect(dialog).toHaveCount(0)
  }
  await expect(page.locator('footer')).toContainText('Все данные учебные')
})

test('Согласование и оплата независимы, обновление сбрасывает демо', async ({page}) => {
  await page.setViewportSize({width: 360, height: 800})
  await openScenario(page, 'Заявка принята')
  await expect(page.locator('main')).not.toContainText('₽')
  await expect(page.locator('.download')).toHaveCount(0)
  await openScenario(page, 'Нужно согласование')
  await page.getByText('Согласовать 9 позиций').click()
  await page.getByRole('button', { name: 'Подтвердить' }).click()
  await expect(page.getByTitle('Сменить сценарий заявки')).toHaveText('Заявка подтверждена')
  await expect(page.locator('.steps [aria-current]')).toContainText('Подтверждена')
  await expect(page.locator('.invoice .badge')).toHaveText('Не оплачено')
  await openScenario(page, 'Оплата получена')
  await expect(page.locator('.invoice .badge')).toHaveText('Оплачено')
  await expect(page.locator('.steps [aria-current]')).toContainText('Подтверждена')
  await page.reload()
  await expect(page.getByTitle('Сменить сценарий заявки')).toHaveText('Подбор товаров')
  await expect(page.locator('.steps [aria-current]')).toHaveText('Подбор товаров')
  await expect(page.locator('.invoice .badge')).toHaveText('Не оплачено')
})

test.describe('Телефон с сенсорным экраном', () => {
  test.use({ isMobile: true, hasTouch: true, viewport: { width: 390, height: 844 } })

  test('Обе кнопки скачивают счёт по касанию', async ({ page }) => {
    await checkInvoice(page, true)
  })

  test('Выбор сценария, поворот экрана и отмена согласования', async ({ page }) => {
    const selector = page.getByTitle('Сменить сценарий заявки')
    const dialog = page.getByRole('dialog')
    await expect(selector).toHaveText('Подбор товаров')
    for (const name of ['Заявка принята', 'Подбор товаров', 'Нужно согласование', 'Заявка подтверждена', 'Оплата получена']) {
      await selector.tap()
      await expect(dialog.locator('[aria-pressed=true]')).toContainText(await selector.innerText())
      await dialog.getByRole('button', { name }).tap()
      await expect(selector).toHaveText(name)
      if (name === 'Нужно согласование') {
        await page.locator('.review').tap()
        await page.setViewportSize({ width: 844, height: 390 })
        await dialog.getByRole('button', { name: 'Отмена' }).tap()
        await expect(selector).toHaveText(name)
        await expect(page.locator('.review')).toBeVisible()
        await page.setViewportSize({ width: 390, height: 844 })
      }
    }
  })
})

test('Этапы доступны только до текущего, просмотр не меняет сценарий', async ({page}) => {
  const selector = page.getByTitle('Сменить сценарий заявки')
  await expect(page.locator('.title-row').getByTitle('Сменить сценарий заявки')).toBeVisible()
  await expect(page.locator('header').getByTitle('Сменить сценарий заявки')).toHaveCount(0)
  for (const width of [320, 390, 1280]) {
    await page.setViewportSize({width, height: 900})
    const demo = await selector.boundingBox()
    const requisites = await page.locator('.title-row .requisites').boundingBox()
    expect(demo).not.toBeNull()
    expect(requisites).not.toBeNull()
    expect(Math.abs(demo!.y - requisites!.y)).toBeLessThan(3)
  }
  const names = ['Принята', 'Подбор товаров', 'Согласование', 'Подтверждена']
  for (const [scenario, count] of [['Заявка принята', 1], ['Подбор товаров', 2], ['Нужно согласование', 3], ['Заявка подтверждена', 4], ['Оплата получена', 4]] as const) {
    await openScenario(page, scenario)
    const buttons = page.locator('.steps').getByRole('button')
    await expect(buttons).toHaveCount(4)
    for (let i = 0; i < 4; i++) {
      if (i < count) {
        await expect(buttons.nth(i)).toBeEnabled()
        await buttons.nth(i).click()
        await expect(page.getByRole('dialog').getByRole('heading', {name:names[i]})).toBeVisible()
        await page.getByRole('button', {name:'Закрыть'}).click()
        await expect(selector).toHaveText(scenario)
      } else {
        await expect(buttons.nth(i)).toBeDisabled()
      }
    }
  }
  await expect(page.locator('.invoice .badge')).toHaveText('Оплачено')
})
