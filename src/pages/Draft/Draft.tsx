import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Button, Checkbox } from 'antd'
import { observer } from 'mobx-react-lite'
import { confirmDraft, getDraft, updateDraft, type OrderDraft } from '../../api/drafts'
import type { CreateOrderPayload } from '../../api/orders'
import { getOrderStatuses } from '../../api/order-statuses'
import { getRibbonEmblems } from '../../api/ribbon-emblems'
import { getRibbonFonts } from '../../api/ribbon-fonts'
import type { OrderStatusResponse, RibbonEmblemResponse, RibbonFontResponse } from '../../api/types'
import PaymentRequisites from '../../components/ui/PaymentRequisites'
import { useRootStore } from '../../stores/RootStore'
import { usePageMeta } from '../../hooks/usePageMeta'
import { deliveryAddress, trackingUrl } from '../../utils/delivery'
import { itemNamesCount } from '../../utils/draft'
import { loadFonts } from '../../utils/loadFonts'
import { isFinalStatus } from '../../utils/orderStatus'
import { formatPhone } from '../../utils/phone'
import { paymentNote, productionDays } from '../../utils/shopTerms'
import DraftEdit from './DraftEdit'
import DraftItem from './DraftItem'
import '../OrderDetail/OrderDetail.css'
import './Draft.css'

const messageOf = (e: unknown) => e instanceof Error ? e.message : 'Щось пішло не так. Спробуйте ще раз'

/** The buyer checks what an AI assistant has collected, corrects it and confirms. Nothing is made before that. */
const Draft = observer(function Draft() {
  const { token = '' } = useParams<{ token: string }>()
  const { settings } = useRootStore()
  const [draft, setDraft] = useState<OrderDraft | null>(null)
  const [fonts, setFonts] = useState<RibbonFontResponse[]>([])
  const [emblems, setEmblems] = useState<RibbonEmblemResponse[]>([])
  const [statuses, setStatuses] = useState<OrderStatusResponse[]>([])
  const [error, setError] = useState('')
  const [editing, setEditing] = useState(false)
  const [checked, setChecked] = useState(false)
  const [busy, setBusy] = useState(false)

  const load = useCallback(() => getDraft(token).then(setDraft), [token])

  useEffect(() => {
    load().catch(e => setError(messageOf(e)))
    getRibbonFonts().then(all => { loadFonts(all); setFonts(all) }).catch(() => {})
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
      <div className="od-page draft">
        <div className="od-container draft__inner">
          {error && (
            <section className="od-section" role="alert">
              <h1 className="od-title">Не вдалося відкрити замовлення</h1>
              <p className="draft__lead">{error}</p>
              <div className="draft-actions">
                <Button type="primary" size="large" onClick={() => { setError(''); load().catch(e => setError(messageOf(e))) }}>Спробувати ще раз</Button>
                <Link to="/contacts">Написати нам</Link>
              </div>
            </section>
          )}
        </div>
      </div>
    )
  }

  const { content, order, isDraft, discount } = draft
  const named = content.items.some(i => itemNamesCount(i) > 0)
  const { delivery } = order

  return (
    <div className="od-page draft">
      <div className="od-container draft__inner">
        <header>
          <h1 className="od-title">
            {editing ? 'Виправте замовлення' : isDraft ? 'Перевірте замовлення' : `Замовлення ${order.orderNumber} прийнято`}
          </h1>
          {!editing && (
            <p className="draft__lead">
              {isDraft
                ? `Його зібрав AI-помічник, а він міг помилитися.${named ? " Прочитайте кожне ім'я: саме так ми його й надрукуємо." : ''} Поки ви не підтвердите, ми нічого не виготовляємо.`
                : `Стан: ${order.status}. Збережіть це посилання, за ним видно ваше замовлення.`}
            </p>
          )}
        </header>

        {editing ? (
          <DraftEdit content={content} emblems={emblems} saving={busy} error={error} onSave={save} onCancel={cancelEdit} />
        ) : (
          <>
            {!isDraft && !isFinalStatus(statuses, order.status) && <PaymentRequisites order={order} />}

            {content.items.map((item, i) => <DraftItem key={i} item={item} fonts={fonts} emblems={emblems} />)}

            <section className="od-section">
              <h2 className="draft-item__name">Отримувач і доставка</h2>
              <dl className="draft-facts">
                <div><dt>ПІБ</dt><dd>{order.recipient.fullName}</dd></div>
                <div><dt>Телефон</dt><dd>{formatPhone(order.recipient.phone)}</dd></div>
                <div><dt>Email</dt><dd>{content.email || 'не вказано, листів про замовлення не буде'}</dd></div>
                <div><dt>{delivery.method === 'nova-poshta' ? 'Нова Пошта' : 'Укрпошта'}</dt><dd>{deliveryAddress(delivery)}</dd></div>
                {delivery.trackingNumber && (
                  <div>
                    <dt>Посилка</dt>
                    <dd><a href={trackingUrl(delivery.method, delivery.trackingNumber)} target="_blank" rel="noreferrer">{delivery.trackingNumber}</a></dd>
                  </div>
                )}
                {order.comment && <div><dt>Коментар</dt><dd>{order.comment}</dd></div>}
              </dl>
            </section>

            <section className="od-section">
              <h2 className="draft-item__name">Сума</h2>
              <dl className="draft-facts">
                {discount > 0 && <div><dt>Знижка</dt><dd>−{discount} грн</dd></div>}
                <div><dt>Доставка</dt><dd>{order.freeDelivery ? 'безкоштовно' : 'за тарифом пошти, при отриманні'}</dd></div>
                <div><dt>Оплата</dt><dd>{order.paymentName}</dd></div>
                {order.paidAmount > 0 && <div><dt>Сплачено</dt><dd>{order.paidAmount} грн</dd></div>}
              </dl>
              <div className="od-total-row">
                <span>Разом</span>
                <span className="od-total-value">{order.total} грн</span>
              </div>
              {isDraft && settings.loaded && (
                <p className="draft-hint">
                  {paymentNote(order.payment, order.total, settings)} Орієнтовний термін виготовлення: {productionDays(settings)} робочих днів.
                </p>
              )}
            </section>

            {isDraft && (
              <div className="od-section draft-actions">
                {named && (
                  <Checkbox checked={checked} onChange={e => setChecked(e.target.checked)}>
                    Імена, класи й назву закладу перевірено, помилок немає
                  </Checkbox>
                )}
                {error && <p className="draft-error" role="alert">{error}</p>}
                <Button type="primary" size="large" loading={busy} disabled={named && !checked} onClick={confirm}>Підтвердити замовлення</Button>
                <Button size="large" disabled={busy} onClick={() => { setEditing(true); setError(''); window.scrollTo(0, 0) }}>Виправити</Button>
                <p className="draft-hint">
                  Підтверджуючи, ви погоджуєтесь з <Link to="/terms">умовами використання</Link>
                </p>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
})

export default Draft
