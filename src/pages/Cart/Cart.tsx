import { useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Button } from 'antd'
import { observer } from 'mobx-react-lite'
import PriceBreakdown from '../../components/cart/PriceBreakdown'
import Breadcrumbs from '../../components/ui/Breadcrumbs'
import DesignRibbon from '../../components/ui/DesignRibbon'
import PeakSeasonBanner from '../../components/ui/PeakSeasonBanner'
import { ProductRibbon } from '../../components/ui/ProductCards'
import ProductPicture from '../../components/ui/ProductPicture'
import QtyStepper from '../../components/ui/QtyStepper'
import { cartItemTotal, type CartItem } from '../../stores/CartStore'
import { useRootStore } from '../../stores/RootStore'
import type { RibbonColor } from '../../types/product'
import { itemFacts } from '../../utils/itemFacts'
import { splitNames, type NamesData } from '../../utils/names'
import { freeDeliveryFrom, isDeliveryFree } from '../../utils/shopTerms'
import './Cart.css'

/** The thing as it will be made. A ribbon lies on the mat along the whole card */
function Picture({ item }: { item: CartItem }) {
  const { ribbonCustomization: design, namesData } = item
  const text = {
    names: namesData?.groups.flatMap(g => splitNames(g.names)),
    className: namesData?.groups[0]?.className || undefined,
  }
  const color = item.productColor as RibbonColor | undefined

  if (design) return <div className="cart-item__mat mat"><DesignRibbon design={design} {...text} whole /></div>
  if (item.productCategory === 'Стрічки') {
    return (
      <div className="cart-item__mat mat">
        <ProductRibbon product={{ name: item.productName, color }} school={namesData?.school || undefined} {...text} />
      </div>
    )
  }
  return (
    <div className="cart-item__picture">
      <ProductPicture product={{ name: item.productName, categoryName: item.productCategory, color }} />
    </div>
  )
}

function Names({ data }: { data: NamesData }) {
  const groups = data.groups.filter(g => splitNames(g.names).length > 0)
  if (!data.school.trim() && groups.length === 0) return null

  return (
    <div className="cart-item__names">
      {data.school.trim() && <p>{data.school}</p>}
      {groups.map((g, i) => (
        <p key={i}>
          {g.className.trim() && <strong>{g.className}: </strong>}
          {splitNames(g.names).join(', ')}
        </p>
      ))}
    </div>
  )
}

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
              <li key={item.id} className="cart-item">
                <Picture item={item} />
                <div className="cart-item__text">
                  <h2>{item.productName}</h2>
                  <PriceBreakdown item={item} className="cart-item__price" />
                  {itemFacts(item).length > 0 && (
                    <dl className="cart-item__facts">
                      {itemFacts(item).map(([label, value]) => (
                        <div key={label}>
                          <dt>{label}:</dt>
                          <dd>{value}</dd>
                        </div>
                      ))}
                    </dl>
                  )}
                  {item.namesData && <Names data={item.namesData} />}
                </div>
                <div className="cart-item__side">
                  <p className="cart-item__total">{cartItemTotal(item)} грн</p>
                  <QtyStepper value={item.qty} onChange={qty => cart.updateQty(item.id, qty)} />
                  <button type="button" className="cart-item__remove" onClick={() => cart.removeItem(item.id)}>Видалити</button>
                </div>
              </li>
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
