import { useState, useEffect, useMemo, useRef } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import PeakSeasonBanner from '../../components/ui/PeakSeasonBanner'
import { Button } from 'antd'
import { observer } from 'mobx-react-lite'
import type { Product } from '../../types/product'
import { getProduct, getRelated, productPath, relatedPath } from '../../api/products'
import { initialData } from '../../ssr/initialData'
import Breadcrumbs from '../../components/ui/Breadcrumbs'
import BuyBar from '../../components/ui/BuyBar'
import CuttingMat from '../../components/ui/CuttingMat'
import Gallery from '../../components/ui/Gallery'
import MeasuringTape from '../../components/ui/MeasuringTape'
import NamesDrawer from '../../components/ui/NamesDrawer'
import { isDrawnRibbon, isWideCard, ProductBadges, ProductRibbon, ProductTiles, RibbonCard, RibbonRack } from '../../components/ui/ProductCards'
import QtyStepper from '../../components/ui/QtyStepper'
import { countNames, splitNames, type NamesData } from '../../utils/names'
import { useRootStore } from '../../stores/RootStore'
import { freeDeliveryFrom, isDeliveryFree, productionDays } from '../../utils/shopTerms'
import ProductPicture from '../../components/ui/ProductPicture'
import { plural } from '../../utils/plural'
import { usePageMeta } from '../../hooks/usePageMeta'
import { nextTierHint, readyRibbonTiers, tierFor } from '../../constants/ribbonPrice'
import './ProductPage.css'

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

/** Where a buyer can make their own product of this category */
const CONSTRUCTORS: Record<string, string | undefined> = {
  'Стрічки': '/constructor/ribbon',
  'Значки': '/constructor/badge',
}

const EMPTY_NAMES_DATA: NamesData = {
  school: '',
  groups: [{ className: '', names: '' }],
}

/** What the server has already loaded for the first page */
const knownProduct = (id: string | undefined) => initialData<Product>(productPath(Number(id)))
const knownRelated = (id: string | undefined) => initialData<Product[]>(relatedPath(Number(id))) ?? []

const ProductPage = observer(function ProductPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { cart, toast, settings } = useRootStore()

  const [product, setProduct] = useState(() => knownProduct(id) ?? null)
  usePageMeta(product?.name, product?.description)
  const [related, setRelated] = useState(() => knownRelated(id))
  const [loading, setLoading] = useState(!product)

  const [chosenQty, setQty] = useState(product?.minOrder ?? 1)
  const [namesDrawerOpen, setNamesDrawerOpen] = useState(false)
  const [namesData, setNamesData] = useState<NamesData>(EMPTY_NAMES_DATA)
  const orderBtnRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const known = knownProduct(id)
    setLoading(!known)
    setProduct(known ?? null)
    setRelated(knownRelated(id))
    if (known) setQty(known.minOrder)
    setNamesDrawerOpen(false)
    setNamesData(EMPTY_NAMES_DATA)

    let left = false
    getProduct(Number(id))
      .then(p => {
        if (left) return
        setProduct(p)
        // The page is already in use when it came from the server
        if (!known) setQty(p.minOrder)
      })
      .catch(() => { if (!left) navigate('/catalog', { replace: true }) })
      .finally(() => { if (!left) setLoading(false) })
    getRelated(Number(id)).then(list => { if (!left) setRelated(list) }).catch(() => {})
    return () => { left = true }
  }, [id, navigate])

  const minOrder = product?.minOrder ?? 1
  const namedCount = useMemo(() => countNames(namesData.groups), [namesData])

  if (loading || !product) return null

  const constructor = CONSTRUCTORS[product.categoryName]
  // Ribbons without an inscription are sold as they are
  const { takesNames } = product
  // Every name needs a ribbon
  const minQty = Math.max(minOrder, namedCount)
  const qty = Math.max(chosenQty, minQty)
  const unnamed = qty - namedCount
  const tiers = takesNames ? readyRibbonTiers(settings, product.name, product.price) : undefined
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
      imageUrl: shown.imageUrl,
      basePrice: shown.price,
      tiers,
      qty,
      namesData: takesNames && namedCount > 0 ? namesData : null,
    })
    toast.show(`${qty} ${plural(qty, ['товар', 'товари', 'товарів'])} додано до кошика`)
  }

  const production = `${productionDays(settings)} робочих днів`
  const specs = [
    ...product.attributes.map(a => ({ label: a.name, value: a.value })),
    { label: 'Термін виготовлення', value: production },
    { label: 'Код товару', value: String(product.id) },
  ]

  const images = product.images ?? []
  // A ribbon without a photo is drawn to scale across the whole page
  const onMat = isDrawnRibbon(product)

  const heading = (
    <>
      <Breadcrumbs path={[{ label: 'Головна', to: '/' }, { label: 'Каталог', to: '/catalog' }]} current={product.name} />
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
          {unnamed > 0 && `${takesNames ? 'Без імені' : 'Кількість'}: ${unnamed} по ${price.plain} грн. `}
          {isDeliveryFree(total, settings) && 'Доставка безкоштовна.'}
        </p>
        {takesNames && namedCount === 0 && <p>З іменем по {price.named} грн{hint && `. ${hint}`}</p>}
        {minOrder > 1 && <p>Мінімальне замовлення: {minOrder} шт</p>}
      </div>
      <div className="product-buy__buttons">
        {takesNames && (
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
          {images.length > 0
            ? <Gallery key={product.id} name={product.name} images={images} />
            : <div className="product-top__picture"><ProductPicture product={product} /></div>}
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
          {constructor && <p><Link to={constructor}>Створити свій дизайн у конструкторі</Link></p>}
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
          {related.every(isWideCard)
            ? <RibbonRack ruler={related.every(isDrawnRibbon)}>{related.map(p => <RibbonCard key={p.id} product={p} heading="h3" />)}</RibbonRack>
            : <ProductTiles rows={[related]} heading="h3" />}
        </section>
      )}

      <BuyBar button={orderBtnRef} sum={total} note={`${qty} шт`} onBuy={handleAddToCart} />

      {takesNames && (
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
