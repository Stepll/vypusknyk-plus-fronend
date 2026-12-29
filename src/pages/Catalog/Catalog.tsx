import { useState, useMemo, useEffect } from 'react'
import { Link } from 'react-router-dom'
import PeakSeasonBanner from '../../components/ui/PeakSeasonBanner'
import { Button, Drawer, Select } from 'antd'
import { FilterOutlined } from '@ant-design/icons'
import { Product, RibbonColor, SortOption } from '../../types/product'
import { getProducts, productsPath } from '../../api/products'
import { getProductCategories, categoriesPath } from '../../api/categories'
import type { PagedResponse, ProductCategoryResponse, ProductResponse } from '../../api/types'
import { getPageContent, pageContentPath } from '../../api/page-content'
import { initialData, rememberData } from '../../ssr/initialData'
import { toProducts } from '../../utils/productColor'
import { ProductTiles, RibbonCard, RibbonRack } from '../../components/ui/ProductCards'
import RibbonEditorPreview from '../../components/ui/RibbonEditorPreview'
import { fabricSample } from '../../constants/fabric'
import { catalogBlocks } from '../../utils/catalogBlocks'
import { plural } from '../../utils/plural'
import './Catalog.css'

interface CatalogPromo { label: string; title: string; desc: string; buttonText: string; hint: string }
const DEFAULT_PROMO: CatalogPromo = { label: 'Новинка', title: 'Конструктор стрічок', desc: "Створіть стрічку мрії онлайн — оберіть колір, вкажіть ім'я, клас, школу та емблему. Побачте результат у реальному часі ще до замовлення.", buttonText: 'Відкрити конструктор', hint: 'Безкоштовно, без реєстрації' }

const COLOR_LABELS: Record<RibbonColor, string> = {
  coral: 'Корал',
  'blue-yellow': 'Синьо-жовта',
  white: 'Біла',
  gold: 'Золота',
  red: 'Червона',
  green: 'Зелена',
  purple: 'Фіолетова',
  black: 'Чорна',
}

const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: 'popular',    label: 'Популярні спочатку' },
  { value: 'price-asc',  label: 'Ціна: від низької' },
  { value: 'price-desc', label: 'Ціна: від високої' },
  { value: 'name-asc',   label: 'За назвою А-Я' },
]

const ALL_COLORS: RibbonColor[] = ['coral', 'blue-yellow', 'white', 'gold', 'red', 'green', 'purple', 'black']

const isRibbon = (p: Product) => p.categoryName === 'Стрічки'

const PROMO_NAMES = ['Марія Іваненко', 'Олена Петренко', 'Максим Коваленко', 'Вікторія Шевченко', 'Андрій Мельник']

export default function Catalog() {
  const [products, setProducts] = useState(() => toProducts(initialData<PagedResponse<ProductResponse>>(productsPath)))
  const [categories, setCategories] = useState(() => initialData<ProductCategoryResponse[]>(categoriesPath) ?? [])
  const [loading, setLoading] = useState(() => !initialData(productsPath))

  const [activeCategoryIds, setActiveCategoryIds] = useState<number[]>([])
  const [activeSubcategoryIds, setActiveSubcategoryIds] = useState<number[]>([])
  const [activeColors, setActiveColors] = useState<RibbonColor[]>([])
  const [onlyNew, setOnlyNew] = useState(false)
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [sort, setSort] = useState<SortOption>('popular')
  const [promo, setPromo] = useState(() => initialData<{ constructorPromo: CatalogPromo }>(pageContentPath('catalog'))?.constructorPromo ?? DEFAULT_PROMO)

  useEffect(() => {
    getProductCategories().then(res => { rememberData(categoriesPath, res); setCategories(res) }).catch(() => {})
    getPageContent<{ constructorPromo: CatalogPromo }>('catalog').then(d => setPromo(d.constructorPromo)).catch(() => {})
  }, [])

  useEffect(() => {
    getProducts()
      .then(res => { rememberData(productsPath, res); setProducts(toProducts(res)) })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const toggleCategory = ({ id, subcategories }: ProductCategoryResponse) => {
    setActiveCategoryIds(prev =>
      prev.includes(id) ? prev.filter(c => c !== id) : [...prev, id]
    )
    setActiveSubcategoryIds(prev => prev.filter(sub => !subcategories.some(s => s.id === sub)))
  }

  const toggleSubcategory = (id: number) => {
    setActiveSubcategoryIds(prev =>
      prev.includes(id) ? prev.filter(s => s !== id) : [...prev, id]
    )
  }

  const showAllCategories = () => {
    setActiveCategoryIds([])
    setActiveSubcategoryIds([])
  }

  const toggleColor = (color: RibbonColor) => {
    setActiveColors(prev =>
      prev.includes(color) ? prev.filter(c => c !== color) : [...prev, color]
    )
  }

  const clearFilters = () => {
    showAllCategories()
    setActiveColors([])
    setOnlyNew(false)
  }

  const filterCount = activeCategoryIds.length + activeSubcategoryIds.length + activeColors.length + (onlyNew ? 1 : 0)
  const hasFilters = filterCount > 0

  const filtered = useMemo(() => {
    let result = [...products]

    if (activeCategoryIds.length > 0) {
      // A category without chosen subcategories is shown as a whole
      const narrowed = categories.filter(c => c.subcategories.some(s => activeSubcategoryIds.includes(s.id))).map(c => c.id)
      result = result.filter(p => activeCategoryIds.includes(p.categoryId)
        && (!narrowed.includes(p.categoryId) || (p.subcategoryId != null && activeSubcategoryIds.includes(p.subcategoryId))))
    }
    if (activeColors.length > 0) {
      result = result.filter(p => p.color && activeColors.includes(p.color))
    }
    if (onlyNew) {
      result = result.filter(p => p.isNew)
    }

    switch (sort) {
      case 'popular':    result.sort((a, b) => (b.popular ? 1 : 0) - (a.popular ? 1 : 0)); break
      case 'price-asc':  result.sort((a, b) => a.price - b.price); break
      case 'price-desc': result.sort((a, b) => b.price - a.price); break
      case 'name-asc':   result.sort((a, b) => a.name.localeCompare(b.name, 'uk')); break
    }

    return result
  }, [products, categories, activeCategoryIds, activeSubcategoryIds, activeColors, onlyNew, sort])

  // Categories, subcategories and colours without products would only lead to an empty page
  const shownCategories = categories.filter(cat => products.some(p => p.categoryId === cat.id))
  // A subcategory that holds the whole category has nothing to narrow
  const shownSubcategories = shownCategories.filter(cat => activeCategoryIds.includes(cat.id)).flatMap(cat => {
    const inCategory = products.filter(p => p.categoryId === cat.id)
    return cat.subcategories.filter(sub => {
      const count = inCategory.filter(p => p.subcategoryId === sub.id).length
      return count > 0 && count < inCategory.length
    })
  })
  const colors = ALL_COLORS.filter(color => products.some(p => isRibbon(p) && p.color === color))
  const hasNew = products.some(p => p.isNew)
  const foundLabel = `${filtered.length} ${plural(filtered.length, ['товар', 'товари', 'товарів'])}`

  const categoryFilter = (
    <>
      <div className="catalog-chips" role="group" aria-label="Категорія">
        <button
          type="button"
          className="catalog-chip"
          aria-pressed={activeCategoryIds.length === 0}
          onClick={showAllCategories}
        >
          Усі товари
        </button>
        {shownCategories.map(cat => (
          <button
            key={cat.id}
            type="button"
            className="catalog-chip"
            aria-pressed={activeCategoryIds.includes(cat.id)}
            onClick={() => toggleCategory(cat)}
          >
            {cat.name}
          </button>
        ))}
      </div>
      {shownSubcategories.length > 0 && (
        <div className="catalog-chips catalog-chips--sub" role="group" aria-label="Підкатегорія">
          {shownSubcategories.map(sub => (
            <button
              key={sub.id}
              type="button"
              className="catalog-chip catalog-chip--sub"
              aria-pressed={activeSubcategoryIds.includes(sub.id)}
              onClick={() => toggleSubcategory(sub.id)}
            >
              {sub.name}
            </button>
          ))}
        </div>
      )}
    </>
  )

  const colorFilter = (
    <div className="catalog-colors" role="group" aria-label="Колір стрічки">
      <span className="catalog-colors__label" aria-hidden="true">Колір стрічки</span>
      {colors.map(color => (
        <button
          key={color}
          type="button"
          className="catalog-color"
          title={COLOR_LABELS[color]}
          aria-label={COLOR_LABELS[color]}
          aria-pressed={activeColors.includes(color)}
          onClick={() => toggleColor(color)}
        >
          <span style={{ background: fabricSample(color) }} />
        </button>
      ))}
      {hasNew && (
        <button type="button" className="catalog-chip" aria-pressed={onlyNew} onClick={() => setOnlyNew(v => !v)}>
          Тільки новинки
        </button>
      )}
    </div>
  )

  return (
    <div className="catalog-page">
      <PeakSeasonBanner />

      <div className="container">
        <h1 className="page-title page-title--large catalog-title">Каталог</h1>

        <div className="catalog-toolbar">
          <div className="catalog-toolbar__filters">{categoryFilter}</div>
          <button type="button" className="catalog-toolbar__open" onClick={() => setFiltersOpen(true)}>
            <FilterOutlined aria-hidden="true" />
            {filterCount > 0 ? `Фільтри, ${filterCount}` : 'Фільтри'}
          </button>
          <Select
            value={sort}
            onChange={setSort}
            options={SORT_OPTIONS}
            className="catalog-toolbar__sort"
            aria-label="Порядок товарів"
            popupMatchSelectWidth={false}
          />
          <div className="catalog-toolbar__filters">{colorFilter}</div>
          <p className="catalog-toolbar__count" aria-live="polite">
            {hasFilters && <button type="button" className="catalog-clear" onClick={clearFilters}>Скинути фільтри</button>}
            {loading ? 'Завантаження...' : foundLabel}
          </p>
        </div>

        {!loading && filtered.length === 0 ? (
          <div className="catalog-empty">
            <p>Таких товарів немає. Приберіть частину фільтрів.</p>
            <Button type="primary" className="main-btn" onClick={clearFilters}>Показати всі товари</Button>
          </div>
        ) : (
          <div className="catalog-blocks">
            {catalogBlocks(filtered, isRibbon).map((block, i) => block.kind === 'wide'
              ? <RibbonRack key={i}>{block.items.map(p => <RibbonCard key={p.id} product={p} />)}</RibbonRack>
              : <ProductTiles key={i} rows={block.rows} />)}
          </div>
        )}
      </div>

      {/* Filters on a phone */}
      <Drawer
        title="Фільтри"
        placement="bottom"
        size="auto"
        rootClassName="catalog-drawer"
        open={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        extra={hasFilters && <button type="button" className="catalog-clear" onClick={clearFilters}>Скинути</button>}
        footer={
          <Button type="primary" block className="main-btn" onClick={() => setFiltersOpen(false)}>
            Показати {foundLabel}
          </Button>
        }
      >
        {categoryFilter}
        {colorFilter}
      </Drawer>

      <section className="catalog-promo">
        <div className="container catalog-promo__inner">
          <div>
            <h2 className="page-title">{promo.title}</h2>
            <p className="catalog-promo__desc">{promo.desc}</p>
            <p className="catalog-promo__action">
              <Link to="/constructor/ribbon"><Button type="primary" className="main-btn">{promo.buttonText}</Button></Link>
              {promo.hint}
            </p>
          </div>
          <div className="catalog-promo__mat mat">
            <RibbonEditorPreview color="blue" names={PROMO_NAMES} className="11-А" school="Ліцей №42" tight />
          </div>
        </div>
      </section>
    </div>
  )
}
