import { LANDINGS, loadProducts, siteUrl } from './_shop.js'

// Vercel Function behind /sitemap.xml. It asks the API for products on request,
// so products added in the admin panel appear without a new build

const PAGES = [
  '/',
  '/catalog',
  '/constructor',
  '/constructor/ribbon',
  '/constructor/badge',
  '/constructor/certificate',
  '/events',
  '/promotions',
  '/about',
  '/contacts',
  '/delivery',
  '/faq',
  '/privacy',
  '/terms',
  '/returns',
]

export async function GET() {
  let products
  try {
    products = await loadProducts()
  } catch (error) {
    // An error keeps the previous copy in search engines, a map without products would not
    console.error(error)
    return new Response('Sitemap is temporarily unavailable', {
      status: 503,
      headers: { 'Retry-After': '3600', 'Cache-Control': 'no-store' },
    })
  }

  const paths = [...PAGES, ...LANDINGS.map(([path]) => path), ...products.map(({ id }) => `/catalog/${id}`)]
  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...paths.map(path => `  <url><loc>${siteUrl}${path}</loc></url>`),
    '</urlset>',
    '',
  ].join('\n')

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400',
    },
  })
}

export const HEAD = GET
