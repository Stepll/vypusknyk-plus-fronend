import { useEffect, useMemo, useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { Button, Drawer } from 'antd'
import { observer } from 'mobx-react-lite'
import { quoteItems, type QuoteItem } from '../../api/cart'
import { ApiError } from '../../api/client'
import { getOrder } from '../../api/orders'
import { getProduct } from '../../api/products'
import type { OrderResponse, ProductResponse } from '../../api/types'
import CartLine from '../../components/cart/CartLine'
import Breadcrumbs from '../../components/ui/Breadcrumbs'
import NamesDrawer from '../../components/ui/NamesDrawer'
import NamesTextarea from '../../components/ui/NamesTextarea'
import { cartItemTotal, toOrderItem } from '../../stores/CartStore'
import { useRootStore } from '../../stores/RootStore'
import { plural } from '../../utils/plural'
import { lineNames, minQty, namesKind, pastYear, toCartItem, toLine, withoutNames, type RepeatLine } from './repeatLine'
import '../Cart/Cart.css'
import '../CartLink/CartLink.css'
import './RepeatOrder.css'

const QUOTE_DELAY_MS = 300

/** A product that is gone is found out from the price request, other failures stop the page */
async function currentProduct(id: number): Promise<ProductResponse | undefined> {
  try {
    return await getProduct(id)
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) return undefined
    throw e
  }
}

/** Puts the things of an old order into the cart: today's prices, the same names or new ones */
const RepeatOrder = observer(function RepeatOrder() {
  const { id = '' } = useParams<{ id: string }>()
  const { auth, cart, settings } = useRootStore()
  const navigate = useNavigate()
  const [order, setOrder] = useState<OrderResponse>()
  const [lines, setLines] = useState<RepeatLine[]>()
  const [quotes, setQuotes] = useState<Record<string, QuoteItem>>()
  const [error, setError] = useState('')
  const [namesFor, setNamesFor] = useState<string | null>(null)

  useEffect(() => {
    let left = false
    async function load() {
      const found = await getOrder(Number(id))
      const contents = found.contents ?? []
      const products = await Promise.all(contents.map(item => item.productId ? currentProduct(item.productId) : undefined))
      if (left) return
      setOrder(found)
      setLines(contents.map((item, i) => toLine(item, i, products[i])))
    }
    load().catch(() => { if (!left) setError('Не вдалося завантажити замовлення. Оновіть сторінку.') })
    return () => { left = true }
  }, [id])

  const shown = useMemo(() => lines?.filter(l => !l.removed) ?? [], [lines])
  // Names and quantities change the price, the price itself must not ask for it again
  const request = useMemo(() => JSON.stringify(shown.map(l => toCartItem(l)).map((item, _, all) => [item.id, toOrderItem(item, all)])), [shown])

  useEffect(() => {
    const asked = JSON.parse(request) as [string, ReturnType<typeof toOrderItem>][]
    if (asked.length === 0) return
    let outdated = false
    const timer = setTimeout(() => {
      quoteItems(asked.map(([, item]) => item))
        .then(list => {
          if (outdated) return
          setQuotes(Object.fromEntries(list.map((quote, i) => [asked[i][0], quote])))
          setError('')
        })
        .catch(e => { if (!outdated) setError(e instanceof Error ? e.message : 'Не вдалося дізнатися ціни. Оновіть сторінку.') })
    }, QUOTE_DELAY_MS)
    return () => { outdated = true; clearTimeout(timer) }
  }, [request])

  if (!auth.isLoggedIn) return <Navigate to="/auth" replace />

  const heading = (
    <>
      <Breadcrumbs
        path={[{ label: 'Кабінет', to: '/account' }, { label: order?.orderNumber ?? 'Замовлення', to: `/orders/${id}` }]}
        current="Замовити ще раз"
      />
      <h1 className="page-title page-title--large">Замовити ще раз</h1>
    </>
  )

  const ready = lines && (quotes || shown.length === 0)
  if (!ready || shown.length === 0) {
    return (
      <div className="page container" aria-busy={!ready && !error}>
        {heading}
        {error
          ? <p className="page-lead" role="alert">{error}</p>
          : ready && (
            <>
              <p className="page-lead">У списку нічого не лишилося.</p>
              <p className="cart-empty"><Link to="/catalog"><Button type="primary" className="main-btn">Перейти до каталогу</Button></Link></p>
            </>
          )}
      </div>
    )
  }

  const change = (lineId: string, next: (line: RepeatLine) => RepeatLine) =>
    setLines(all => all?.map(l => l.id === lineId ? next(l) : l))

  const rows = shown.map(line => ({ line, item: toCartItem(line, quotes?.[line.id]), problem: quotes?.[line.id]?.error }))
  const good = rows.filter(r => !r.problem)
  // They will lie in the cart together with what is already there
  const all = [...cart.items, ...good.map(r => r.item)]
  const total = Number(good.reduce((sum, r) => sum + cartItemTotal(r.item, all), 0).toFixed(2))
  const minAmount = settings.getNumber('min_order_amount', 0)
  const named = shown.some(l => lineNames(l) > 0)
  const naming = shown.find(l => l.id === namesFor)

  function addAll() {
    for (const { item } of good) {
      const { id: _, ...rest } = item
      cart.addItem(rest)
    }
    navigate('/cart', { replace: true }) // «Back» must not offer to add the same again
  }

  return (
    <div className="page container">
      {heading}
      <p className="page-lead">
        Товари із замовлення {order?.orderNumber} за нинішніми цінами. Перевірте кількість{named && ' та імена'}, потім додайте все до кошика.
      </p>
      {named && (
        <div className="cart-link__names">
          <Button onClick={() => setLines(all => all?.map(withoutNames))}>Прибрати всі імена</Button>
          <span>Якщо замовляєте для іншого класу</span>
        </div>
      )}

      <div className="cart-layout">
        <ul className="cart-items">
          {rows.map(({ line, item, problem }) => {
            const count = lineNames(line)
            const year = pastYear(item)
            return (
              <CartLine
                key={line.id}
                item={item}
                all={all}
                to={line.product && `/catalog/${line.product.id}`}
                minQty={minQty(line)}
                onQty={qty => change(line.id, l => ({ ...l, qty }))}
                onRemove={() => change(line.id, l => ({ ...l, removed: true }))}
              >
                {problem && <p className="form-error" role="alert">Не потрапить у кошик: {problem}.</p>}
                {!problem && year && (
                  <p className="repeat-order__year">
                    На виробі {year} рік. Якщо потрібен інший, {item.productId ? 'оберіть товар у каталозі' : 'створіть новий дизайн у конструкторі'}.
                  </p>
                )}
                {namesKind(line) && (
                  <div className="cart-link__names">
                    <Button onClick={() => setNamesFor(line.id)}>
                      {count > 0 ? `Змінити ${count} ${plural(count, ["ім'я", 'імені', 'імен'])}` : 'Додати імена'}
                    </Button>
                    {count > 0 && <Button type="text" onClick={() => change(line.id, withoutNames)}>Прибрати імена</Button>}
                  </div>
                )}
              </CartLine>
            )
          })}
        </ul>

        <aside className="cart-summary paper">
          <h2>Разом без доставки</h2>
          <p className="cart-summary__sum">{total} грн</p>
          {cart.items.length > 0 && <p>У кошику вже є {cart.totalQty} шт, ці товари додадуться до них.</p>}
          {minAmount > 0 && total < minAmount && <p className="cart-summary__min">Мінімальна сума замовлення {minAmount} грн</p>}
          {error && <p className="form-error" role="alert">{error}</p>}
          <Button type="primary" block className="main-btn" disabled={good.length === 0 || Boolean(error)} onClick={addAll}>Додати до кошика</Button>
          <Link to={`/orders/${id}`} className="main-link">Повернутися до замовлення</Link>
        </aside>
      </div>

      {naming && namesKind(naming) === 'classes' && (
        <NamesDrawer
          open
          onClose={() => setNamesFor(null)}
          data={naming.names}
          onChange={names => change(naming.id, l => ({ ...l, names }))}
        />
      )}
      {naming && namesKind(naming) === 'list' && (
        <Drawer title="Список імен" placement="right" open onClose={() => setNamesFor(null)} size={440}>
          <label className="names-drawer__label" htmlFor="repeat-names">Кожне ім&apos;я з нового рядка</label>
          <NamesTextarea id="repeat-names" value={naming.list} onChange={list => change(naming.id, l => ({ ...l, list }))} />
        </Drawer>
      )}
    </div>
  )
})

export default RepeatOrder
