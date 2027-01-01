import { PAGE_META, type PageMeta } from '../constants/pageMeta'
import type { SortOption } from '../types/product'

/**
 * Filters, order and page of the catalogue. They live in its address, so «Back» and a sent link open the same list,
 * and the server knows what to render. Without subcategories a category is shown whole
 */
export interface CatalogQuery {
  /** Words the customer looks for */
  search: string
  categories: number[]
  subcategories: number[]
  colors: string[]
  onlyNew: boolean
  sort: SortOption
  page: number
}

const PAGE_SIZE = 24
export const MAX_SEARCH = 100
const SORTS: SortOption[] = ['popular', 'price-asc', 'price-desc', 'name-asc']

export const WHOLE_CATALOG: CatalogQuery = {
  search: '', categories: [], subcategories: [], colors: [], onlyNew: false, sort: 'popular', page: 1,
}

export const pageCount = (total: number) => Math.max(1, Math.ceil(total / PAGE_SIZE))

export function parseCatalog(search: string): CatalogQuery {
  const params = new URLSearchParams(search)
  const list = (key: string) => (params.get(key) ?? '').split(',').filter(Boolean)
  const ids = (key: string) => list(key).map(Number).filter(Number.isSafeInteger)
  return {
    search: (params.get('search') ?? '').trim().slice(0, MAX_SEARCH),
    categories: ids('category'),
    subcategories: ids('subcategory'),
    colors: list('color'),
    onlyNew: params.get('new') === '1',
    sort: SORTS.find(s => s === params.get('sort')) ?? 'popular',
    page: Math.max(1, Math.trunc(Number(params.get('page'))) || 1),
  }
}

function toSearch(values: Record<string, string | false>): string {
  const params = new URLSearchParams(Object.entries(values).filter((v): v is [string, string] => !!v[1]))
  return params.toString().replace(/%2C/g, ',')
}

/** Address of the list on the site */
export function catalogLink(q: CatalogQuery): string {
  const search = toSearch({
    search: q.search,
    category: q.categories.join(),
    subcategory: q.subcategories.join(),
    color: q.colors.join(),
    new: q.onlyNew && '1',
    sort: q.sort !== 'popular' && q.sort,
    page: q.page > 1 && String(q.page),
  })
  return search ? `/catalog?${search}` : '/catalog'
}

/** Address of the list in the API */
export const catalogPath = (q: CatalogQuery): string => '/api/v1/products?' + toSearch({
  search: q.search,
  category: q.categories.join(),
  subcategory: q.subcategories.join(),
  color: q.colors.join(),
  isNew: q.onlyNew && 'true',
  sort: q.sort,
  onePerGroup: 'true',
  page: String(q.page),
  pageSize: String(PAGE_SIZE),
})

/** Search engines get every page of the whole catalogue. A filtered list only repeats them */
export function catalogHead(search: string): { path: string; meta: PageMeta } {
  const query = parseCatalog(search)
  const meta = PAGE_META['/catalog']
  if (query.page === 1 || catalogLink({ ...query, page: 1 }) !== '/catalog') return { path: '/catalog', meta }
  return { path: catalogLink(query), meta: { ...meta, title: `${meta.title}, сторінка ${query.page}` } }
}
