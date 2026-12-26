import type SettingsStore from '../stores/SettingsStore'

/** Working days to make an order, longer while the peak season mode is on */
export function productionDays(settings: SettingsStore): number {
  const isPeak = settings.getBool('peak_season_mode', false)
  return settings.getNumber(isPeak ? 'production_days_peak' : 'production_days', isPeak ? 14 : 7)
}

export function freeDeliveryFrom(settings: SettingsStore): number {
  return settings.getNumber('free_delivery_threshold', 1500)
}

/** The same rule as in OrderService on the server; 0 in the settings turns free delivery off */
export function isDeliveryFree(total: number, settings: SettingsStore): boolean {
  const from = freeDeliveryFrom(settings)
  return from > 0 && total >= from
}

/** What the customer should do after ordering, or '' when nothing */
export function paymentNote(slug: string, total: number): string {
  const requisites = 'Реквізити надішле менеджер, коли підтвердить замовлення.'
  if (slug === 'prepay-50') return `Передоплата ${Math.ceil(total / 2)} грн. ${requisites}`
  return slug === 'prepay-100' ? requisites : ''
}

/** Texts from the admin panel may contain {{production_days}} and {{free_delivery_threshold}} */
export function fillTerms(text: string, settings: SettingsStore): string {
  return text
    .replace(/{{production_days}}/g, String(productionDays(settings)))
    .replace(/{{free_delivery_threshold}}/g, String(freeDeliveryFrom(settings)))
}
