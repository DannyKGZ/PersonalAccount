import { useState } from 'react'
import { Clock3, PackageSearch, Search, SearchX, Truck, X } from 'lucide-react'
import { money, type Item, type OrderView } from './order'

function productName(name: string) {
  return name.replace(/(\d) (мм?)(?=,|$)/g, '$1\u00a0$2')
}

function Offer({ item, final }: { item: Item; final: boolean }) {
  if (item.status !== 'matched' || !item.supplierName) {
    return <span className={'pending' + (final ? ' excluded' : '')}>
      {final ? <X size={15}/> : <Clock3 size={15}/>}
      {final ? 'Нет в наличии' : 'Ждёт подбора'}
    </span>
  }

  return <div className="offer">
    <span className="thumb" aria-hidden="true" style={{
      backgroundPosition: ((item.id - 1) % 3) * 50 + '% ' + Math.floor((item.id - 1) / 3) * 50 + '%',
    }} />
    <div>{productName(item.supplierName)}<span className="sku">Арт. {item.supplierSku}</span></div>
  </div>
}

function Row({ item, final }: { item: Item; final: boolean }) {
  const eta = item.shippingEta?.replace('-', '–').replace(' после оплаты', '')
  return (
    <tr>
      <td className="index">{item.id}</td>
      <th scope="row"><span className="mobile-label">В заявке · {item.id}</span>{productName(item.clientName)}</th>
      <td className="supplier"><span className="mobile-label">Предложение поставщика</span>
        <Offer item={item} final={final}/>
      </td>
      <td className="value qty"><span className="mobile-label">Кол-во</span>{item.quantity} {item.unit}</td>
      <td className="value"><span className="mobile-label">Цена за ед.</span>
        {item.unitPriceKopecks === null ? '—' : money(item.unitPriceKopecks)}
      </td>
      <td className="value line-total"><span className="mobile-label">Сумма</span>
        {item.lineTotalKopecks === null ? '—' : money(item.lineTotalKopecks)}
      </td>
      <td className="shipping">
        {eta ? <><Truck size={16} /><span><span className="mobile-inline">Отгрузка через </span>{eta}<span className="mobile-inline"> после оплаты</span></span></>
          : <span className="muted">{final ? 'Вне счёта' : 'Срок уточняется'}</span>}
      </td>
    </tr>
  )
}

function normalize(text: string) {
  return text.toLowerCase().replaceAll('ё', 'е').replace(/\s+/g, ' ').trim()
}

export function Items({ view }: { view: OrderView }) {
  const [filter, setFilter] = useState('all')
  const [search, setSearch] = useState('')
  const filters = [
    { id: 'all', name: 'Все', count: view.items.length },
    { id: 'matched', name: 'Подобраны', count: view.matched },
    { id: 'pending', name: view.finalSelection ? 'Вне счёта' : 'В подборе', count: view.remaining },
  ]
  const visible = view.items.filter(item => (
    (filter === 'all' || filter === item.status) &&
    [item.clientName, item.supplierName, item.supplierSku]
      .some(value => value && normalize(value).includes(normalize(search)))
  ))

  return (
    <section className="card positions" aria-labelledby="items-title">
      <div className="toolbar">
        <h2 id="items-title">Позиции заявки</h2>
        <div className="filters" role="group" aria-label="Фильтр по подбору">
          {filters.map(({ id, name, count }) => (
            <button type="button" key={id} aria-pressed={id === filter} onClick={() => setFilter(id)}>
              {name} <span>{count}</span>
            </button>
          ))}
        </div>
        <div className="search">
          <Search size={18} />
          <input type="text" aria-label="Поиск по названию или артикулу" placeholder="Поиск по товарам"
            value={search} onChange={event => setSearch(event.target.value)} />
          {search && <button aria-label="Очистить поиск" onClick={() => setSearch('')}><X size={17}/></button>}
        </div>
      </div>
      <div className="sr-only" role="status">Найдено позиций: {visible.length}</div>
      {visible.length > 0 ? <table aria-labelledby="items-title">
        <colgroup><col/><col/><col/><col/><col/><col/><col/></colgroup>
        <thead>
          <tr>
            <th scope="col">№</th><th scope="col">В вашей заявке</th>
            <th scope="col">Предложение поставщика</th>
            <th scope="col">Кол-во</th><th scope="col">Цена за ед.</th>
            <th scope="col">Сумма</th><th scope="col">Отгрузка <span>после оплаты</span></th>
          </tr>
        </thead>
        <tbody>
          {visible.map(item => <Row key={item.id} item={item} final={view.finalSelection} />)}
        </tbody>
      </table> : (
        <div className="empty">
          {search ? <SearchX size={30}/> : <PackageSearch size={30}/>}
          <h3>{search ? 'Ничего не найдено' : 'Подобранных товаров пока нет'}</h3>
          <button onClick={() => {setSearch(''); setFilter('all')}}>Показать все позиции</button>
        </div>
      )}
      <div className="total">
        {view.hasInvoice
          ? <><span>Итого по заявке за {view.matched} позиций</span><strong>{money(view.total)}</strong></>
          : 'Сумма появится после подбора'}
      </div>
    </section>
  )
}
