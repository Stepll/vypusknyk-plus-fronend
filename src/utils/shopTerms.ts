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

/** UA00 is never a real account, it marks the requisites in the settings as a test */
export const isTestAccount = (iban: string) => /^UA00/i.test(iban.replace(/\s/g, ''))

/** What is paid at the branch. The same rule as OrderPayment.Required on the server. */
export function afterpayment(slug: string, total: number): number {
  if (slug === 'cod') return total
  return slug === 'prepay-50' ? total - Math.ceil(total / 2) : 0
}

/** Shown under the payment methods in the checkout, or '' when there is nothing to say */
export function paymentNote(slug: string, total: number, settings: SettingsStore): string {
  if (slug === 'cod') return `Без передоплати, ${total} грн накладним платежем при отриманні.`
  if (!slug.startsWith('prepay-')) return ''
  const later = afterpayment(slug, total)
  return [
    `На рахунок ${total - later} грн${later > 0 ? `, решта ${later} грн накладним платежем при отриманні` : ''}.`,
    settings.get('payment_iban')
      ? 'Реквізити покажемо одразу після оформлення.'
      : 'Реквізити надішле менеджер, коли підтвердить замовлення.',
  ].join(' ')
}

/** Texts from the admin panel may contain {{production_days}} and {{free_delivery_threshold}} */
export function fillTerms(text: string, settings: SettingsStore): string {
  return text
    .replace(/{{production_days}}/g, String(productionDays(settings)))
    .replace(/{{free_delivery_threshold}}/g, String(freeDeliveryFrom(settings)))
}
