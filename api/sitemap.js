import process from 'node:process'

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
]

const PAGE_SIZE = 50 // the most the API returns at once

async function loadProductIds() {
  const ids = new Set()
  for (let page = 1, pages = 1; page <= pages; page++) {
    const res = await fetch(
      `${process.env.VITE_API_URL}/api/v1/products?page=${page}&pageSize=${PAGE_SIZE}`,
      { signal: AbortSignal.timeout(8000) },
    )
    if (!res.ok) throw new Error(`Products request failed: ${res.status}`)
    const { items, total } = await res.json()
    items.forEach(item => ids.add(item.id))
    pages = Math.ceil(total / PAGE_SIZE)
  }
  return [...ids].sort((a, b) => a - b)
}

export async function GET() {
  const site = `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL || 'vypusk.com.ua'}`

  let ids
  try {
    ids = await loadProductIds()
  } catch (error) {
    // An error keeps the previous copy in search engines, a map without products would not
    console.error(error)
    return new Response('Sitemap is temporarily unavailable', {
      status: 503,
      headers: { 'Retry-After': '3600', 'Cache-Control': 'no-store' },
    })
  }

  const paths = [...PAGES, ...ids.map(id => `/catalog/${id}`)]
  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...paths.map(path => `  <url><loc>${site}${path}</loc></url>`),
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
