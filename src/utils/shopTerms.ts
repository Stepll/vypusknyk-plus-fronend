import type SettingsStore from '../stores/SettingsStore'

/** Working days to make an order, longer while the peak season mode is on */
export function productionDays(settings: SettingsStore): number {
  const isPeak = settings.getBool('peak_season_mode', false)
  return settings.getNumber(isPeak ? 'production_days_peak' : 'production_days', isPeak ? 14 : 7)
}

export function freeDeliveryFrom(settings: SettingsStore): number {
  return settings.getNumber('free_delivery_threshold', 1500)
}

/** Texts from the admin panel may contain {{production_days}} and {{free_delivery_threshold}} */
export function fillTerms(text: string, settings: SettingsStore): string {
  return text
    .replace(/{{production_days}}/g, String(productionDays(settings)))
    .replace(/{{free_delivery_threshold}}/g, String(freeDeliveryFrom(settings)))
}
