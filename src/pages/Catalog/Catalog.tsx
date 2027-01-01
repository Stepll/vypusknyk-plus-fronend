import { useState, useMemo, useEffect, useLayoutEffect, useRef } from 'react'
import { Link, useLocation, useNavigate, useNavigationType } from 'react-router-dom'
import PeakSeasonBanner from '../../components/ui/PeakSeasonBanner'
import { Button, Drawer, Select } from 'antd'
import { FilterOutlined } from '@ant-design/icons'
import type { RibbonColor, SortOption } from '../../types/product'
import { facetsPath, getFacets, getProducts } from '../../api/products'
import { getProductCategories, categoriesPath } from '../../api/categories'
import type { PagedResponse, ProductCategoryResponse, ProductFacet, ProductResponse } from '../../api/types'
import { getPageContent, pageContentPath } from '../../api/page-content'
import { initialData, rememberData } from '../../ssr/initialData'
import Pages from '../../components/ui/Pages'
import CatalogSearch from './CatalogSearch'
import LandingLinks from '../../components/ui/LandingLinks'
import ProductBlocks from '../../components/ui/ProductBlocks'
import RibbonEditorPreview from '../../components/ui/RibbonEditorPreview'
import { fabricSample } from '../../constants/fabric'
import { catalogLink, catalogPath, pageCount, parseCatalog, WHOLE_CATALOG, type CatalogQuery } from '../../utils/catalogQuery'
import { plural } from '../../utils/plural'
import './Catalog.css'

interface CatalogPromo { label: string; title: string; desc: string; buttonText: string; hint: string }
const DEFAULT_PROMO: CatalogPromo = { label: 'Новинка', title: 'Конструктор стрічок', desc: "Створіть стрічку мрії онлайн — оберіть колір, вкажіть ім'я, клас, школу та емблему. Побачте результат у реальному часі ще до замовлення.", buttonText: 'Відкрити конструктор', hint: 'Безкоштовно, без реєстрації' }

/** The filter shows them in this order */
const COLOR_LABELS: Record<RibbonColor, string> = {
  'blue-yellow': 'Синьо-жовтий',
  blue: 'Синій',
  'light-blue': 'Блакитний',
  white: 'Білий',
  ivory: 'Айворі',
  gold: 'Золотий',
  silver: 'Срібний',
  beige: 'Бежевий',
  coral: 'Корал',
  red: 'Червоний',
  burgundy: 'Бордовий',
  pink: 'Рожевий',
  purple: 'Фіолетовий',
  green: 'Зелений',
  black: 'Чорний',
}

const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: 'popular',    label: 'Рекомендовані' },
  { value: 'price-asc',  label: 'Ціна: від низької' },
  { value: 'price-desc', label: 'Ціна: від високої' },
  { value: 'name-asc',   label: 'За назвою А-Я' },
]

const ALL_COLORS = Object.keys(COLOR_LABELS) as RibbonColor[]

const toggled = <T,>(list: T[], value: T): T[] => list.includes(value) ? list.filter(v => v !== value) : [...list, value]

const PROMO_NAMES = ['Марія Іваненко', 'Олена Петренко', 'Максим Коваленко', 'Вікторія Шевченко', 'Андрій Мельник']

/** One page of the list. The previous one stays on the screen until the next has loaded */
function useProducts(path: string) {
  const [loaded, setLoaded] = useState<{ path: string; list: PagedResponse<ProductResponse> }>()
  const [failedPath, setFailedPath] = useState<string>()

  useEffect(() => {
    let left = false
    getProducts(path)
      .then(list => {
        rememberData(path, list)
        if (!left) setLoaded({ path, list })
      })
      .catch(() => { if (!left) setFailedPath(path) })
    return () => { left = true }
  }, [path])

  const list = loaded?.path === path ? loaded.list : initialData<PagedResponse<ProductResponse>>(path)
  return { list, previous: loaded?.list, failed: !list && failedPath === path }
}

/** What the filters can offer. The previous answer stays until the next has loaded */
function useFacets(path: string): ProductFacet[] {
  const [facets, setFacets] = useState(() => initialData<ProductFacet[]>(path) ?? [])

  useEffect(() => {
    let left = false
    getFacets(path)
      .then(res => {
        rememberData(path, res)
        if (!left) setFacets(res)
      })
      .catch(() => {})
    return () => { left = true }
  }, [path])

  return facets
}

export default function Catalog() {
  const { search } = useLocation()
  const navigate = useNavigate()
  const navigationType = useNavigationType()

  const query = useMemo(() => parseCatalog(search), [search])
  const { list, previous, failed } = useProducts(catalogPath(query))
  const shown = failed ? undefined : list ?? previous
  const [categories, setCategories] = useState(() => initialData<ProductCategoryResponse[]>(categoriesPath) ?? [])
  const facets = useFacets(facetsPath(query.search))
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [promo, setPromo] = useState(() => initialData<{ constructorPromo: CatalogPromo }>(pageContentPath('catalog'))?.constructorPromo ?? DEFAULT_PROMO)

  useEffect(() => {
    getProductCategories().then(res => { rememberData(categoriesPath, res); setCategories(res) }).catch(() => {})
    getPageContent<{ constructorPromo: CatalogPromo }>('catalog').then(d => setPromo(d.constructorPromo)).catch(() => {})
  }, [])

  // The next page opens from the beginning of the list. After "back" the browser returns to the old place
  const listRef = useRef<HTMLDivElement>(null)
  const openPage = useRef(query.page)
  useLayoutEffect(() => {
    if (openPage.current === query.page) return
    openPage.current = query.page
    if (navigationType === 'PUSH') listRef.current?.scrollIntoView({ behavior: 'instant' })
  }, [query.page, navigationType])

  // An old link may lead past the end of the list
  const isPastEnd = !!list && list.items.length === 0 && query.page > 1
  useEffect(() => {
    if (isPastEnd) navigate(catalogLink({ ...query, page: Math.min(query.page - 1, pageCount(list.total)) }), { replace: true })
  }, [isPastEnd, list, query, navigate])

  // "Back" from the catalogue leaves it at once and does not undo the filters one by one
  const change = (next: Partial<CatalogQuery>) =>
    navigate(catalogLink({ ...query, page: 1, ...next }), { replace: true })
  const clearFilters = () => change({ ...WHOLE_CATALOG, search: query.search, sort: query.sort })
  // Another search looks through the whole catalogue, otherwise an old filter would hide what is found
  const find = (search: string) => change({ ...WHOLE_CATALOG, search, sort: query.sort })

  const toggleCategory = ({ id, subcategories }: ProductCategoryResponse) => change({
    categories: toggled(query.categories, id),
    subcategories: query.subcategories.filter(sub => !subcategories.some(s => s.id === sub)),
  })

  const filterCount = query.categories.length + query.subcategories.length + query.colors.length + (query.onlyNew ? 1 : 0)
  const hasFilters = filterCount > 0

  // Categories, subcategories and colours without products would only lead to an empty page
  const count = (fits: (f: ProductFacet) => boolean) => facets.reduce((sum, f) => sum + (fits(f) ? f.count : 0), 0)
  const shownCategories = categories.filter(cat => count(f => f.categoryId === cat.id) > 0)
  const activeCategories = shownCategories.filter(cat => query.categories.includes(cat.id))
  // A subcategory that holds the whole category has nothing to narrow
  const shownSubcategories = activeCategories.flatMap(cat => cat.subcategories.filter(sub => {
    const inside = count(f => f.subcategoryId === sub.id)
    return inside > 0 && inside < count(f => f.categoryId === cat.id)
  }))
  // The same rule as on the server: a category is whole until some of its subcategories are chosen
  const whole = activeCategories.filter(cat => !cat.subcategories.some(s => query.subcategories.includes(s.id))).map(cat => cat.id)
  const inChosen = (f: ProductFacet) => query.categories.length === 0
    || whole.includes(f.categoryId)
    || (f.subcategoryId !== undefined && query.subcategories.includes(f.subcategoryId))
  const colors = ALL_COLORS.filter(color => query.colors.includes(color) || count(f => f.color === color && inChosen(f)) > 0)
  const hasNew = query.onlyNew || count(f => f.isNew && inChosen(f)) > 0
  const foundLabel = shown ? `${shown.total} ${plural(shown.total, ['товар', 'товари', 'товарів'])}` : ''

  const categoryFilter = (
    <>
      <div className="catalog-chips" role="group" aria-label="Категорія">
        <button
          type="button"
          className="catalog-chip"
          aria-pressed={query.categories.length === 0}
          onClick={() => change({ categories: [], subcategories: [] })}
        >
          Усі товари
        </button>
        {shownCategories.map(cat => (
          <button
            key={cat.id}
            type="button"
            className="catalog-chip"
            aria-pressed={query.categories.includes(cat.id)}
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
              aria-pressed={query.subcategories.includes(sub.id)}
              onClick={() => change({ subcategories: toggled(query.subcategories, sub.id) })}
            >
              {sub.name}
            </button>
          ))}
        </div>
      )}
    </>
  )

  const colorFilter = (colors.length > 0 || hasNew) && (
    <div className="catalog-colors" role="group" aria-label="Колір">
      {colors.length > 0 && <span className="catalog-colors__label" aria-hidden="true">Колір</span>}
      {colors.map(color => (
        <button
          key={color}
          type="button"
          className="catalog-color"
          title={COLOR_LABELS[color]}
          aria-label={COLOR_LABELS[color]}
          aria-pressed={query.colors.includes(color)}
          onClick={() => change({ colors: toggled(query.colors, color) })}
        >
          <span style={{ background: fabricSample(color) }} />
        </button>
      ))}
      {hasNew && (
        <button type="button" className="catalog-chip" aria-pressed={query.onlyNew} onClick={() => change({ onlyNew: !query.onlyNew })}>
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

        <CatalogSearch value={query.search} onSearch={find} />

        <div className="catalog-toolbar">
          <div className="catalog-toolbar__filters">{categoryFilter}</div>
          <button type="button" className="catalog-toolbar__open" onClick={() => setFiltersOpen(true)}>
            <FilterOutlined aria-hidden="true" />
            {filterCount > 0 ? `Фільтри, ${filterCount}` : 'Фільтри'}
          </button>
          <Select
            value={query.sort}
            onChange={(sort: SortOption) => change({ sort })}
            options={SORT_OPTIONS}
            className="catalog-toolbar__sort"
            aria-label="Порядок товарів"
            popupMatchSelectWidth={false}
          />
          <div className="catalog-toolbar__filters">{colorFilter}</div>
          <p className="catalog-toolbar__count" aria-live="polite">
            {hasFilters && <button type="button" className="catalog-clear" onClick={clearFilters}>Скинути фільтри</button>}
            {shown || failed ? foundLabel : 'Завантаження...'}
          </p>
        </div>

        <div ref={listRef} className="catalog-list" aria-busy={!list && !failed}>
          {failed && <p className="catalog-empty">Не вдалося завантажити товари. Оновіть сторінку.</p>}
          {shown?.total === 0 && (
            <div className="catalog-empty">
              {hasFilters || !query.search ? (
                <>
                  <p>Таких товарів немає. Приберіть частину фільтрів.</p>
                  <Button type="primary" className="main-btn" onClick={clearFilters}>Скинути фільтри</Button>
                </>
              ) : (
                <>
                  <p>За запитом «{query.search}» нічого не знайшли. Спробуйте одне слово, наприклад «першокласник».</p>
                  <p>Потрібен особливий напис? Складіть його в <Link to="/constructor/ribbon">конструкторі</Link> або <Link to="/contacts">напишіть нам</Link>.</p>
                  <Button type="primary" className="main-btn" onClick={() => find('')}>Показати всі товари</Button>
                </>
              )}
            </div>
          )}
          {shown && shown.total > 0 && (
            <>
              <ProductBlocks products={shown.items} />
              <Pages page={query.page} count={pageCount(shown.total)} linkTo={page => catalogLink({ ...query, page })} />
            </>
          )}
        </div>
        <LandingLinks />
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
