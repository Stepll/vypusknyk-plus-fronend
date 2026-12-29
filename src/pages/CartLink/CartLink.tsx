import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Button } from 'antd'
import { observer } from 'mobx-react-lite'
import { ApiError } from '../../api/client'
import { getProduct, productPath } from '../../api/products'
import type { ProductResponse } from '../../api/types'
import PriceBreakdown from '../../components/cart/PriceBreakdown'
import NamesDrawer from '../../components/ui/NamesDrawer'
import ProductPicture from '../../components/ui/ProductPicture'
import { nextTierHint, readyRibbonTiers, tierFor } from '../../constants/ribbonPrice'
import { initialData } from '../../ssr/initialData'
import { cartItemTotal, type CartItem } from '../../stores/CartStore'
import { useRootStore } from '../../stores/RootStore'
import { parseCartLink } from '../../utils/cartLink'
import { countNames, type NamesData } from '../../utils/names'
import { plural } from '../../utils/plural'
import { productColor } from '../../utils/productColor'
import '../Cart/Cart.css'
import './CartLink.css'

/** null = the shop has no such product */
type Found = Record<number, ProductResponse | null>
interface Change { qty?: number; names?: NamesData; removed?: boolean }

const NO_NAMES: NamesData = { school: '', groups: [{ className: '', names: '' }] }

/**
 * Opens a link with a ready list of products, usually made by an AI assistant. Nothing gets into the cart
 * without a click: messengers and chats open links by themselves, and the buyer may have a cart already.
 */
const CartLink = observer(function CartLink() {
  const { search } = useLocation()
  // Another link opened on the same page starts from scratch
  return <CartLinkContent key={search} search={search} />
})

const CartLinkContent = observer(function CartLinkContent({ search }: { search: string }) {
  const { cart, settings } = useRootStore()
  const navigate = useNavigate()
  const { wanted, unread } = useMemo(() => parseCartLink(search), [search])

  const [found, setFound] = useState<Found>(() => Object.fromEntries(
    wanted.map(w => [w.id, initialData<ProductResponse | null>(productPath(w.id))]).filter(([, p]) => p !== undefined),
  ))
  const [failed, setFailed] = useState(false)
  const [changes, setChanges] = useState<Record<number, Change>>({})
  const [namesFor, setNamesFor] = useState<number | null>(null)

  useEffect(() => {
    let left = false
    Promise.all(wanted.map(async ({ id }) => {
      try {
        return [id, await getProduct(id)] as const
      } catch (e) {
        if (e instanceof ApiError && e.status === 404) return [id, null] as const
        throw e
      }
    }))
      .then(list => { if (!left) setFound(Object.fromEntries(list)) })
      .catch(() => { if (!left) setFailed(true) })
    return () => { left = true }
  }, [wanted])

  const change = (id: number, next: Change) => setChanges(all => ({ ...all, [id]: { ...all[id], ...next } }))

  const loaded = wanted.every(w => found[w.id] !== undefined)
  const missing = wanted.filter(w => found[w.id] === null)
  const raised: ProductResponse[] = []
  const lines = wanted.flatMap(({ id, qty: asked }) => {
    const product = found[id]
    const mine = changes[id] ?? {}
    if (!product || mine.removed) return []
    const minimum = Math.max(1, product.minOrder)
    if (asked !== undefined && asked < minimum) raised.push(product)
    const names = mine.names ?? NO_NAMES
    const isRibbon = product.categoryName === 'Стрічки'
    const qty = Math.max(mine.qty ?? asked ?? minimum, minimum, countNames(names.groups))
    const item: CartItem = {
      id: String(id),
      productId: id,
      productName: product.name,
      productCategory: product.categoryName,
      productColor: productColor(product),
      basePrice: product.price,
      tiers: isRibbon ? readyRibbonTiers(settings, product.name, product.price) : undefined,
      qty,
      namesData: isRibbon && countNames(names.groups) > 0 ? names : null,
    }
    return [{ product, minimum, names, item }]
  })
  const total = lines.reduce((sum, l) => sum + cartItemTotal(l.item), 0)
  const minAmount = settings.getNumber('min_order_amount', 0)
  const naming = lines.find(l => l.product.id === namesFor)

  function addAll() {
    for (const { item } of lines) {
      const { id: _, ...rest } = item
      cart.addItem(rest)
    }
    navigate('/cart', { replace: true }) // «Back» must not offer to add the same again
  }

  const notes = [
    ...unread.map(part => `Не вдалося прочитати частину посилання: «${part}»`),
    ...missing.map(w => `Товару з кодом ${w.id} немає в каталозі, його пропущено`),
    ...raised.map(p => `«${p.name}» продаємо від ${p.minOrder} шт, кількість збільшено`),
  ]
  const notesList = notes.length > 0 && <ul className="cart-link__notes">{notes.map(n => <li key={n}>{n}</li>)}</ul>

  if (lines.length === 0) {
    const waiting = !loaded && !failed
    return (
      <div className="cart-page">
        <div className="cart-page__container cart-link__empty">
          <h1 className="cart-title">{waiting ? 'Відкриваємо список…' : 'Список порожній'}</h1>
          {!waiting && (
            <>
              {notesList}
              <p>{failed ? 'Не вдалося завантажити товари. Оновіть сторінку.' : 'Оберіть товари в каталозі або складіть стрічку з власним написом.'}</p>
              <div className="cart-link__links">
                <Link to="/catalog"><Button type="primary" size="large">Перейти до каталогу</Button></Link>
                <Link to="/constructor/ribbon"><Button size="large">Конструктор стрічок</Button></Link>
              </div>
            </>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="cart-page">
      <div className="cart-page__container cart-link">
        <div className="cart-layout">
          <div className="cart-items">
            <h1 className="cart-title">Ваш список</h1>
            <p className="cart-link__lead">
              Перевірте товари й кількість. Замовлення ще не створено: спершу все потрапить у кошик, а оформите ви його самі.
            </p>
            {notesList}

            {lines.map(({ product, minimum, item }) => {
              const named = item.namesData ? countNames(item.namesData.groups) : 0
              const price = item.tiers && tierFor(item.tiers, item.qty)
              const hint = item.tiers && nextTierHint(item.tiers, item.qty, 'named')
              return (
                <div key={product.id} className="cart-item">
                  <div className="cart-item__color-bar" />
                  <div className="cart-item__body">
                    <div className="cart-item__header">
                      <div className="cart-link__picture"><ProductPicture product={{ ...product, color: productColor(product) }} /></div>
                      <div className="cart-link__about">
                        <h2 className="cart-item__name">
                          <Link to={`/catalog/${product.id}`} className="cart-link__name">{product.name}</Link>
                        </h2>
                        <PriceBreakdown item={item} className="cart-item__breakdown" />
                      </div>
                      <button className="cart-item__remove" onClick={() => change(product.id, { removed: true })} aria-label={`Прибрати: ${product.name}`}>×</button>
                    </div>

                    {price && (
                      <div className="cart-link__names">
                        <Button onClick={() => setNamesFor(product.id)}>
                          {named > 0 ? `${named} ${plural(named, ["ім'я", 'імені', 'імен'])}, змінити` : 'Додати імена'}
                        </Button>
                        <span>З іменем {price.named} грн за стрічку{hint && `. ${hint}`}</span>
                      </div>
                    )}

                    <div className="cart-item__footer">
                      <div className="cart-item__qty">
                        <button className="cart-item__qty-btn" aria-label="Менше" disabled={item.qty <= Math.max(minimum, named)}
                          onClick={() => change(product.id, { qty: item.qty - 1 })}>−</button>
                        <span className="cart-item__qty-val">{item.qty}</span>
                        <button className="cart-item__qty-btn" aria-label="Більше"
                          onClick={() => change(product.id, { qty: item.qty + 1 })}>+</button>
                      </div>
                      <span className="cart-item__total">{cartItemTotal(item)} грн</span>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>

          <div className="cart-summary">
            <h2 className="cart-summary__title">Разом</h2>
            <div className="cart-summary__total">
              <span>Без доставки</span>
              <span className="cart-summary__total-value">{total} грн</span>
            </div>
            <Button type="primary" className="cart-summary__order-btn" onClick={addAll}>Додати до кошика</Button>
            {cart.items.length > 0 && (
              <p className="cart-link__note">У кошику вже є {cart.totalQty} шт, цей список додасться до них</p>
            )}
            {minAmount > 0 && total < minAmount && (
              <p className="cart-link__note">Мінімальна сума замовлення: {minAmount} грн</p>
            )}
            <Link to="/catalog" className="cart-summary__continue">Дивитися каталог</Link>
          </div>
        </div>
      </div>

      {naming && (
        <NamesDrawer
          open
          onClose={() => setNamesFor(null)}
          data={naming.names}
          onChange={names => change(naming.product.id, { names })}
        />
      )}
    </div>
  )
})

export default CartLink
