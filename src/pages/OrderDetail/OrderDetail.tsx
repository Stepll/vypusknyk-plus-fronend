import { useState, useEffect } from 'react'
import { Button } from 'antd'
import { Link, useParams, useNavigate } from 'react-router-dom'
import { getOrder } from '../../api/orders'
import { getOrderStatuses } from '../../api/order-statuses'
import type { OrderResponse, OrderStatusResponse } from '../../api/types'
import OrderedItem from '../../components/order/OrderedItem'
import OrderTape from '../../components/order/OrderTape'
import OrderTotal from '../../components/order/OrderTotal'
import Breadcrumbs from '../../components/ui/Breadcrumbs'
import Facts from '../../components/ui/Facts'
import PaymentRequisites from '../../components/ui/PaymentRequisites'
import Section from '../../components/ui/Section'
import { deliveryAddress, deliveryName, statusName, trackingUrl } from '../../utils/delivery'
import { formatDate } from '../../utils/formatDate'
import { isFinalStatus, statusSteps } from '../../utils/orderStatus'
import { formatPhone } from '../../utils/phone'
import { itemNamesCount } from '../../utils/draft'
import { useRootStore } from '../../stores/RootStore'
import './OrderDetail.css'

export default function OrderDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { chat } = useRootStore()
  const [order, setOrder] = useState<OrderResponse | null>(null)
  const [statuses, setStatuses] = useState<OrderStatusResponse[]>([])

  useEffect(() => {
    if (!id) { navigate('/account', { replace: true }); return }
    Promise.all([getOrder(Number(id)), getOrderStatuses()])
      .then(([o, s]) => { setOrder(o); setStatuses(s) })
      .catch(() => navigate('/account', { replace: true }))
  }, [id, navigate])

  if (!order) return <div className="page container" aria-busy="true" />

  const { delivery, recipient, contents } = order
  // Until the first status changes nothing is being made yet
  const notStarted = statuses.length > 0 && statusSteps(statuses, order.status)[0]?.name === order.status
  const named = contents?.some(item => itemNamesCount(item) > 0)

  return (
    <div className="page container">
      <Breadcrumbs path={[{ label: 'Кабінет', to: '/account' }, { label: 'Замовлення', to: '/account?tab=orders' }]} current={order.orderNumber} />
      <h1 className="page-title page-title--large">Замовлення {order.orderNumber}</h1>
      <p className="page-lead">{formatDate(order.date)}. Стан: {statusName(order.status, delivery.method)}.</p>

      <Link to={`/orders/${order.id}/repeat`} className="main-link">Замовити ще раз</Link>

      <div className="order-page__tape"><OrderTape status={order.status} statuses={statuses} delivery={delivery.method} /></div>

      <div className="order-page__layout">
        <div className="order-page__items">
          {named && notStarted && (
            <div className="ordered-note">
              <p>Перевірте імена: саме так ми їх надрукуємо. Знайшли помилку? Напишіть нам, поки замовлення не у виробництві.</p>
              <Button onClick={() => chat.open()}>Написати в чат</Button>
            </div>
          )}
          {contents?.map((item, i) => <OrderedItem key={i} item={item} />)}
          <Section title={contents ? 'Сума' : 'Склад замовлення'}>
            {!contents && <ul className="order-items">
              {order.items.map((item, i) => (
                <li key={i}>
                  <p>{item.name}</p>
                  <p>{Number((item.qty * item.price).toFixed(2))} грн</p>
                  <p>{item.qty} шт × {item.price} грн</p>
                </li>
              ))}
            </ul>}
            <OrderTotal sum={order.total} />
            {order.paidAmount > 0 && <p>Сплачено {order.paidAmount} грн</p>}
          </Section>
        </div>

        <div>
          {!isFinalStatus(statuses, order.status) && <PaymentRequisites order={order} />}
          <Section title="Доставка">
            <Facts rows={[
              ['Отримувач', recipient.fullName],
              ['Телефон', formatPhone(recipient.phone)],
              [deliveryName(delivery.method), deliveryAddress(delivery)],
              ['Посилка', delivery.trackingNumber && (
                <>
                  <a href={trackingUrl(delivery.method, delivery.trackingNumber)} target="_blank" rel="noreferrer">{delivery.trackingNumber}</a>
                  {delivery.trackingStatus && `\n${delivery.trackingStatus}`}
                </>
              )],
              ['Ціна доставки', order.freeDelivery && 'безкоштовно'],
              ['Оплата', order.paymentName],
              ['Коментар', order.comment],
            ]} />
          </Section>
        </div>
      </div>
    </div>
  )
}
