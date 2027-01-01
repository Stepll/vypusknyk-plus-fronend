import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { OrderResponse, OrderStatusResponse } from '../../api/types'
import { deliveryAddress, PICKUP, trackingUrl } from '../../utils/delivery'
import { formatDate } from '../../utils/formatDate'
import OrderTape from './OrderTape'
import './OrderCard.css'

interface OrderCardProps {
  order: OrderResponse
  statuses: OrderStatusResponse[]
  /** Page of the order, for the owner of an account */
  to?: string
  children?: ReactNode
}

/** An order in a list */
export default function OrderCard({ order, statuses, to, children }: OrderCardProps) {
  const { delivery } = order
  return (
    <li className="order-card">
      <div className="order-card__head">
        <h2>{to ? <Link to={to}>{order.orderNumber}</Link> : order.orderNumber}</h2>
        <p>{formatDate(order.date)}</p>
        <p className="order-card__sum">{order.total} грн</p>
      </div>
      {statuses.some(s => s.name === order.status) ? <OrderTape status={order.status} statuses={statuses} delivery={delivery.method} /> : <p>{order.status}</p>}
      <ul className="order-card__items">
        {order.items.map((item, i) => <li key={i}>{item.name}, {item.qty} шт</li>)}
      </ul>
      <p className="order-card__note">
        {order.paymentName}
        {order.freeDelivery && ', доставка безкоштовна'}
        {delivery.method === PICKUP && `, самовивіз: ${deliveryAddress(delivery)}`}
        {order.paidAmount > 0 && `, сплачено ${order.paidAmount} грн`}
        {delivery.trackingNumber && (
          <>
            , посилка{' '}
            <a href={trackingUrl(delivery.method, delivery.trackingNumber)} target="_blank" rel="noreferrer">{delivery.trackingNumber}</a>
          </>
        )}
      </p>
      {children}
      {to && (
        <p className="order-card__links">
          <Link to={to} className="main-link">Відкрити замовлення</Link>
          <Link to={`${to}/repeat`} className="main-link">Замовити ще раз</Link>
        </p>
      )}
    </li>
  )
}
