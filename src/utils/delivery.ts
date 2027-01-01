import type { OrderDeliveryResponse, PaymentMethodResponse } from '../api/types'

/** The buyer comes for the order to Vinnytsia. The same slug as in Pickup.cs on the server */
export const PICKUP = 'pickup'

export const deliveryName = (method: string) =>
  ({ 'nova-poshta': 'Нова Пошта', ukrposhta: 'Укрпошта', [PICKUP]: 'Самовивіз' })[method] ?? 'Доставка'

/** Nothing is sent to those who come themselves */
export function statusName(status: string, method: string): string {
  if (method !== PICKUP) return status
  return { Відправлено: 'Можна забирати', Доставлено: 'Отримано' }[status] ?? status
}

/** There is no carrier to collect the money. The same words as in Pickup.cs */
export const paymentLabel = ({ slug, name }: Pick<PaymentMethodResponse, 'slug' | 'name'>, method: string) =>
  method === PICKUP && slug === 'cod' ? 'Оплата при отриманні' : name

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
