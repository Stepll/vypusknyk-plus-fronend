import { Link } from 'react-router-dom'
import { Button } from 'antd'
import OrderCard from '../../components/order/OrderCard'
import { useMyOrders } from './useMyOrders'

/** Orders of the signed-in buyer */
export default function MyOrders() {
  const { orders, statuses, failed } = useMyOrders()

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
