import { Link, Navigate, useLocation } from 'react-router-dom'
import { Button } from 'antd'
import { observer } from 'mobx-react-lite'
import type { OrderResponse } from '../../api/types'
import { getGuestToken } from '../../api/guest'
import TelegramInvite from '../../components/order/TelegramInvite'
import CuttingMat from '../../components/ui/CuttingMat'
import PaymentRequisites from '../../components/ui/PaymentRequisites'
import RibbonEditorPreview from '../../components/ui/RibbonEditorPreview'
import { useRootStore } from '../../stores/RootStore'
import '../NotFound/NotFound.css'
import './OrderSuccess.css'

const OrderSuccess = observer(function OrderSuccess() {
  const { auth } = useRootStore()
  const { order } = (useLocation().state ?? {}) as { order?: OrderResponse }

  if (!order) return <Navigate to="/" replace />

  return (
    <div className="not-found">
      <CuttingMat>
        <RibbonEditorPreview mainText="Дякуємо!" color="red" whole />
      </CuttingMat>
      <div className="container">
        <h1 className="page-title page-title--large">Замовлення прийнято</h1>
        <p className="page-lead">
          Номер замовлення <strong>{order.orderNumber}</strong>. Ми зв'яжемось з вами найближчим часом для підтвердження.
        </p>
        <div className="order-success__payment">
          <PaymentRequisites order={order} />
          <TelegramInvite orderId={order.id} token={auth.isLoggedIn ? undefined : getGuestToken()} />
        </div>
        <div className="order-success__actions">
          <Link to={auth.isLoggedIn ? '/account?tab=orders' : '/orders/guest'}>
            <Button type="primary" className="main-btn">Мої замовлення</Button>
          </Link>
          <Link to="/catalog" className="main-link">Повернутися до каталогу</Link>
        </div>
      </div>
    </div>
  )
})

export default OrderSuccess
