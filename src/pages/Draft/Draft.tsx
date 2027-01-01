import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Button, Checkbox } from 'antd'
import { observer } from 'mobx-react-lite'
import { confirmDraft, getDraft, updateDraft, type OrderDraft } from '../../api/drafts'
import type { CreateOrderPayload } from '../../api/orders'
import { getOrderStatuses } from '../../api/order-statuses'
import { getRibbonEmblems } from '../../api/ribbon-emblems'
import type { OrderStatusResponse, RibbonEmblemResponse } from '../../api/types'
import OrderedItem from '../../components/order/OrderedItem'
import OrderTotal from '../../components/order/OrderTotal'
import TelegramInvite from '../../components/order/TelegramInvite'
import Facts from '../../components/ui/Facts'
import PaymentRequisites from '../../components/ui/PaymentRequisites'
import Section from '../../components/ui/Section'
import { useRootStore } from '../../stores/RootStore'
import { usePageMeta } from '../../hooks/usePageMeta'
import { deliveryAddress, deliveryName, PICKUP, statusName, trackingUrl } from '../../utils/delivery'
import { itemNamesCount } from '../../utils/draft'
import { isFinalStatus } from '../../utils/orderStatus'
import { formatPhone } from '../../utils/phone'
import { paymentNote, productionDays } from '../../utils/shopTerms'
import DraftEdit from './DraftEdit'
import '../../components/form/Field.css'
import './Draft.css'

const messageOf = (e: unknown) => e instanceof Error ? e.message : 'Щось пішло не так. Спробуйте ще раз'

/** The buyer checks what an AI assistant has collected, corrects it and confirms. Nothing is made before that. */
const Draft = observer(function Draft() {
  const { token = '' } = useParams<{ token: string }>()
  const { settings } = useRootStore()
  const [draft, setDraft] = useState<OrderDraft | null>(null)
  const [emblems, setEmblems] = useState<RibbonEmblemResponse[]>([])
  const [statuses, setStatuses] = useState<OrderStatusResponse[]>([])
  const [error, setError] = useState('')
  const [editing, setEditing] = useState(false)
  const [checked, setChecked] = useState(false)
  const [busy, setBusy] = useState(false)

  const load = useCallback(() => getDraft(token).then(setDraft), [token])

  useEffect(() => {
    load().catch(e => setError(messageOf(e)))
    getRibbonEmblems().then(setEmblems).catch(() => {})
    getOrderStatuses().then(setStatuses).catch(() => {})
  }, [load])

  usePageMeta(draft && !draft.isDraft ? `Замовлення ${draft.order.orderNumber}` : undefined)

  function show(next: OrderDraft) {
    setDraft(next)
    setEditing(false)
    setChecked(false)
    window.scrollTo(0, 0)
  }

  async function save(content: CreateOrderPayload) {
    if (!draft) return
    setBusy(true)
    setError('')
    try {
      show(await updateDraft(token, draft.version, content))
    } catch (e) {
      setError(messageOf(e))
    } finally {
      setBusy(false)
    }
  }

  async function confirm() {
    if (!draft) return
    setBusy(true)
    setError('')
    try {
      show(await confirmDraft(token, draft.version))
    } catch (e) {
      setError(messageOf(e))
      // The price or the list may be different now: show it and ask to check again
      setChecked(false)
      load().catch(() => {})
    } finally {
      setBusy(false)
    }
  }

  function cancelEdit() {
    setEditing(false)
    setError('')
    load().catch(() => {})
  }

  if (!draft) {
    return (
      <div className="page container">
        {error && (
          <div role="alert">
            <h1 className="page-title page-title--large">Не вдалося відкрити замовлення</h1>
            <p className="page-lead">{error}</p>
            <div className="draft-actions">
              <Button type="primary" className="main-btn" onClick={() => { setError(''); load().catch(e => setError(messageOf(e))) }}>Спробувати ще раз</Button>
              <Link to="/contacts" className="main-link">Написати нам</Link>
            </div>
          </div>
        )}
      </div>
    )
  }

  const { content, order, isDraft, discount } = draft
  const named = content.items.some(i => itemNamesCount(i) > 0)
  const { delivery } = order

  return (
    <div className="page container">
      <h1 className="page-title page-title--large">
        {editing ? 'Виправте замовлення' : isDraft ? 'Перевірте замовлення' : `Замовлення ${order.orderNumber} прийнято`}
      </h1>
      {!editing && (
        <p className="page-lead">
          {isDraft
            ? `Його зібрав AI-помічник, а він міг помилитися.${named ? " Прочитайте кожне ім'я: саме так ми його й надрукуємо." : ''} Поки ви не підтвердите, ми нічого не виготовляємо.`
            : `Стан: ${statusName(order.status, delivery.method)}. Збережіть це посилання, за ним видно ваше замовлення.`}
        </p>
      )}

      {editing ? (
        <DraftEdit content={content} emblems={emblems} saving={busy} error={error} onSave={save} onCancel={cancelEdit} />
      ) : (
        <div className="draft-parts">
          {!isDraft && !isFinalStatus(statuses, order.status) && <PaymentRequisites order={order} />}
          {!isDraft && !isFinalStatus(statuses, order.status) && <TelegramInvite orderId={order.id} token={token} />}

          {content.items.map((item, i) => <OrderedItem key={i} item={item} />)}

          <Section title="Отримувач і доставка">
            <Facts rows={[
              ['ПІБ', order.recipient.fullName],
              ['Телефон', formatPhone(order.recipient.phone)],
              ['Email', content.email || 'не вказано, листів про замовлення не буде'],
              [deliveryName(delivery.method), deliveryAddress(delivery)],
              ['Посилка', delivery.trackingNumber && (
                <a href={trackingUrl(delivery.method, delivery.trackingNumber)} target="_blank" rel="noreferrer">{delivery.trackingNumber}</a>
              )],
              ['Коментар', order.comment],
            ]} />
          </Section>

          <Section title="Сума">
            <Facts rows={[
              ['Знижка', discount > 0 && `−${discount} грн`],
              ['Доставка', delivery.method !== PICKUP && (order.freeDelivery ? 'безкоштовно' : 'за тарифом пошти, при отриманні')],
              ['Оплата', order.paymentName],
              ['Сплачено', order.paidAmount > 0 && `${order.paidAmount} грн`],
            ]} />
            <OrderTotal sum={order.total} />
            {isDraft && settings.loaded && (
              <p className="form-note">
                {paymentNote(order.payment, order.total, settings, delivery.method)} Орієнтовний термін виготовлення: {productionDays(settings)} робочих днів.
              </p>
            )}
          </Section>

          {isDraft && (
            <div className="draft-confirm">
              {named && (
                <Checkbox checked={checked} onChange={e => setChecked(e.target.checked)}>
                  Імена, класи й назву закладу перевірено, помилок немає
                </Checkbox>
              )}
              {error && <p className="form-error" role="alert">{error}</p>}
              <div className="draft-actions">
                <Button type="primary" className="main-btn" loading={busy} disabled={named && !checked} onClick={confirm}>Підтвердити замовлення</Button>
                <Button className="main-btn" disabled={busy} onClick={() => { setEditing(true); setError(''); window.scrollTo(0, 0) }}>Виправити</Button>
              </div>
              <p className="form-note">
                Підтверджуючи, ви погоджуєтесь з <Link to="/terms">умовами використання</Link>
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  )
})

export default Draft
