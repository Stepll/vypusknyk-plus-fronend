import type { SavedDelivery } from '../../api/account'
import { searchCities } from '../../api/nova-poshta'
import type { CreateOrderPayload } from '../../api/orders'
import type { DeliveryMethodResponse } from '../../api/types'
import type { NovaPoshtaPoint } from './NovaPoshtaFields'

/** What is filled in in the delivery part of a form */
export interface DeliveryValue {
  /** Slug of the method */
  method: string
  fields: Record<string, string>
  /** Only for Nova Poshta: the same town and branch with their codes */
  point: NovaPoshtaPoint
}

const EMPTY_POINT: NovaPoshtaPoint = { city: '', warehouse: '' }

export const emptyDelivery = (method: string): DeliveryValue => ({ method, fields: {}, point: EMPTY_POINT })

export const activeFields = (methods: DeliveryMethodResponse[], method: string) =>
  methods.find(m => m.slug === method)?.checkoutFields.filter(f => f.isEnabled) ?? []

export function deliveryErrors(value: DeliveryValue, methods: DeliveryMethodResponse[]): Record<string, string> {
  const errors: Record<string, string> = {}
  for (const field of activeFields(methods, value.method)) {
    const text = value.fields[field.key]?.trim()
    if (field.required && !text) errors[field.key] = `Вкажіть: ${field.label}`
    else if (field.key === 'postalCode' && text && !/^\d{5}$/.test(text)) errors.postalCode = 'Індекс має 5 цифр'
  }
  return errors
}

export function deliveryPayload({ method, fields, point }: DeliveryValue): CreateOrderPayload['delivery'] {
  const codes = method === 'nova-poshta' ? { cityRef: point.cityRef, warehouseRef: point.warehouseRef } : {}
  return { method, city: fields.city, warehouse: fields.warehouse, ...codes, postalCode: fields.postalCode?.trim() }
}

/** Fills the form in with a saved delivery. Without the code of the branch it has to be chosen again */
export async function fromSaved(saved: SavedDelivery): Promise<DeliveryValue> {
  const { method, city, warehouse, cityRef, warehouseRef, postalCode } = saved
  if (method !== 'nova-poshta') {
    return { method, point: EMPTY_POINT, fields: { ...(city && { city }), ...(postalCode && { postalCode }) } }
  }
  if (!city || !warehouse || !cityRef || !warehouseRef) return emptyDelivery(method)

  // Orders do not keep the code by which branches are searched, so it is found by the full name of the town
  const settlementRef = saved.settlementRef
    ?? await searchCities(city).then(found => found.find(c => c.name === city)?.ref).catch(() => undefined)
  return { method, fields: { city, warehouse }, point: { city, warehouse, cityRef, warehouseRef, settlementRef } }
}
