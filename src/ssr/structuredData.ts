import type { ProductResponse } from '../api/types'
import type SettingsStore from '../stores/SettingsStore'
import { SITE_NAME } from '../constants/pageMeta'
import { fillTerms } from '../utils/shopTerms'

// Schema.org data for search engines and AI bots. It must repeat what the page shows

type Schema = Record<string, unknown>

export function shopSchema(siteUrl: string, settings: SettingsStore): Schema[] {
  const shop = { '@id': `${siteUrl}/#shop` }
  return [
    {
      '@type': 'OnlineStore',
      ...shop,
      name: SITE_NAME,
      url: `${siteUrl}/`,
      logo: `${siteUrl}/logo.png`,
      image: `${siteUrl}/og-image.png`,
      telephone: settings.get('contact_phone') || undefined,
      email: settings.get('contact_email') || undefined,
      sameAs: settings.get('social_instagram') ? [settings.get('social_instagram')] : undefined,
      areaServed: { '@type': 'Country', name: 'Україна' },
    },
    {
      '@type': 'WebSite',
      name: SITE_NAME,
      url: `${siteUrl}/`,
      inLanguage: 'uk',
      publisher: shop,
    },
  ]
}

/** Characteristics that search engines know by their own names */
const KNOWN_ATTRIBUTES: Record<string, string> = {
  'Матеріал': 'material',
  'Колір': 'color',
  'Формат': 'size',
  'Розмір': 'size',
  'Ширина': 'width',
}

export function productSchema(siteUrl: string, product: ProductResponse): Schema {
  const url = `${siteUrl}/catalog/${product.id}`
  const out = product.availability === 'out_of_stock'
  return {
    '@type': 'Product',
    '@id': `${url}#product`,
    name: product.name,
    description: product.description,
    url,
    sku: product.sku ?? String(product.id),
    category: product.categoryName,
    image: product.images?.length ? product.images : undefined,
    brand: { '@type': 'Brand', name: SITE_NAME },
    ...Object.fromEntries(product.attributes.flatMap(a => (KNOWN_ATTRIBUTES[a.name] ? [[KNOWN_ATTRIBUTES[a.name], a.value]] : []))),
    additionalProperty: product.attributes.length > 0
      ? product.attributes.map(a => ({ '@type': 'PropertyValue', name: a.name, value: a.value }))
      : undefined,
    offers: {
      '@type': 'Offer',
      url,
      price: product.price.toFixed(2),
      priceCurrency: 'UAH',
      checkoutPageURLTemplate: out ? undefined : `${siteUrl}/order?items=${product.id}:{quantity}`,
      // What is made to order can be bought at once, so it counts as in stock
      availability: `https://schema.org/${out ? 'OutOfStock' : 'InStock'}`,
      itemCondition: 'https://schema.org/NewCondition',
      eligibleQuantity: { '@type': 'QuantitativeValue', minValue: product.minOrder, unitCode: 'H87' },
      seller: { '@type': 'Organization', name: SITE_NAME, url: `${siteUrl}/` },
    },
  }
}

/** A page with a group of products */
export function productListSchema(siteUrl: string, path: string, name: string, products: ProductResponse[]): Schema {
  return {
    '@type': 'CollectionPage',
    '@id': `${siteUrl}${path}#page`,
    name,
    url: siteUrl + path,
    inLanguage: 'uk',
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: products.length,
      itemListElement: products.map((p, i) => ({ '@type': 'ListItem', position: i + 1, name: p.name, url: `${siteUrl}/catalog/${p.id}` })),
    },
  }
}

/** Steps after the home page: [name, path] */
export function breadcrumbSchema(siteUrl: string, steps: [string, string][]): Schema {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: ([['Головна', '/'], ...steps] as [string, string][]).map(([name, path], i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name,
      item: siteUrl + path,
    })),
  }
}

export function faqSchema(items: { q: string; a: string }[], settings: SettingsStore): Schema {
  return {
    '@type': 'FAQPage',
    mainEntity: items.map(({ q, a }) => ({
      '@type': 'Question',
      name: q,
      acceptedAnswer: { '@type': 'Answer', text: fillTerms(a, settings) },
    })),
  }
}

/** Questions of an information page: every «### Question» with the text up to the next heading */
export function faqItems(markdown: string): { q: string; a: string }[] {
  return markdown.split(/^(?=#{1,3} )/m).flatMap(part => {
    const [, q, body] = part.match(/^### (.+)\n([\s\S]*)/) ?? []
    const a = body
      ?.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
      .replace(/\*\*/g, '')
      .replace(/^(?:- |-{3,}$)/gm, '')
      .replace(/\n+/g, '\n')
      .trim()
    return q && a ? [{ q: q.trim(), a }] : []
  })
}

export function schemaScript(items: Schema[]): string {
  const json = JSON.stringify({ '@context': 'https://schema.org', '@graph': items }).replace(/</g, '\\u003c')
  return `<script type="application/ld+json">${json}</script>`
}
