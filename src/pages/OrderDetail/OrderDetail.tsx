import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { getOrder } from '../../api/orders'
import { getOrderStatuses } from '../../api/order-statuses'
import type { OrderResponse, OrderStatusResponse } from '../../api/types'
import OrderTape from '../../components/order/OrderTape'
import OrderTotal from '../../components/order/OrderTotal'
import Breadcrumbs from '../../components/ui/Breadcrumbs'
import Facts from '../../components/ui/Facts'
import PaymentRequisites from '../../components/ui/PaymentRequisites'
import Section from '../../components/ui/Section'
import { deliveryAddress, trackingUrl } from '../../utils/delivery'
import { formatDate } from '../../utils/formatDate'
import { isFinalStatus } from '../../utils/orderStatus'
import { formatPhone } from '../../utils/phone'
import './OrderDetail.css'

export default function OrderDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [order, setOrder] = useState<OrderResponse | null>(null)
  const [statuses, setStatuses] = useState<OrderStatusResponse[]>([])

  useEffect(() => {
    if (!id) { navigate('/account', { replace: true }); return }
    Promise.all([getOrder(Number(id)), getOrderStatuses()])
      .then(([o, s]) => { setOrder(o); setStatuses(s) })
      .catch(() => navigate('/account', { replace: true }))
  }, [id, navigate])

  if (!order) return <div className="page container" aria-busy="true" />

  const { delivery, recipient } = order

  return (
    <div className="page container">
      <Breadcrumbs path={[{ label: 'Кабінет', to: '/account' }, { label: 'Замовлення', to: '/account?tab=orders' }]} current={order.orderNumber} />
      <h1 className="page-title page-title--large">Замовлення {order.orderNumber}</h1>
      <p className="page-lead">{formatDate(order.date)}. Стан: {order.status}.</p>

      <div className="order-page__tape"><OrderTape status={order.status} statuses={statuses} /></div>

      <div className="order-page__layout">
        <div>
          <Section title="Склад замовлення">
            <ul className="order-items">
              {order.items.map((item, i) => (
                <li key={i}>
                  <p>{item.name}</p>
                  <p>{Number((item.qty * item.price).toFixed(2))} грн</p>
                  <p>{item.qty} шт × {item.price} грн</p>
                </li>
              ))}
            </ul>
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
              [delivery.method === 'nova-poshta' ? 'Нова Пошта' : 'Укрпошта', deliveryAddress(delivery)],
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
