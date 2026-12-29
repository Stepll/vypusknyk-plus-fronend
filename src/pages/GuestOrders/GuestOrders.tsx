import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Button } from 'antd'
import { observer } from 'mobx-react-lite'
import { getGuestOrders } from '../../api/guest'
import { getOrderStatuses } from '../../api/order-statuses'
import type { OrderResponse, OrderStatusResponse } from '../../api/types'
import OrderCard from '../../components/order/OrderCard'
import PaymentRequisites from '../../components/ui/PaymentRequisites'
import { useRootStore } from '../../stores/RootStore'
import { isFinalStatus } from '../../utils/orderStatus'

const GuestOrders = observer(function GuestOrders() {
  const { auth } = useRootStore()
  const navigate = useNavigate()
  const [orders, setOrders] = useState<OrderResponse[]>()
  const [statuses, setStatuses] = useState<OrderStatusResponse[]>([])

  useEffect(() => {
    if (auth.isLoggedIn) {
      navigate('/account', { replace: true })
      return
    }
    getOrderStatuses().then(setStatuses).catch(() => {})
    getGuestOrders()
      .then(res => setOrders(res.items))
      .catch(() => setOrders([]))
  }, [auth.isLoggedIn, navigate])

  return (
    <div className="page container">
      <h1 className="page-title page-title--large">Мої замовлення</h1>
      <p className="page-lead">
        Тут замовлення з цього пристрою. <Link to="/auth" className="main-link">Увійдіть</Link>, щоб бачити всі й зберегти їх в акаунті.
      </p>

      {orders?.length === 0 && (
        <div className="page-empty">
          <p>Замовлень ще немає.</p>
          <Link to="/catalog"><Button type="primary" className="main-btn">Перейти до каталогу</Button></Link>
        </div>
      )}
      {!!orders?.length && (
        <ul className="order-cards">
          {orders.map(order => (
            <OrderCard key={order.id} order={order} statuses={statuses}>
              {!isFinalStatus(statuses, order.status) && <PaymentRequisites order={order} />}
            </OrderCard>
          ))}
        </ul>
      )}
    </div>
  )
})

export default GuestOrders
