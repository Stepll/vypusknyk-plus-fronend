import type { OrderDeliveryResponse } from '../api/types'

export function trackingUrl(method: string, number: string): string {
  return method === 'ukrposhta'
    ? `https://track.ukrposhta.ua/tracking_UA.html?barcode=${number}`
    : `https://novaposhta.ua/tracking/${number}`
}

/** Orders made before the checkout asked for a town have only a postal code. */
export function deliveryAddress({ method, city, warehouse, postalCode }: OrderDeliveryResponse): string {
  const place = method === 'ukrposhta' ? postalCode && `індекс ${postalCode}` : warehouse
  return [city, place].filter(Boolean).join(', ')
}
