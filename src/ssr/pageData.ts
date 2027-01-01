import { categoriesPath } from '../api/categories'
import { infoPagePath } from '../api/info-pages'
import { pageContentPath } from '../api/page-content'
import { bestProductsPath, facetsPath, productPath, relatedPath } from '../api/products'
import { promotionsPath } from '../api/promotions'
import { findLanding, landingProductsPath } from '../constants/landings'
import { parseCartLink } from '../utils/cartLink'
import { catalogPath, parseCatalog } from '../utils/catalogQuery'
import { settingsPath } from '../stores/SettingsStore'

interface PageData {
  /** Without this answer there is no page: 404 of the API is 404 of the page */
  main?: string
  other: string[]
}

const PAGES: Record<string, PageData> = {
  '/': { other: [pageContentPath('home'), bestProductsPath] },
  '/constructor': { other: [pageContentPath('constructors')] },
  '/events': { other: [pageContentPath('events')] },
  '/promotions': { main: promotionsPath, other: [] },
  '/about': { other: [pageContentPath('about')] },
  '/contacts': { other: [pageContentPath('contacts')] },
  '/delivery': { main: infoPagePath('delivery'), other: [] },
  '/faq': { main: infoPagePath('faq'), other: [] },
  '/privacy': { main: infoPagePath('privacy'), other: [] },
  '/terms': { main: infoPagePath('terms'), other: [] },
  '/returns': { main: infoPagePath('returns'), other: [] },
}

/** API paths the page is built from. undefined = the page is not rendered on the server. */
export function pageData(path: string, search = ''): PageData | undefined {
  if (path === '/order') {
    return { other: [settingsPath, ...parseCartLink(search).wanted.map(w => productPath(w.id))] }
  }
  const landing = findLanding(path)
  if (landing) return { main: landingProductsPath(landing), other: [settingsPath] }
  const productId = Number(path.match(/^\/catalog\/(\d+)$/)?.[1])
  const page = productId
    ? { main: productPath(productId), other: [relatedPath(productId)] }
    : path === '/catalog'
      ? { main: catalogPath(parseCatalog(search)), other: [categoriesPath, facetsPath(parseCatalog(search).search), pageContentPath('catalog')] }
      : PAGES[path]
  return page && { ...page, other: [settingsPath, ...page.other] }
}
