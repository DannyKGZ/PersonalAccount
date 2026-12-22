import order from './order.json'

export { order }
export type Item = typeof order.items[number]
export const stages = ['Принята', 'Подбор товаров', 'Согласование', 'Подтверждена']
export const scenarios = {
  received: { step: 0, label: 'Заявка принята', badge: 'Принята', title: 'Получили вашу заявку' },
  matching: { step: 1, label: 'Подбор товаров', badge: 'В работе', title: 'Подбираем товары' },
  review: { step: 2, label: 'Нужно согласование', badge: 'Нужен ответ', title: 'Проверьте предложение' },
  approved: { step: 3, label: 'Заявка подтверждена', badge: 'Подтверждена', title: 'Состав согласован' },
  paid: { step: 3, label: 'Оплата получена', badge: 'Подтверждена', title: 'Готовим к отгрузке' },
}
export type Scenario = keyof typeof scenarios
export const invoiceUrl = import.meta.env.BASE_URL + order.invoice.url.slice(1)

const rubles = new Intl.NumberFormat('ru-RU', {
  style: 'currency', currency: order.currency, minimumFractionDigits: 0, maximumFractionDigits: 2,
})

export function money(kopecks: number) {
  return rubles.format(kopecks / 100)
}

export function getOrder(scenario: Scenario) {
  const stage = scenarios[scenario]
  const items = scenario === 'received'
    ? order.items.map(item => ({
        ...item, status: 'pending', supplierName: null, supplierSku: null,
        unitPriceKopecks: null, lineTotalKopecks: null, shippingEta: null,
      }))
    : order.items
  const matched = items.filter(item => item.status === 'matched')
  const total = matched.reduce((sum, item) => sum + item.lineTotalKopecks!, 0)
  return {
    ...stage, scenario, items, matched: matched.length,
    remaining: items.length - matched.length,
    total, hasInvoice: matched.length > 0,
    finalSelection: stage.step >= 2,
    payment: scenario === 'paid' ? 'paid' : order.paymentStatus,
  }
}

export type OrderView = ReturnType<typeof getOrder>
