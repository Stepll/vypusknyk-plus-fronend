import { loadJson, loadProducts, siteUrl } from './_shop.js'

// Vercel Function behind /google-products.xml: the list of products that Google Merchant Center fetches once a day.
// Prices and availability must be the same as on the product page, otherwise Google turns the product down.
// Format: https://support.google.com/merchants/answer/7052112

// Made by the shop itself. For the rest the maker is unknown, and Google does not allow the shop's name there
const OWN_CATEGORIES = ['Стрічки', 'Значки', 'Грамоти']

/** Ribbons are advertised only with foil: the other prints take long or are sold from stock. All of them stay in the free listings */
function isAdvertised({ categoryName, attributes }) {
  const print = attributes?.find(a => a.name === 'Спосіб нанесення')?.value
  return categoryName !== 'Стрічки' || !print || print === 'Фольга'
}

// eslint-disable-next-line no-control-regex
const clean = text => String(text).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').replace(/\s+/g, ' ').trim()
const escape = text => clean(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const tag = (name, value) => (value ? `      <g:${name}>${escape(value)}</g:${name}>` : '')

/** «Білий, золотий» is two values for Google. «На вибір: ...» is not a colour */
function characteristic(product, name, most, length) {
  const value = product.attributes?.find(a => a.name === name)?.value
  if (!value || /вибір/i.test(value)) return ''
  const values = value.split(/,\s*|\s+\/\s+/)
  const joined = values.join('/')
  return values.length <= most && joined.length <= length ? joined : ''
}

/** The file name changes together with the photo, so Google sees that the photo is new */
function photoUrl({ id, imageUrl }) {
  const file = imageUrl.split('/').pop().replace(/\.\w+$/, '')
  return `${siteUrl}/photo/${id}/${encodeURIComponent(file)}.jpg`
}

function item(product, handling) {
  const { id, name, description, price, minOrder, availability, categoryName, subcategoryName } = product
  const min = Math.max(1, minOrder ?? 1)
  return [
    '    <item>',
    tag('id', id),
    tag('title', name.slice(0, 150)),
    tag('description', (description || name).slice(0, 5000)),
    tag('link', `${siteUrl}/catalog/${id}`),
    tag('image_link', photoUrl(product)),
    // What is made to order can be bought at once, the same as in the markup of the page (src/ssr/structuredData.ts)
    tag('availability', availability === 'out_of_stock' ? 'out_of_stock' : 'in_stock'),
    ...(availability === 'made_to_order' ? [tag('min_handling_time', handling.from), tag('max_handling_time', handling.to)] : []),
    // Google wants the price of the smallest order, not of one piece
    tag('price', `${(price * min).toFixed(2)} UAH`),
    tag('condition', 'new'),
    OWN_CATEGORIES.includes(categoryName) ? tag('brand', 'Випускник+') : '',
    tag('identifier_exists', 'no'), // these products have no barcodes
    tag('product_type', [categoryName, subcategoryName].filter(Boolean).join(' > ')),
    tag('color', characteristic(product, 'Колір', 3, 100)),
    tag('material', characteristic(product, 'Матеріал', 3, 200)),
    isAdvertised(product) ? '' : tag('excluded_destination', 'Shopping_ads'),
    '    </item>',
  ].filter(Boolean).join('\n')
}

export async function GET() {
  let products, settings
  try {
    [products, settings] = await Promise.all([loadProducts(), loadJson('/settings')])
    if (!products.length) throw new Error('No products')
  } catch (error) {
    // After an error Google keeps the previous list, an empty one would remove every product
    console.error(error)
    return new Response('The list is temporarily unavailable', {
      status: 503,
      headers: { 'Retry-After': '3600', 'Cache-Control': 'no-store' },
    })
  }

  // The same rule as productionDays in src/utils/shopTerms.ts
  const peak = settings.peak_season_mode === 'true'
  const to = Number(settings[peak ? 'production_days_peak' : 'production_days']) || 5
  const handling = { from: peak ? to : Math.min(Number(settings.production_days_from) || 1, to), to }
  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">',
    '  <channel>',
    '    <title>Випускник+</title>',
    `    <link>${siteUrl}/</link>`,
    '    <description>Товари магазину Випускник+</description>',
    ...products.filter(p => p.imageUrl && p.price > 0).map(p => item(p, handling)),
    '  </channel>',
    '</rss>',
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
