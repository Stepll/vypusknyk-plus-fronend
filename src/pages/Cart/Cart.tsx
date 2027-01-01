import { useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Button } from 'antd'
import { observer } from 'mobx-react-lite'
import CartLine from '../../components/cart/CartLine'
import Breadcrumbs from '../../components/ui/Breadcrumbs'
import PeakSeasonBanner from '../../components/ui/PeakSeasonBanner'
import { useRootStore } from '../../stores/RootStore'
import { freeDeliveryFrom, isDeliveryFree } from '../../utils/shopTerms'
import './Cart.css'

const Cart = observer(function Cart() {
  const { cart, settings, toast } = useRootStore()
  const navigate = useNavigate()

  useEffect(() => {
    cart.refreshPrices().then(messages => messages.forEach(m => toast.show(m)))
  }, [cart, toast])

  const heading = (
    <>
      <Breadcrumbs path={[{ label: 'Головна', to: '/' }]} current="Кошик" />
      <h1 className="page-title page-title--large">{cart.items.length > 0 ? 'Кошик' : 'Кошик порожній'}</h1>
    </>
  )

  if (cart.items.length === 0) {
    return (
      <div className="page container">
        {heading}
        <p className="page-lead">Оберіть стрічку в каталозі або створіть свою в конструкторі.</p>
        <p className="cart-empty">
          <Link to="/catalog"><Button type="primary" className="main-btn">Перейти до каталогу</Button></Link>
          <Link to="/constructor/ribbon"><Button className="main-btn">Відкрити конструктор</Button></Link>
        </p>
      </div>
    )
  }

  const total = cart.totalPrice
  const minAmount = settings.getNumber('min_order_amount', 0)
  const belowMin = minAmount > 0 && total < minAmount
  const freeFrom = freeDeliveryFrom(settings)

  return (
    <div className="page">
      <PeakSeasonBanner />
      <div className="container">
        {heading}

        <div className="cart-layout">
          <ul className="cart-items">
            {cart.items.map(item => (
              <CartLine
                key={item.id}
                item={item}
                all={cart.items}
                onQty={qty => cart.updateQty(item.id, qty)}
                onRemove={() => cart.removeItem(item.id)}
              />
            ))}
          </ul>

          <aside className="cart-summary paper">
            <h2>Разом</h2>
            <p className="cart-summary__sum">{total} грн</p>
            <p>
              {isDeliveryFree(total, settings)
                ? 'Доставка безкоштовна.'
                : `Доставка за тарифами пошти.${freeFrom > 0 ? ` До безкоштовної не вистачає ${freeFrom - total} грн.` : ''}`}
            </p>
            <Button type="primary" block className="main-btn" onClick={() => navigate('/checkout')} disabled={belowMin}>
              Оформити замовлення
            </Button>
            {belowMin && <p className="cart-summary__min">Мінімальна сума замовлення {minAmount} грн</p>}
            <Link to="/catalog" className="main-link">Продовжити покупки</Link>
          </aside>
        </div>
      </div>
    </div>
  )
})

export default Cart
