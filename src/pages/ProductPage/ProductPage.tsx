import { useState, useEffect, useMemo, useRef } from 'react'
import { useLocation, useParams, useNavigate, Link } from 'react-router-dom'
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
import VariantPicker from '../../components/ui/VariantPicker'
import ProductPicture from '../../components/ui/ProductPicture'
import { landingOf, landingPath } from '../../constants/landings'
import { plural } from '../../utils/plural'
import { countStep } from '../../utils/channel'
import { usePageMeta } from '../../hooks/usePageMeta'
import { fabricOf, nextTierHint, readyRibbonTiers, tierFor, tiersAfter, togetherNote } from '../../constants/ribbonPrice'
import { ribbonsOf } from '../../stores/CartStore'
import './ProductPage.css'

const deliveryRows = (production: string | undefined, ready: boolean, freeFrom: number) => [
  ...(production ? [{ label: 'Виготовлення', value: production }] : []),
  { label: 'Нова Пошта / Укрпошта', value: ready ? '1–3 дні' : '1–3 дні після виготовлення' },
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
  // The same thing in another colour: the page stays in place, with the names and the quantity
  const isSwitch = !!useLocation().state?.variant
  const { cart, toast, settings } = useRootStore()

  const [product, setProduct] = useState(() => knownProduct(id) ?? null)
  useEffect(() => { if (product) countStep('product') }, [product])
  usePageMeta(product?.name, product?.description)
  const [related, setRelated] = useState(() => knownRelated(id))

  const [chosenQty, setQty] = useState(product?.minOrder ?? 1)
  const [namesDrawerOpen, setNamesDrawerOpen] = useState(false)
  const [namesData, setNamesData] = useState<NamesData>(EMPTY_NAMES_DATA)
  const orderBtnRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const known = knownProduct(id)
    setProduct(shown => known ?? (isSwitch ? shown : null))
    setNamesDrawerOpen(false)
    if (!isSwitch) {
      setRelated(knownRelated(id))
      if (known) setQty(known.minOrder)
      setNamesData(EMPTY_NAMES_DATA)
    }

    let left = false
    getProduct(Number(id))
      .then(p => {
        if (left) return
        setProduct(p)
        // The page is already in use when it came from the server
        if (!known && !isSwitch) setQty(p.minOrder)
        if (!p.takesNames) setNamesData(EMPTY_NAMES_DATA)
      })
      .catch(() => { if (!left) navigate('/catalog', { replace: true }) })
    getRelated(Number(id)).then(list => { if (!left) setRelated(list) }).catch(() => {})
    return () => { left = true }
  }, [id, navigate, isSwitch])

  const minOrder = product?.minOrder ?? 1
  const namedCount = useMemo(() => countNames(namesData.groups), [namesData])

  if (!product) return null

  const constructor = CONSTRUCTORS[product.categoryName]
  // Ribbons without an inscription are sold as they are
  const { takesNames } = product
  // Every name needs a ribbon
  const minQty = Math.max(minOrder, namedCount)
  const qty = Math.max(chosenQty, minQty)
  const unnamed = qty - namedCount
  const tiers = takesNames ? readyRibbonTiers(settings, product.name, product.price) : undefined
  const inCart = tiers ? ribbonsOf(fabricOf(product.name), cart.items) : 0
  const price = tiers ? tierFor(tiers, qty + inCart) : { plain: product.price, named: product.price }
  const total = namedCount * price.named + unnamed * price.plain
  const hint = tiers ? nextTierHint(tiers, qty + inCart, 'named') : ''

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

  const out = product.availability === 'out_of_stock'
  const days = `${productionDays(settings)} робочих днів`
  const production = product.availability !== 'in_stock' ? days
    : takesNames ? `Готовий товар. З іменами: ${days}` : 'Не потрібне, товар готовий'
  const specs = [
    ...product.attributes.map(a => ({ label: a.name, value: a.value })),
    ...(out ? [] : [{ label: 'Термін виготовлення', value: production }]),
    product.sku ? { label: 'Артикул', value: product.sku } : { label: 'Код товару', value: String(product.id) },
  ]

  const images = product.images ?? []
  // A ribbon without a photo is drawn to scale across the whole page
  const onMat = isDrawnRibbon(product)

  const landing = landingOf(product)
  const breadcrumbs = (
    <Breadcrumbs
      path={[
        { label: 'Головна', to: '/' },
        { label: 'Каталог', to: '/catalog' },
        ...(landing ? [{ label: landing.name, to: landingPath(landing) }] : []),
      ]}
      current={product.name}
    />
  )
  const heading = (
    <>
      <h1 className="page-title">{product.name}</h1>
      <ProductBadges product={product} />
    </>
  )
  const description = (
    <section className="product-section product-description">
      <h2>Опис</h2>
      <p>{product.description}</p>
      {constructor && <p><Link to={constructor}>Створити свій дизайн у конструкторі</Link></p>}
      {!product.imageUrl && <p className="product-section__note">На сторінці малюнок, справжній виріб може трохи відрізнятися.</p>}
    </section>
  )
  const picker = product.variants && <VariantPicker id={product.id} variants={product.variants} />

  const buy = out ? (
    <div className="product-buy">
      <p className="product-buy__out">Немає в наявності</p>
      <p>
        Зараз цей товар замовити не можна. <Link to="/catalog">Подивіться інші в каталозі</Link>
        {constructor && <> або <Link to={constructor}>створіть свій у конструкторі</Link></>}.
      </p>
    </div>
  ) : (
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
        {tiers && tiers.length > 1 && inCart > 0 && <p>{togetherNote(inCart)}</p>}
        {product.availability === 'in_stock' && <p>В наявності</p>}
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
            <div className="container">{breadcrumbs}{heading}</div>
          </div>
          <CuttingMat showHeight>
            <ProductRibbon
              product={product}
              names={namesData.groups.flatMap(g => splitNames(g.names))}
              className={namesData.groups[0].className || undefined}
              school={namesData.school || undefined}
            />
          </CuttingMat>
          {tiers && !out && <MeasuringTape value={qty} onChange={setQty} tiers={tiersAfter(tiers, inCart)} kind={namedCount > 0 ? 'named' : 'plain'} />}
          <div className="container">{picker}{buy}</div>
        </>
      ) : (
        <div className="container product-top">
          {breadcrumbs}
          {images.length > 0
            ? <Gallery key={product.id} name={product.name} images={images} />
            : <div className="product-top__picture"><ProductPicture product={product} /></div>}
          <div className="product-top__text">
            {heading}
            {picker}
            {buy}
          </div>
          {description}
        </div>
      )}

      <div className={`container product-info${onMat ? '' : ' product-info--wide'}`}>
        {onMat && description}
        <section className="product-section product-specs">
          <h2>Характеристики</h2>
          <Rows rows={specs} />
        </section>
        <section className="product-section">
          <h2>Доставка й оплата</h2>
          <Rows rows={deliveryRows(out ? undefined : production, product.availability === 'in_stock' && !takesNames, freeDeliveryFrom(settings))} />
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

      {!out && <BuyBar button={orderBtnRef} sum={total} note={`${qty} шт`} onBuy={handleAddToCart} />}

      {takesNames && !out && (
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
