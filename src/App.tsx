import { useEffect, useRef, useState, type ReactNode } from 'react'
import {
  Building2, Check, ChevronDown, ChevronRight, ClipboardList, Copy, Files,
  FileText, SlidersHorizontal, X,
} from 'lucide-react'
import { getOrder, money, order, scenarios, stages, type Scenario } from './order'
import { DownloadInvoice, Summary } from './Summary'
import { Items } from './Items'

const modalTitles = {
  buyer: 'Реквизиты покупателя',
  demo: 'Сценарий заявки',
  orders: 'Мои заявки',
  documents: 'Документы',
  confirm: 'Согласовать предложение?',
}

function Modal({ title, children, close }: { title: string; children: ReactNode; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return (
    <dialog ref={ref} aria-labelledby="modal-title" onCancel={close}
      onClick={event => { if (event.target === event.currentTarget) close() }}>
      <div className="modal-body">
        <div className="modal-head">
          <h2 id="modal-title">{title}</h2>
          <button className="icon" aria-label="Закрыть" onClick={close}><X size={21}/></button>
        </div>
        {children}
      </div>
    </dialog>
  )
}

function Requisites() {
  const { payer } = order
  return <>
    <p>Покупатель и плательщик — одна организация.</p>
    <dl>
      <dt>Организация</dt><dd>{payer.name}</dd>
      <dt>ИНН</dt><dd>{payer.inn}</dd>
      <dt>КПП</dt><dd>{payer.kpp}</dd>
      <dt>Адрес</dt><dd>{payer.address}</dd>
      <dt>Эл. почта</dt><dd>{payer.email}</dd>
    </dl>
  </>
}

function CopyNumber() {
  const [message, setMessage] = useState('')
  useEffect(() => {
    if (!message) return
    const id = setTimeout(() => setMessage(''), 2000)
    return () => clearTimeout(id)
  }, [message])
  async function copy() {
    try {
      await navigator.clipboard.writeText(order.number)
      setMessage('Номер скопирован')
    } catch {
      setMessage('Скопируйте номер вручную')
    }
  }
  return (
    <button className="icon copy" title="Скопировать номер заявки" aria-label="Скопировать номер заявки" onClick={copy}>
      <Copy size={18}/>
      <span role="status">{message}</span>
    </button>
  )
}

export function App() {
  const [scenario, setScenario] = useState<Scenario>('matching')
  const [modal, setModal] = useState<keyof typeof modalTitles | { step: number } | null>(null)
  const view = getOrder(scenario)
  const close = () => setModal(null)
  function changeScenario(next: Scenario) {
    setScenario(next)
    close()
    window.scrollTo({top: 0})
  }
  return <>
    <header>
      <div className="container bar">
        <a href="./" className="brand"><img src="./cube.svg" width="36" height="38" alt=""/>СнабПро</a>
        <nav aria-label="Личный кабинет">
          <button className="nav-active" onClick={() => setModal('orders')} aria-current="page">
            <ClipboardList size={19}/> Мои заявки
          </button>
          <button onClick={() => setModal('documents')}><Files size={19}/> Документы</button>
        </nav>
        <button className="account" onClick={() => setModal('buyer')} aria-label={order.payer.name}>
          <span className="avatar">УП</span><span className="company">{order.payer.name}</span><ChevronDown size={16}/>
        </button>
      </div>
    </header>
    <main className="container">
      <div className="title-row">
        <div className="title">
          <h1>Заявка № {order.number}</h1>
          <CopyNumber/>
          <span className={'badge ' + (view.step === 3 ? 'positive' : '')}>{view.badge}</span>
        </div>
        <div className="title-actions">
          <button className="demo" onClick={() => setModal('demo')} aria-haspopup="dialog"
            title="Сменить сценарий заявки">
            <SlidersHorizontal size={17}/><span>{view.label}</span><ChevronDown size={15}/>
          </button>
          <button className="button requisites" onClick={() => setModal('buyer')}>
            <Building2 size={18}/> Реквизиты покупателя <ChevronRight size={16}/>
          </button>
        </div>
      </div>
      <Summary view={view} onReview={() => setModal('confirm')}
        onStage={step => { if (step <= view.step) setModal({ step }) }} />
      <Items key={scenario} view={view}/>
      <footer>Демонстрационный кабинет · Все данные учебные <span>Счёт не предназначен для оплаты</span></footer>
    </main>
    {modal && <Modal title={typeof modal === 'object' ? stages[modal.step] : modalTitles[modal]} close={close}>
      {typeof modal === 'object' && <>
        <p>{modal.step === view.step ? 'Текущий этап заявки.' : 'Этап пройден.'}</p>
        {modal.step === 0 && <p>Заявка № {order.number} зарегистрирована. Принято {view.items.length} позиций.</p>}
        {modal.step === 1 && <p>Подобрано {view.matched} из {view.items.length} позиций. {view.finalSelection ? 'Подбор завершён.' : 'Уточняем наличие оставшихся позиций.'}</p>}
        {modal.step === 2 && <p>{view.step > 2 ? 'Состав поставки согласован.' : 'Проверьте предложение поставщика перед согласованием.'} В поставку предложено {view.matched} позиций на {money(view.total)}.</p>}
        {modal.step === 3 && <p>Состав заявки подтверждён. {view.payment === 'paid' ? 'Оплата получена.' : 'Ожидаем оплату.'}</p>}
        <p className="muted">Просмотр этапа не изменяет статус заявки.</p>
      </>}
      {modal === 'buyer' && <Requisites/>}
      {modal === 'orders' &&
        <button className="option" onClick={() => changeScenario(scenario)}>
          <ClipboardList/>Заявка № {order.number}<span>{view.badge}</span><ChevronRight size={18}/>
        </button>}
      {modal === 'documents' && (view.hasInvoice ? <>
        <div className="document"><FileText/><strong>Счёт № {order.invoice.number}</strong></div>
        <p>Заявка № {order.number} · {view.matched} позиций · {money(view.total)}</p>
        <DownloadInvoice/>
      </> : <p>Счёт для заявки № {order.number} появится после подбора товаров.</p>)}
      {modal === 'demo' && <>
        <p>Выберите состояние заявки. После обновления страницы снова откроется «Подбор товаров».</p>
        <div className="options">
          {(Object.keys(scenarios) as Scenario[]).map(key => (
            <button key={key} className="option" aria-pressed={key === scenario} onClick={() => changeScenario(key)}>
              {scenarios[key].label}
              {key === 'matching' && <span>Исходное</span>}
              {key === scenario && <Check size={18}/>}
            </button>
          ))}
        </div>
      </>}
      {modal === 'confirm' && <>
        <p>В поставку войдут {view.matched} позиций на <strong>{money(view.total)}</strong>. Тройник DN160/110 45° (4 шт.) исключён.</p>
        <p>Согласование не меняет статус оплаты.</p>
        <div className="actions">
          <button className="button" onClick={close}>Отмена</button>
          <button className="button primary" onClick={() => changeScenario('approved')}>Подтвердить</button>
        </div>
      </>}
    </Modal>}
  </>
}
