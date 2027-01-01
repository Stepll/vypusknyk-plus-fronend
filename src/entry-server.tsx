import './ssr/browserStubs'
import { renderToString } from 'react-dom/server'
import { StaticRouter } from 'react-router-dom'
import { createCache, extractStyle, StyleProvider } from '@ant-design/cssinjs'
import App from './App'
import { productPath } from './api/products'
import type { PagedResponse, ProductResponse } from './api/types'
import { infoPagePath, type InfoPageData } from './api/info-pages'
import { pageContentPath } from './api/page-content'
import { findLanding, landingOf, landingPath, landingProductsPath } from './constants/landings'
import { PAGE_META, fullMeta, type PageMeta } from './constants/pageMeta'
import { INITIAL_DATA_ID, setInitialData } from './ssr/initialData'
import { pageData } from './ssr/pageData'
import { breadcrumbSchema, faqItems, faqSchema, productListSchema, productSchema, schemaScript, shopSchema } from './ssr/structuredData'
import { settingsPath } from './stores/SettingsStore'
import rootStore from './stores/RootStore'
import type { AboutContent } from './pages/About/About'
import { catalogHead, parseCatalog } from './utils/catalogQuery'
import { fillLanding } from './utils/landingText'

const API_URL = import.meta.env.VITE_API_URL ?? ''

export interface RenderedPage {
  status: number
  html: string
}

/** undefined = the API has no such record */
async function load(path: string): Promise<unknown> {
  const res = await fetch(`${API_URL}${path}`, { signal: AbortSignal.timeout(8000) })
  if (res.status === 404) return undefined
  if (!res.ok) throw new Error(`${path}: ${res.status}`)
  return res.json()
}

const escapeHtml = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

const getSiteUrl = (template: string) =>
  template.match(/property="og:image" content="(https?:\/\/[^/"]+)/)?.[1]

/** `path` is the address for search engines */
function withHead(template: string, path: string, meta: PageMeta, imageUrl?: string, hidden = false): string {
  const { title, description } = fullMeta(meta)
  const setMeta = (html: string, name: string, value: string) =>
    html.replace(new RegExp(`(<meta ${name} content=")[^"]*`), (_, start) => start + escapeHtml(value))

  let html = template.replace(/<title>[^<]*/, () => `<title>${escapeHtml(title)}`)
  html = setMeta(html, 'name="description"', description)
  html = setMeta(html, 'property="og:title"', title)
  html = setMeta(html, 'property="og:description"', description)

  const siteUrl = getSiteUrl(template)
  if (siteUrl) {
    const url = escapeHtml(siteUrl + path)
    html = html.replace('</head>', () =>
      `  <link rel="canonical" href="${url}" />\n    <meta property="og:url" content="${url}" />\n  </head>`)
  }
  if (hidden) html = html.replace('</head>', '  <meta name="robots" content="noindex" />\n  </head>')
  if (imageUrl?.startsWith('https://')) {
    html = setMeta(html, 'property="og:image"', imageUrl)
    html = setMeta(html, 'property="og:image:alt"', meta.title)
    html = html.replace(/\s*<meta property="og:image:(width|height)"[^>]*>/g, '')
  }
  return html
}

function schemaTag(siteUrl: string, path: string, title: string, answers: Record<string, unknown>): string {
  const { settings } = rootStore
  if (path === '/') return schemaScript(shopSchema(siteUrl, settings))
  const landing = findLanding(path)
  if (landing) {
    const { items } = answers[landingProductsPath(landing)] as PagedResponse<ProductResponse>
    return schemaScript([
      productListSchema(siteUrl, path, landing.heading, items),
      breadcrumbSchema(siteUrl, [['Каталог', '/catalog'], [landing.name, path]]),
      faqSchema(faqItems(fillLanding(landing.text, items, settings)), settings),
    ])
  }
  if (path.startsWith('/catalog/')) {
    const product = answers[productPath(Number(path.split('/')[2]))] as ProductResponse
    const group = landingOf(product)
    return schemaScript([
      productSchema(siteUrl, product),
      breadcrumbSchema(siteUrl, [['Каталог', '/catalog'], ...(group ? [[group.name, landingPath(group)] as [string, string]] : []), [title, path]]),
    ])
  }
  const items = [breadcrumbSchema(siteUrl, [[title, path]])]
  const about = answers[pageContentPath('about')] as AboutContent | undefined
  if (about?.faq?.items.length) items.push(faqSchema(about.faq.items, settings))
  const info = path === '/faq' && answers[infoPagePath('faq')] as InfoPageData | undefined
  const questions = info ? faqItems(info.content) : []
  if (questions.length) items.push(faqSchema(questions, settings))
  return schemaScript(items)
}

/**
 * Builds the page with its text, title and data. Throws when the API is unavailable:
 * the caller then sends the empty template and the browser does all the work.
 */
export async function render(path: string, template: string, search = ''): Promise<RenderedPage> {
  const page = pageData(path, search)
  if (!page) {
    // Constructors draw on canvas, so only the title and description are useful
    const meta = PAGE_META[path]
    return meta ? { status: 200, html: withHead(template, path, meta) } : { status: 404, html: template }
  }

  const paths = page.main ? [page.main, ...page.other] : page.other
  const loaded = await Promise.all(paths.map(load))
  // null stays in the page data, so the browser also knows that there is no such record
  const answers = Object.fromEntries(paths.map((p, i) => [p, path === '/order' ? loaded[i] ?? null : loaded[i]]))
  const main = page.main && answers[page.main]
  if (page.main && !main) return { status: 404, html: template }
  const isCatalog = path === '/catalog'
  // The list has become shorter than the page in the link. The browser will open its last page
  if (isCatalog && (main as PagedResponse<unknown>).page > 1 && !(main as PagedResponse<unknown>).items.length) {
    return { status: 404, html: template }
  }

  const settings = answers[settingsPath] as Record<string, string>
  if (settings.maintenance_mode === 'true') throw new Error('Maintenance mode')

  let canonical = path
  let meta = PAGE_META[path]
  let imageUrl: string | undefined
  if (isCatalog) ({ path: canonical, meta } = catalogHead(search))
  else if (findLanding(path)) imageUrl = (main as PagedResponse<ProductResponse>).items[0]?.imageUrl
  else if (path.startsWith('/catalog/')) {
    const product = main as ProductResponse
    meta = { title: product.name, description: product.description }
    imageUrl = product.imageUrl ?? undefined
  } else if (page.main?.startsWith('/api/v1/info/')) {
    meta = { ...meta, title: (main as InfoPageData).title }
  }

  // From here everything is synchronous, so parallel requests do not mix their data
  setInitialData(answers)
  rootStore.settings.apply(settings)
  const cache = createCache()
  const body = renderToString(
    <StyleProvider cache={cache}>
      <StaticRouter location={path + search}>
        <App />
      </StaticRouter>
    </StyleProvider>,
  )
  const styles = extractStyle(cache)
  const data = JSON.stringify(answers).replace(/</g, '\\u003c')

  const siteUrl = getSiteUrl(template)
  const schema = siteUrl && path !== '/order' ? schemaTag(siteUrl, path, meta.title, answers) : ''

  // These lists are endless, search engines need none of them
  const hidden = path === '/order' || (isCatalog && !!parseCatalog(search).search)
  const html = withHead(template, canonical, meta, imageUrl, hidden)
    .replace('</head>', () => `  ${schema}\n  ${styles}</head>`)
    .replace('<div id="root"></div>', () =>
      `<div id="root">${body}</div>\n    <script id="${INITIAL_DATA_ID}" type="application/json">${data}</script>`)
  return { status: 200, html }
}
