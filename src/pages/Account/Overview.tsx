import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Button } from 'antd'
import { observer } from 'mobx-react-lite'
import { getMyPromoCards } from '../../api/promotions'
import OrderCard from '../../components/order/OrderCard'
import PaymentRequisites from '../../components/ui/PaymentRequisites'
import { useRootStore } from '../../stores/RootStore'
import { isFinalStatus } from '../../utils/orderStatus'
import { plural } from '../../utils/plural'
import { useMyOrders } from './useMyOrders'
import './Overview.css'

/** What matters now: orders on their way, what is left to pay, and shortcuts */
const Overview = observer(function Overview() {
  const { auth } = useRootStore()
  const { orders, statuses, failed } = useMyOrders()
  const [promoCount, setPromoCount] = useState(0)

  useEffect(() => {
    getMyPromoCards().then(cards => setPromoCount(cards.length)).catch(() => {})
  }, [])

  const current = orders?.filter(o => !isFinalStatus(statuses, o.status)) ?? []
  const last = orders?.[0]
  const designs = auth.savedDesigns.length + auth.savedBadgeDesigns.length + auth.savedCertificateDesigns.length

  return (
    <div className="account-overview">
      <section>
        <h2 className="account-overview__title">{current.length > 1 ? 'Поточні замовлення' : 'Поточне замовлення'}</h2>
        {failed && <p role="alert">Не вдалося завантажити замовлення. Оновіть сторінку.</p>}
        {!failed && !orders && <p aria-busy="true">Завантаження...</p>}
        {current.length > 0 && (
          <ul className="order-cards">
            {current.map(order => {
              const left = Number((order.total - order.paidAmount).toFixed(2))
              return (
                <OrderCard key={order.id} order={order} statuses={statuses} to={`/orders/${order.id}`}>
                  <p>{left > 0 ? <>Лишилося сплатити <strong>{left} грн</strong></> : 'Повністю сплачено'}</p>
                  <PaymentRequisites order={order} />
                </OrderCard>
              )
            })}
          </ul>
        )}
        {orders && current.length === 0 && (
          <div className="account-overview__empty">
            <p>{last ? 'Усі замовлення виконано.' : 'Замовлень ще немає.'}</p>
            <div className="account-overview__buttons">
              {last && <Link to={`/orders/${last.id}/repeat`}><Button type="primary" className="main-btn">Повторити {last.orderNumber}</Button></Link>}
              <Link to="/catalog"><Button type={last ? 'default' : 'primary'} className="main-btn">Перейти до каталогу</Button></Link>
            </div>
          </div>
        )}
      </section>

      <ul className="account-overview__more">
        <li>
          <Link to="/account?tab=discounts" className="main-link">Знижки</Link>
          <p>{promoCount > 0
            ? `${promoCount} ${plural(promoCount, ['промокод чекає', 'промокоди чекають', 'промокодів чекають'])} на замовлення`
            : 'Промокоди й завдання, за які їх дають'}</p>
        </li>
        <li>
          <Link to="/account?tab=designs" className="main-link">Дизайни</Link>
          <p>{designs > 0
            ? `${designs} ${plural(designs, ['збережений дизайн', 'збережені дизайни', 'збережених дизайнів'])}`
            : 'Тут будуть дизайни з конструктора'}</p>
        </li>
        <li>
          <Link to="/account?tab=profile" className="main-link">Профіль</Link>
          <p>Контакти, доставка й пароль</p>
        </li>
      </ul>
    </div>
  )
})

export default Overview
