import { useState, useEffect, useMemo, useRef } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import PeakSeasonBanner from '../../components/ui/PeakSeasonBanner'
import { Button } from 'antd'
import { observer } from 'mobx-react-lite'
import { Product } from '../../types/product'
import { getProduct, getProducts, productPath, productsPath } from '../../api/products'
import type { PagedResponse, ProductResponse } from '../../api/types'
import { initialData } from '../../ssr/initialData'
import BuyBar from '../../components/ui/BuyBar'
import CuttingMat from '../../components/ui/CuttingMat'
import MeasuringTape from '../../components/ui/MeasuringTape'
import NamesDrawer from '../../components/ui/NamesDrawer'
import { ProductBadges, ProductRibbon, ProductTiles, RibbonCard, RibbonRack } from '../../components/ui/ProductCards'
import QtyStepper from '../../components/ui/QtyStepper'
import { countNames, splitNames, type NamesData } from '../../utils/names'
import { useRootStore } from '../../stores/RootStore'
import { freeDeliveryFrom, isDeliveryFree, productionDays } from '../../utils/shopTerms'
import { toProduct } from '../../utils/productColor'
import ProductPicture from '../../components/ui/ProductPicture'
import { plural } from '../../utils/plural'
import { usePageMeta } from '../../hooks/usePageMeta'
import { nextTierHint, readyRibbonTiers, tierFor } from '../../constants/ribbonPrice'
import './ProductPage.css'

const CATEGORY_SPECS: Record<string, { label: string; value: string }[]> = {
  'Стрічки': [
    { label: 'Матеріал', value: 'Поліестер 100%' },
    { label: 'Ширина', value: '10 см' },
    { label: 'Довжина', value: '90–110 см' },
    { label: 'Метод нанесення', value: 'Сублімаційний друк' },
    { label: 'Персоналізація', value: "Ім'я, клас, школа" },
  ],
  'Медалі': [
    { label: 'Матеріал', value: 'Цинковий сплав' },
    { label: 'Діаметр', value: '70 мм' },
    { label: 'Покриття', value: 'Золото / Срібло / Бронза' },
    { label: 'Гравіювання', value: 'Лазерне' },
    { label: 'Кріплення', value: 'Стрічка 10 мм' },
  ],
  'Грамоти': [
    { label: 'Формат', value: 'A4 (210 × 297 мм)' },
    { label: 'Папір', value: 'Дизайнерський, 200 г/м²' },
    { label: 'Друк', value: 'Кольоровий цифровий' },
    { label: 'Персоналізація', value: "Ім'я, клас, дата" },
  ],
  'Аксесуари': [
    { label: 'Матеріал', value: 'Метал / тканина' },
    { label: 'Оздоблення', value: 'Гравіювання на замовлення' },
    { label: 'Розмір', value: 'Вказано в описі' },
  ],
}

const deliveryRows = (production: string, freeFrom: number) => [
  { label: 'Виготовлення', value: production },
  { label: 'Нова Пошта / Укрпошта', value: '1–3 дні після виготовлення' },
  ...(freeFrom > 0 ? [{ label: 'Безкоштовна доставка', value: `від ${freeFrom} грн` }] : []),
  { label: 'Оплата', value: 'На рахунок 100% або 50%, решта при отриманні' },
]

function Rows({ rows }: { rows: { label: string; value: string }[] }) {
  return (
    <dl className="product-rows">
      {rows.map(row => (
        <div key={row.label}>
          <dt>{row.label}</dt>
          <dd>{row.value}</dd>
        </div>
      ))}
    </dl>
  )
}

const EMPTY_NAMES_DATA: NamesData = {
  school: '',
  groups: [{ className: '', names: '' }],
}

function relatedTo(p: ProductResponse, all?: PagedResponse<ProductResponse>): Product[] {
  return (all?.items ?? [])
    .filter(r => r.categoryId === p.categoryId && r.id !== p.id)
    .slice(0, 4)
    .map(toProduct)
}

/** What the server has already loaded for the first page */
function knownProduct(id: string | undefined) {
  const p = initialData<ProductResponse>(productPath(Number(id)))
  return p && { product: toProduct(p), related: relatedTo(p, initialData(productsPath)) }
}

const ProductPage = observer(function ProductPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { cart, toast, settings } = useRootStore()

  const [product, setProduct] = useState(() => knownProduct(id)?.product ?? null)
  usePageMeta(product?.name, product?.description)
  const [related, setRelated] = useState(() => knownProduct(id)?.related ?? [])
  const [loading, setLoading] = useState(!product)

  const [chosenQty, setQty] = useState(product?.minOrder ?? 1)
  const [namesDrawerOpen, setNamesDrawerOpen] = useState(false)
  const [namesData, setNamesData] = useState<NamesData>(EMPTY_NAMES_DATA)
  const orderBtnRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const known = knownProduct(id)
    setLoading(!known)
    setProduct(known?.product ?? null)
    setRelated(known?.related ?? [])
    if (known) setQty(known.product.minOrder)
    setNamesDrawerOpen(false)
    setNamesData(EMPTY_NAMES_DATA)
    window.scrollTo(0, 0)

    getProduct(Number(id))
      .then(p => {
        const prod = toProduct(p)
        setProduct(prod)
        // The page is already in use when it came from the server
        if (!known) setQty(prod.minOrder)
        getProducts()
          .then(res => setRelated(relatedTo(p, res)))
          .catch(() => {})
      })
      .catch(() => navigate('/catalog', { replace: true }))
      .finally(() => setLoading(false))
  }, [id, navigate])

  const minOrder = product?.minOrder ?? 1
  const namedCount = useMemo(() => countNames(namesData.groups), [namesData])

  if (loading || !product) return null

  const isRibbon = product.categoryName === 'Стрічки'
  // Every name needs a ribbon
  const minQty = Math.max(minOrder, namedCount)
  const qty = Math.max(chosenQty, minQty)
  const unnamed = qty - namedCount
  const tiers = isRibbon ? readyRibbonTiers(settings, product.name, product.price) : undefined
  const price = tiers ? tierFor(tiers, qty) : { plain: product.price, named: product.price }
  const total = namedCount * price.named + unnamed * price.plain
  const hint = tiers ? nextTierHint(tiers, qty, 'named') : ''

  // `product` is known here, but not inside a function declared below
  const shown = product
  function handleAddToCart() {
    cart.addItem({
      productId: shown.id,
      productName: shown.name,
      productCategory: shown.categoryName,
      productColor: shown.color,
      basePrice: shown.price,
      tiers,
      qty,
      namesData: isRibbon && namedCount > 0 ? namesData : null,
    })
    toast.show(`${qty} ${plural(qty, ['товар', 'товари', 'товарів'])} додано до кошика`)
  }

  const production = `${productionDays(settings)} робочих днів`
  const specs = [...(CATEGORY_SPECS[product.categoryName] ?? []), { label: 'Термін виготовлення', value: production }]

  // A ribbon without a photo is drawn to scale across the whole page
  const onMat = isRibbon && !product.imageUrl

  const heading = (
    <>
      <nav className="product-path" aria-label="Шлях">
        <Link to="/">Головна</Link>
        <span aria-hidden="true">/</span>
        <Link to="/catalog">Каталог</Link>
        <span aria-hidden="true">/</span>
        <span>{product.name}</span>
      </nav>
      <h1 className="page-title">{product.name}</h1>
      <ProductBadges product={product} />
    </>
  )

  const buy = (
    <div className={onMat ? 'product-buy product-buy--row' : 'product-buy'}>
      <QtyStepper value={qty} min={minQty} onChange={setQty} />
      <div className="product-buy__text">
        <p className="product-buy__sum" aria-live="polite">{total} грн</p>
        <p>
          {namedCount > 0 && `З іменем: ${namedCount} по ${price.named} грн. `}
          {unnamed > 0 && `${isRibbon ? 'Без імені' : 'Кількість'}: ${unnamed} по ${price.plain} грн. `}
          {isDeliveryFree(total, settings) && 'Доставка безкоштовна.'}
        </p>
        {isRibbon && namedCount === 0 && <p>З іменем по {price.named} грн{hint && `. ${hint}`}</p>}
        {minOrder > 1 && <p>Мінімальне замовлення: {minOrder} шт</p>}
      </div>
      <div className="product-buy__buttons">
        {isRibbon && (
          <Button className="main-btn" onClick={() => setNamesDrawerOpen(true)}>
            {namedCount > 0 ? `Імена: ${namedCount}` : 'Додати імена'}
          </Button>
        )}
        <Button type="primary" className="main-btn" ref={orderBtnRef} onClick={handleAddToCart}>
          Додати до кошика
        </Button>
      </div>
    </div>
  )

  return (
    <div className="product-page">
      <PeakSeasonBanner />

      {onMat ? (
        <>
          <div className="product-head">
            <div className="container">{heading}</div>
          </div>
          <CuttingMat showHeight>
            <ProductRibbon
              product={product}
              names={namesData.groups.flatMap(g => splitNames(g.names))}
              className={namesData.groups[0].className || undefined}
              school={namesData.school || undefined}
            />
          </CuttingMat>
          {tiers && <MeasuringTape value={qty} onChange={setQty} tiers={tiers} kind={namedCount > 0 ? 'named' : 'plain'} />}
          <div className="container">{buy}</div>
        </>
      ) : (
        <div className="container product-top">
          <div className="product-top__picture"><ProductPicture product={product} /></div>
          <div className="product-top__text">
            {heading}
            {buy}
          </div>
        </div>
      )}

      <div className="container product-info">
        <section>
          <h2>Опис</h2>
          <p>{product.description}</p>
          {isRibbon && <p><Link to="/constructor/ribbon">Створити свій дизайн у конструкторі</Link></p>}
          {!product.imageUrl && <p className="product-info__note">На сторінці малюнок, справжній виріб може трохи відрізнятися.</p>}
        </section>
        <section>
          <h2>Характеристики</h2>
          <Rows rows={specs} />
        </section>
        <section>
          <h2>Доставка й оплата</h2>
          <Rows rows={deliveryRows(production, freeDeliveryFrom(settings))} />
        </section>
      </div>

      {related.length > 0 && (
        <section className="container product-related">
          <h2 className="page-title">Схожі товари</h2>
          {isRibbon
            ? <RibbonRack>{related.map(p => <RibbonCard key={p.id} product={p} heading="h3" />)}</RibbonRack>
            : <ProductTiles rows={[related]} heading="h3" />}
        </section>
      )}

      <BuyBar button={orderBtnRef} sum={total} note={`${qty} шт`} onBuy={handleAddToCart} />

      {isRibbon && (
        <NamesDrawer
          open={namesDrawerOpen}
          onClose={() => setNamesDrawerOpen(false)}
          data={namesData}
          onChange={setNamesData}
        />
      )}
    </div>
  )
})

export default ProductPage
