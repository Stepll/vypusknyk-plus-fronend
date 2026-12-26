import { api } from './client'

export interface NovaPoshtaCity {
  ref: string
  name: string
}

export interface NovaPoshtaWarehouse {
  ref: string
  cityRef: string
  name: string
}

export interface NovaPoshtaPrice {
  delivery: number
  moneyTransfer: number
}

export function getDeliveryPrice(cityRef: string, amount: number, afterpayment: number, postomat: boolean): Promise<NovaPoshtaPrice> {
  return api.get<NovaPoshtaPrice>(
    `/api/v1/nova-poshta/price?cityRef=${encodeURIComponent(cityRef)}&amount=${amount}&afterpayment=${afterpayment}&postomat=${postomat}`,
  )
}

export function searchCities(search: string): Promise<NovaPoshtaCity[]> {
  return api.get<NovaPoshtaCity[]>(`/api/v1/nova-poshta/cities?search=${encodeURIComponent(search)}`)
}

export function searchWarehouses(settlementRef: string, search: string): Promise<NovaPoshtaWarehouse[]> {
  return api.get<NovaPoshtaWarehouse[]>(
    `/api/v1/nova-poshta/cities/${settlementRef}/warehouses?search=${encodeURIComponent(search)}`,
  )
}
