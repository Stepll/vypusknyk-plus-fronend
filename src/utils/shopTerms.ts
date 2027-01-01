import { RIBBON_PRICE_DEFAULTS } from '../constants/ribbonPrice'
import type SettingsStore from '../stores/SettingsStore'
import { PICKUP } from './delivery'

/** Working days to make an order, «1–5» or «5» in the peak season. The same rule as CustomerNotifier.ProductionDays on the server */
export function productionDays(settings: SettingsStore): string {
  const isPeak = settings.getBool('peak_season_mode', false)
  const from = settings.getNumber('production_days_from', 1)
  const to = settings.getNumber(isPeak ? 'production_days_peak' : 'production_days', 5)
  return isPeak || from < 1 || from >= to ? String(to) : `${from}–${to}`
}

export function freeDeliveryFrom(settings: SettingsStore): number {
  return settings.getNumber('free_delivery_threshold', 1500)
}

/** The same rule as in OrderService on the server; 0 in the settings turns free delivery off */
export function isDeliveryFree(total: number, settings: SettingsStore): boolean {
  const from = freeDeliveryFrom(settings)
  return from > 0 && total >= from
}

/** UA00 is never a real account, it marks the requisites in the settings as a test */
export const isTestAccount = (iban: string) => /^UA00/i.test(iban.replace(/\s/g, ''))

/** How the rest is paid on receipt */
export const restNote = (method: string) => `${method === PICKUP ? '' : 'накладним платежем '}при отриманні`

/** What is paid at the branch. The same rule as OrderPayment.Required on the server. */
export function afterpayment(slug: string, total: number): number {
  if (slug === 'cod') return total
  return slug === 'prepay-50' ? total - Math.ceil(total / 2) : 0
}

/** Shown under the payment methods in the checkout, or '' when there is nothing to say */
export function paymentNote(slug: string, total: number, settings: SettingsStore, method: string): string {
  if (slug === 'cod') return `Без передоплати, ${total} грн ${restNote(method)}.`
  if (!slug.startsWith('prepay-')) return ''
  const later = afterpayment(slug, total)
  return [
    `На рахунок ${total - later} грн${later > 0 ? `, решта ${later} грн ${restNote(method)}` : ''}.`,
    settings.get('payment_iban')
      ? 'Реквізити покажемо одразу після оформлення.'
      : 'Реквізити надішле менеджер, коли підтвердить замовлення.',
  ].join(' ')
}

/**
 * Texts from the admin panel may contain any public setting, {{production_days}} or {{price_ribbon_named}},
 * and its price for several pieces: {{price_ribbon_named_bulk*25}}
 */
export function fillTerms(text: string, settings: SettingsStore): string {
  return text.replace(/{{(\w+)(?:\*(\d+))?}}/g, (_, key: string, count?: string) => {
    const value = termValue(key, settings)
    return count ? String(Number(value) * Number(count)) : value
  })
}

function termValue(key: string, settings: SettingsStore): string {
  if (key === 'production_days') return productionDays(settings)
  if (key === 'free_delivery_threshold') return String(freeDeliveryFrom(settings))
  const defaults: Record<string, number> = RIBBON_PRICE_DEFAULTS
  return settings.get(key, String(defaults[key] ?? ''))
}
