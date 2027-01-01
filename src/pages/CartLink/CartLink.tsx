import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Button } from 'antd'
import { observer } from 'mobx-react-lite'
import { ApiError } from '../../api/client'
import { getProduct, productPath } from '../../api/products'
import type { ProductResponse } from '../../api/types'
import CartLine from '../../components/cart/CartLine'
import NamesDrawer from '../../components/ui/NamesDrawer'
import { nextTierHint, readyRibbonTiers } from '../../constants/ribbonPrice'
import { initialData } from '../../ssr/initialData'
import { cartItemTotal, itemFabric, ribbonsOf, unitPrice, type CartItem } from '../../stores/CartStore'
import { useRootStore } from '../../stores/RootStore'
import { parseCartLink } from '../../utils/cartLink'
import { countNames, type NamesData } from '../../utils/names'
import { plural } from '../../utils/plural'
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
  const ended: ProductResponse[] = []
  const lines = wanted.flatMap(({ id, qty: asked }) => {
    const product = found[id]
    const mine = changes[id] ?? {}
    if (!product || mine.removed) return []
    if (product.availability === 'out_of_stock') { ended.push(product); return [] }
    const minimum = Math.max(1, product.minOrder)
    if (asked !== undefined && asked < minimum) raised.push(product)
    const names = mine.names ?? NO_NAMES
    const qty = Math.max(mine.qty ?? asked ?? minimum, minimum, countNames(names.groups))
    const item: CartItem = {
      id: String(id),
      productId: id,
      productName: product.name,
      productCategory: product.categoryName,
      productColor: product.color,
      imageUrl: product.imageUrl,
      basePrice: product.price,
      tiers: product.takesNames ? readyRibbonTiers(settings, product.name, product.price) : undefined,
      qty,
      namesData: product.takesNames && countNames(names.groups) > 0 ? names : null,
    }
    return [{ product, minimum, names, item }]
  })
  // They will lie in the cart together with what is already there
  const all = [...cart.items, ...lines.map(l => l.item)]
  const total = lines.reduce((sum, l) => sum + cartItemTotal(l.item, all), 0)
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
    ...ended.map(p => `«${p.name}» зараз немає в наявності, товар пропущено`),
    ...raised.map(p => `«${p.name}» продаємо від ${p.minOrder} шт, кількість збільшено`),
  ]
  const notesList = notes.length > 0 && <ul className="cart-link__notes">{notes.map(n => <li key={n}>{n}</li>)}</ul>

  if (lines.length === 0) {
    const waiting = !loaded && !failed
    return (
      <div className="page container">
        <h1 className="page-title page-title--large">{waiting ? 'Відкриваємо список…' : 'Список порожній'}</h1>
        {!waiting && (
          <>
            <p className="page-lead">
              {failed ? 'Не вдалося завантажити товари. Оновіть сторінку.' : 'Оберіть товари в каталозі або створіть стрічку з власним написом.'}
            </p>
            {notesList}
            <p className="cart-empty">
              <Link to="/catalog"><Button type="primary" className="main-btn">Перейти до каталогу</Button></Link>
              <Link to="/constructor/ribbon"><Button className="main-btn">Відкрити конструктор</Button></Link>
            </p>
          </>
        )}
      </div>
    )
  }

  return (
    <div className="page container">
      <h1 className="page-title page-title--large">Ваш список</h1>
      <p className="page-lead">
        Перевірте товари й кількість. Замовлення ще не створено: спершу все потрапить у кошик, а оформите ви його самі.
      </p>
      {notesList}

      <div className="cart-layout">
        <ul className="cart-items">
          {lines.map(({ product, minimum, item }) => {
            const named = item.namesData ? countNames(item.namesData.groups) : 0
            const price = item.tiers && unitPrice(item, all)
            const hint = item.tiers && nextTierHint(item.tiers, ribbonsOf(itemFabric(item), all), 'named')
            return (
              <CartLine
                key={product.id}
                item={item}
                all={all}
                to={`/catalog/${product.id}`}
                minQty={Math.max(minimum, named)}
                onQty={qty => change(product.id, { qty })}
                onRemove={() => change(product.id, { removed: true })}
              >
                {price && (
                  <div className="cart-link__names">
                    <Button onClick={() => setNamesFor(product.id)}>
                      {named > 0 ? `Змінити ${named} ${plural(named, ["ім'я", 'імені', 'імен'])}` : 'Додати імена'}
                    </Button>
                    <span>З іменем {price.named} грн за стрічку{hint && `. ${hint}`}</span>
                  </div>
                )}
              </CartLine>
            )
          })}
        </ul>

        <aside className="cart-summary paper">
          <h2>Разом без доставки</h2>
          <p className="cart-summary__sum">{total} грн</p>
          {cart.items.length > 0 && <p>У кошику вже є {cart.totalQty} шт, цей список додасться до них.</p>}
          {minAmount > 0 && total < minAmount && <p className="cart-summary__min">Мінімальна сума замовлення {minAmount} грн</p>}
          <Button type="primary" block className="main-btn" onClick={addAll}>Додати до кошика</Button>
          <Link to="/catalog" className="main-link">Дивитися каталог</Link>
        </aside>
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
