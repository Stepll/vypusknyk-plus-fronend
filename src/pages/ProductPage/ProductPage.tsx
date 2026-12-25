import { useState, useEffect, useMemo } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import PeakSeasonBanner from '../../components/ui/PeakSeasonBanner'
import { motion } from 'framer-motion'
import { Button, Tabs } from 'antd'
import { observer } from 'mobx-react-lite'
import { Product, RibbonColor } from '../../types/product'
import { getProduct, getProducts, productPath, productsPath } from '../../api/products'
import type { PagedResponse, ProductResponse } from '../../api/types'
import { initialData } from '../../ssr/initialData'
import NamesDrawer, { NamesData, countNames } from '../../components/ui/NamesDrawer'
import { useRootStore } from '../../stores/RootStore'
import { usePageMeta } from '../../hooks/usePageMeta'
import './ProductPage.css'

const NAMED_PRICE_EXTRA = 20

const COLOR_HEX: Record<string, string> = {
  coral: '#ff6b5b',
  'blue-yellow': '#1a56a0',
  white: '#d0d0d0',
  gold: '#c9a84c',
  red: '#e53935',
  green: '#43a047',
  purple: '#7c3aed',
  black: '#333333',
}

const CATEGORY_SPECS: Record<string, { label: string; value: string }[]> = {
  'Стрічки': [
    { label: 'Матеріал', value: 'Поліестер 100%' },
    { label: 'Ширина', value: '10 см' },
    { label: 'Довжина', value: '90–110 см' },
    { label: 'Метод нанесення', value: 'Сублімаційний друк' },
    { label: 'Персоналізація', value: "Ім'я, клас, школа" },
    { label: 'Термін виготовлення', value: '5 робочих днів' },
  ],
  'Медалі': [
    { label: 'Матеріал', value: 'Цинковий сплав' },
    { label: 'Діаметр', value: '70 мм' },
    { label: 'Покриття', value: 'Золото / Срібло / Бронза' },
    { label: 'Гравіювання', value: 'Лазерне' },
    { label: 'Кріплення', value: 'Стрічка 10 мм' },
    { label: 'Термін виготовлення', value: '5 робочих днів' },
  ],
  'Грамоти': [
    { label: 'Формат', value: 'A4 (210 × 297 мм)' },
    { label: 'Папір', value: 'Дизайнерський, 200 г/м²' },
    { label: 'Друк', value: 'Кольоровий цифровий' },
    { label: 'Персоналізація', value: "Ім'я, клас, дата" },
    { label: 'Термін виготовлення', value: '5 робочих днів' },
  ],
  'Аксесуари': [
    { label: 'Матеріал', value: 'Метал / тканина' },
    { label: 'Оздоблення', value: 'Гравіювання на замовлення' },
    { label: 'Розмір', value: 'Вказано в описі' },
    { label: 'Термін виготовлення', value: '5 робочих днів' },
  ],
}

const DEFAULT_SPECS = [
  { label: 'Термін виготовлення', value: '5 робочих днів' },
]

const DELIVERY_ROWS = [
  { title: 'Стандартне виготовлення', value: '5 робочих днів' },
  { title: 'Термінове виготовлення', value: '2 робочі дні +30% (замовлення до 14:00)' },
  { title: 'Нова Пошта / Укрпошта', value: '1–3 дні після виготовлення' },
  { title: 'Безкоштовна доставка', value: 'від 500 грн' },
  { title: 'Оплата', value: 'Передоплата або 50% при замовленні' },
]

const EMPTY_NAMES_DATA: NamesData = {
  school: '',
  groups: [{ className: '', names: '' }],
}

function toProduct(p: { id: number; name: string; categoryId: number; categoryName: string; subcategoryId: number | null; subcategoryName: string | null; color?: string; price: number; minOrder: number; popular: boolean; isNew: boolean; description: string; tags: string[]; imageUrl?: string }): Product {
  return {
    ...p,
    color: p.color as RibbonColor | undefined,
  }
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
  const { cart, toast } = useRootStore()

  const [product, setProduct] = useState(() => knownProduct(id)?.product ?? null)
  usePageMeta(product?.name, product?.description)
  const [related, setRelated] = useState(() => knownProduct(id)?.related ?? [])
  const [loading, setLoading] = useState(!product)

  const [qty, setQty] = useState(product?.minOrder ?? 1)
  const [activePhoto, setActivePhoto] = useState(0)
  const [namesDrawerOpen, setNamesDrawerOpen] = useState(false)
  const [namesData, setNamesData] = useState<NamesData>(EMPTY_NAMES_DATA)

  useEffect(() => {
    const known = knownProduct(id)
    setLoading(!known)
    setProduct(known?.product ?? null)
    setRelated(known?.related ?? [])
    if (known) setQty(known.product.minOrder)
    setActivePhoto(0)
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
  const hasExcessNames = namedCount > qty
  const namedRibbons = Math.min(namedCount, qty)
  const regularRibbons = Math.max(0, qty - namedCount)
  const total = namedRibbons * (product.price + NAMED_PRICE_EXTRA) + regularRibbons * product.price

  const photoColor = product.color ? COLOR_HEX[product.color] : undefined
  const bgGradient = photoColor
    ? `linear-gradient(145deg, ${photoColor}dd, ${photoColor}77)`
    : 'linear-gradient(135deg, #ec4899, #9333ea, #4f46e5)'

  const totalLabel = namedCount > 0 && !hasExcessNames
    ? [
        namedRibbons > 0 && `${namedRibbons} іменних × ${product.price + NAMED_PRICE_EXTRA}`,
        regularRibbons > 0 && `${regularRibbons} × ${product.price}`,
      ].filter(Boolean).join(' + ') + ' грн'
    : `${qty} шт × ${product.price} грн`

  const mainPhoto = product.imageUrl
    ? { backgroundImage: `url(${product.imageUrl})`, backgroundSize: 'cover', backgroundPosition: 'center' }
    : { background: bgGradient }

  const specs = CATEGORY_SPECS[product.categoryName] ?? DEFAULT_SPECS

  return (
    <div className="product-page">

      <div className="product-top-band">
        <div className="product-page__container">
          <nav className="product-breadcrumbs">
            <Link to="/" className="product-breadcrumbs__link">Головна</Link>
            <span className="product-breadcrumbs__sep">/</span>
            <Link to="/catalog" className="product-breadcrumbs__link">Каталог</Link>
            <span className="product-breadcrumbs__sep">/</span>
            <Link to="/catalog" className="product-breadcrumbs__link">
              {product.categoryName}
            </Link>
            <span className="product-breadcrumbs__sep">/</span>
            <span className="product-breadcrumbs__current">{product.name}</span>
          </nav>
        </div>
      </div>
      <PeakSeasonBanner />

      <div className="product-page__container">

        {/* Hero */}
        <div className="product-hero">

          {/* Gallery */}
          <div className="product-gallery">
            <motion.div
              key={activePhoto}
              className="product-gallery__main"
              style={activePhoto === 0 ? mainPhoto : { background: bgGradient, opacity: 0.7 }}
              initial={{ opacity: 0.5 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.15 }}
            />
            <div className="product-gallery__thumbs">
              {[0, 1, 2, 3].map(i => (
                <button
                  key={i}
                  className={`product-gallery__thumb ${activePhoto === i ? 'product-gallery__thumb--active' : ''}`}
                  style={{ background: bgGradient, opacity: activePhoto === i ? 1 : 0.45 }}
                  onClick={() => setActivePhoto(i)}
                  aria-label={`Фото ${i + 1}`}
                />
              ))}
            </div>
          </div>

          {/* Details */}
          <div className="product-details">

            <div className="product-details__badges">
              {product.popular && <span className="pp-badge pp-badge--popular">Популярне</span>}
              {product.isNew && <span className="pp-badge pp-badge--new">Нове</span>}
            </div>

            <h1 className="product-details__name">{product.name}</h1>

            <div className="product-details__tags">
              {product.tags.map(tag => (
                <span key={tag} className="product-details__tag">#{tag}</span>
              ))}
            </div>

            <div className="product-details__price-row">
              <span className="product-details__price">{product.price} грн</span>
              <span className="product-details__unit">/ шт</span>
            </div>
            <p className="product-details__min-order">
              Мінімальне замовлення: {product.minOrder} шт
            </p>

            <div className="product-details__divider" />

            {/* Qty + names button */}
            <div className="product-details__qty-row">
              <div className="product-details__qty">
                <button
                  className="product-details__qty-btn"
                  onClick={() => setQty(q => Math.max(minOrder, q - 1))}
                  aria-label="Зменшити кількість"
                >
                  −
                </button>
                <span className="product-details__qty-val">{qty}</span>
                <button
                  className="product-details__qty-btn"
                  onClick={() => setQty(q => q + 1)}
                  aria-label="Збільшити кількість"
                >
                  +
                </button>
              </div>

              {isRibbon && (
                <button
                  className={`product-details__names-btn ${namedCount > 0 ? 'product-details__names-btn--filled' : ''}`}
                  onClick={() => setNamesDrawerOpen(true)}
                >
                  <span className="product-details__names-icon">+</span>
                  {namedCount > 0 ? `${namedCount} іменних` : 'Додати імена'}
                </button>
              )}
            </div>

            {/* Names meta info */}
            {isRibbon && (
              <div className="product-names-meta">
                <p className="product-names-meta__note">
                  Іменна стрічка +{NAMED_PRICE_EXTRA} грн/шт
                </p>
                {namedCount > 0 && !hasExcessNames && (
                  <p className="product-names-meta__count">
                    +{namedCount * NAMED_PRICE_EXTRA} грн за іменні
                  </p>
                )}
                {hasExcessNames && (
                  <p className="product-names-meta__warning">
                    Іменних ({namedCount}) більше ніж замовлено ({qty})
                  </p>
                )}
              </div>
            )}

            {/* Total */}
            <div className="product-details__total">
              <span className="product-details__total-label">{totalLabel}</span>
              <span className="product-details__total-value">{total} грн</span>
            </div>

            {/* Actions */}
            <div className="product-details__actions">
              <Button
                type="primary"
                className="product-details__add-btn"
                onClick={() => {
                  cart.addItem({
                    productId: product.id,
                    productName: product.name,
                    productCategory: product.categoryName,
                    productColor: product.color,
                    basePrice: product.price,
                    qty,
                    namesData: isRibbon && countNames(namesData.groups) > 0 ? namesData : null,
                  })
                  toast.show(`${qty} ${qty === 1 ? 'товар додано' : qty < 5 ? 'товари додано' : 'товарів додано'} до кошика`)
                }}
              >
                Додати до кошика
              </Button>
              {isRibbon && (
                <Link to="/constructor">
                  <Button className="product-details__constructor-btn">
                    Конструктор стрічок
                  </Button>
                </Link>
              )}
            </div>

            <p className="product-details__delivery-note">
              Стандартний термін виготовлення: 5 робочих днів
            </p>
          </div>
        </div>

        {/* Tabs */}
        <div className="product-tabs">
          <Tabs
            defaultActiveKey="desc"
            items={[
              {
                key: 'desc',
                label: 'Опис',
                children: (
                  <p className="product-tab-text">{product.description}</p>
                ),
              },
              {
                key: 'specs',
                label: 'Характеристики',
                children: (
                  <table className="product-specs-table">
                    <tbody>
                      {specs.map(s => (
                        <tr key={s.label} className="product-specs-row">
                          <td className="product-specs-row__label">{s.label}</td>
                          <td className="product-specs-row__value">{s.value}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ),
              },
              {
                key: 'delivery',
                label: 'Доставка',
                children: (
                  <div className="product-delivery-list">
                    {DELIVERY_ROWS.map(row => (
                      <div key={row.title} className="product-delivery-item">
                        <span className="product-delivery-item__title">{row.title}</span>
                        <span className="product-delivery-item__value">{row.value}</span>
                      </div>
                    ))}
                  </div>
                ),
              },
            ]}
          />
        </div>

        {/* Related */}
        {related.length > 0 && (
          <section className="product-related">
            <h2 className="product-related__title">Схожі товари</h2>
            <div className="product-related__grid">
              {related.map(p => {
                const relBg = p.color
                  ? `linear-gradient(145deg, ${COLOR_HEX[p.color]}dd, ${COLOR_HEX[p.color]}77)`
                  : 'linear-gradient(135deg, #ec4899, #4f46e5)'
                return (
                  <Link key={p.id} to={`/catalog/${p.id}`} className="product-related-card">
                    <div
                      className="product-related-card__photo"
                      style={
                        p.imageUrl
                          ? { backgroundImage: `url(${p.imageUrl})`, backgroundSize: 'cover', backgroundPosition: 'center' }
                          : { background: relBg }
                      }
                    />
                    <div className="product-related-card__body">
                      <p className="product-related-card__name">{p.name}</p>
                      <span className="product-related-card__price">{p.price} грн</span>
                    </div>
                  </Link>
                )
              })}
            </div>
          </section>
        )}

      </div>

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
