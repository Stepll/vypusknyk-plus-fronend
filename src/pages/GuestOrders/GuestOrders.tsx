import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { observer } from 'mobx-react-lite'
import { getGuestOrders } from '../../api/guest'
import { useRootStore } from '../../stores/RootStore'
import { getOrderStatuses } from '../../api/order-statuses'
import type { OrderResponse, OrderStatusResponse } from '../../api/types'
import { isFinalStatus, statusColor } from '../../utils/orderStatus'
import { trackingUrl } from '../../utils/delivery'
import PaymentRequisites from '../../components/ui/PaymentRequisites'

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('uk-UA', { day: '2-digit', month: 'long', year: 'numeric' })
}

const GuestOrders = observer(function GuestOrders() {
  const { auth } = useRootStore()
  const navigate = useNavigate()
  const [orders, setOrders] = useState<OrderResponse[]>([])
  const [statuses, setStatuses] = useState<OrderStatusResponse[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (auth.isLoggedIn) {
      navigate('/account', { replace: true })
      return
    }
    getOrderStatuses().then(setStatuses).catch(() => {})
    getGuestOrders()
      .then(res => setOrders(res.items))
      .catch(() => setOrders([]))
      .finally(() => setLoading(false))
  }, [auth.isLoggedIn, navigate])

  return (
    <div style={{ minHeight: '100vh', background: 'transparent' }}>
      <section style={{
        background: 'transparent',
        padding: '104px 24px 8px',
        textAlign: 'center',
      }}>
        <div style={{ maxWidth: 560, margin: '0 auto' }}>
          <h1 className="hand-title" style={{ margin: '0 0 12px' }}>
            Мої замовлення
          </h1>
          <p style={{ fontSize: 16, color: 'var(--muted)', lineHeight: 1.6, margin: 0 }}>
            Замовлення з цього пристрою.{' '}
            <Link to="/auth" style={{ color: 'var(--ink)' }}>Увійдіть</Link>, щоб бачити всі замовлення та зберегти їх в акаунті.
          </p>
        </div>
      </section>

      <section style={{ maxWidth: 720, margin: '0 auto', padding: '32px 16px 80px' }}>
        {loading ? (
          <div style={{ textAlign: 'center', color: 'var(--muted)', padding: '60px 0' }}>
            Завантаження...
          </div>
        ) : orders.length === 0 ? (
          <div style={{ textAlign: 'center', color: 'var(--muted)', padding: '60px 0' }}>
            <p style={{ fontSize: 18, marginBottom: 16 }}>Замовлень поки немає</p>
            <Link to="/catalog" style={{ color: 'var(--ink)' }}>Перейти до каталогу</Link>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {orders.map(order => (
              <div
                key={order.id}
                style={{
                  border: '1px solid var(--line)',
                  borderRadius: 12,
                  padding: '20px 24px',
                  background: 'var(--paper)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 8 }}>
                  <div>
                    <span style={{ fontWeight: 700, fontSize: 16 }}>{order.orderNumber}</span>
                    <span style={{ color: 'var(--muted)', fontSize: 14, marginLeft: 12 }}>{formatDate(order.date)}</span>
                  </div>
                  <span style={{
                    padding: '2px 10px',
                    borderRadius: 20,
                    fontSize: 13,
                    fontWeight: 600,
                    background: `${statusColor(statuses, order.status)}18`,
                    color: statusColor(statuses, order.status),
                  }}>
                    {order.status}
                  </span>
                </div>

                <div style={{ marginTop: 12, fontSize: 14, color: 'var(--text)' }}>
                  {order.items.map((item, i) => (
                    <div key={i}>{item.name} × {item.qty}</div>
                  ))}
                </div>

                <div style={{ marginTop: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontWeight: 700, fontSize: 16 }}>{order.total} грн</span>
                </div>
                <div style={{ marginTop: 4, fontSize: 14, color: 'var(--muted)' }}>
                  {order.paymentName}{order.freeDelivery && ', доставка безкоштовна'}{order.paidAmount > 0 && `, сплачено ${order.paidAmount} грн`}
                </div>
                {order.delivery.trackingNumber && (
                  <div style={{ marginTop: 4, fontSize: 14, color: 'var(--text)' }}>
                    Посилка{' '}
                    <a href={trackingUrl(order.delivery.method, order.delivery.trackingNumber)} target="_blank" rel="noreferrer" style={{ color: 'var(--ink)' }}>
                      {order.delivery.trackingNumber}
                    </a>
                  </div>
                )}
                {!isFinalStatus(statuses, order.status) && <PaymentRequisites order={order} />}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
})

export default GuestOrders
