import { Check, CircleCheck, Download, FileClock } from 'lucide-react'
import { invoiceUrl, money, order, stages, type OrderView } from './order'
import artwork from './selection.webp'

export function DownloadInvoice() {
  return (
    <a className="button primary download" href={invoiceUrl} download={order.invoice.filename}>
      <Download size={19} /> Скачать счёт <span>PDF</span>
    </a>
  )
}

function Steps({ step, onStage }: { step: number; onStage: (step: number) => void }) {
  return (
    <ol className="steps" aria-label="Этапы обработки">
      {stages.map((name, i) => {
        const done = i < step || step === stages.length - 1
        return (
          <li key={name} className={done ? 'done' : i === step ? 'current' : ''}
            aria-current={i === step ? 'step' : undefined}>
            <button type="button" className="step-button" disabled={i > step}
              aria-haspopup={i <= step ? 'dialog' : undefined} onClick={() => onStage(i)}>
              <span className="marker">{done && <Check size={14} strokeWidth={3} />}</span>
              <span>{name}{done && <span className="sr-only">, пройдено</span>}</span>
            </button>
          </li>
        )
      })}
    </ol>
  )
}

function Description({ view, onReview }: { view: OrderView; onReview: () => void }) {
  switch (view.scenario) {
    case 'received':
      return <p>Приняли все {view.items.length} позиций. Дальше проверим наличие и запросим цены у поставщиков. От вас пока ничего не требуется.</p>
    case 'matching':
      return <>
        <p>Подобрано <strong>{view.matched} из {view.items.length} позиций.</strong> Уточняем у поставщиков наличие тройника DN160/110 45°.</p>
        <p className="hint"><CircleCheck size={17} /> Пока от вас ничего не требуется</p>
      </>
    case 'review':
      return <>
        <p>Тройника нет в наличии. Проверьте цены и сроки, затем согласуйте поставку без него.</p>
        <button className="button review" onClick={onReview}>Согласовать {view.matched} позиций</button>
      </>
    case 'approved':
      return <p>Вы согласовали поставку без тройника. После оплаты начнём готовить товары к отгрузке.</p>
    case 'paid':
      return <p>Оплата получена. Отгрузим первые 7 позиций за 2–3 рабочих дня, остальные 2 — за 5–7. От вас больше ничего не требуется.</p>
  }
}

export function Summary({ view, onReview, onStage }: { view: OrderView; onReview: () => void; onStage: (step: number) => void }) {
  const paid = view.payment === 'paid'
  return (
    <section className="overview" data-scenario={view.scenario} aria-label="Состояние заявки" aria-live="polite">
      <div className="card tracking">
        <div className="tracking-content">
          <div className="description">
            <h2>{view.title}</h2>
            <Description view={view} onReview={onReview} />
          </div>
          <div className="illustration"><img src={artwork} alt="" width="720" height="480" /></div>
        </div>
        <Steps step={view.step} onStage={onStage} />
      </div>
      <section className="card invoice" aria-label="Счёт и оплата">
        {view.hasInvoice ? <>
          <div className="invoice-head">
            <h2>Сумма по заявке</h2>
            <span className={'badge ' + (paid ? 'positive' : 'neutral')}>{paid ? 'Оплачено' : 'Не оплачено'}</span>
          </div>
          <div className="amount">{money(view.total)}</div>
          <p>{!view.finalSelection
            ? <>Предварительная сумма за {view.matched} позиций. После подбора тройника она может измениться.</>
            : paid ? 'Счёт сформирован до оплаты. В PDF указан статус на момент выставления.'
            : <>За {view.matched} позиций. Тройник не входит в счёт и итоговую сумму.</>}</p>
          <DownloadInvoice />
        </> : <div className="waiting">
          <FileClock size={30} />
          <h2>Счёт пока не выставлен</h2>
          <p>Как только получим первые цены, здесь появятся сумма и счёт для скачивания.</p>
        </div>}
      </section>
    </section>
  )
}
