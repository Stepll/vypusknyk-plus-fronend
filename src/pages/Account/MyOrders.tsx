import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Button } from 'antd'
import { getOrderStatuses } from '../../api/order-statuses'
import { getUserOrders } from '../../api/orders'
import type { OrderResponse, OrderStatusResponse } from '../../api/types'
import OrderCard from '../../components/order/OrderCard'

/** Orders of the signed-in buyer */
export default function MyOrders() {
  const [orders, setOrders] = useState<OrderResponse[]>()
  const [failed, setFailed] = useState(false)
  const [statuses, setStatuses] = useState<OrderStatusResponse[]>([])

  useEffect(() => {
    getOrderStatuses().then(setStatuses).catch(() => {})
    getUserOrders().then(res => setOrders(res.items)).catch(() => setFailed(true))
  }, [])

  if (failed) return <div className="page-empty" role="alert"><p>Не вдалося завантажити замовлення. Оновіть сторінку.</p></div>
  if (!orders) return <div className="page-empty" aria-busy="true"><p>Завантаження...</p></div>
  if (orders.length === 0) {
    return (
      <div className="page-empty">
        <p>Замовлень ще немає.</p>
        <Link to="/catalog"><Button type="primary" className="main-btn">Перейти до каталогу</Button></Link>
      </div>
    )
  }

  return (
    <ul className="order-cards">
      {orders.map(order => <OrderCard key={order.id} order={order} statuses={statuses} to={`/orders/${order.id}`} />)}
    </ul>
  )
}
