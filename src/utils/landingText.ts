import type { ProductResponse } from '../api/types'
import type SettingsStore from '../stores/SettingsStore'
import { fillTerms } from './shopTerms'

/** {{from}} is the lowest price on the page. While the products are unknown, the words about the price are left out */
export function fillLanding(text: string, products: ProductResponse[], settings: SettingsStore): string {
  const prices = products.filter(p => p.availability !== 'out_of_stock').map(p => p.variantPriceFrom ?? p.price)
  const known = prices.length > 0
    ? text.replace(/{{from}}/g, String(Math.min(...prices)))
    : text.replace(/,? [Вв]ід {{from}} грн/g, '').replace(/, найдешевша стрічка коштує {{from}} грн/g, '')
  return fillTerms(known, settings)
}
