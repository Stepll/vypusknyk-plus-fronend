import { api } from './client'
import type { CartItem } from '../stores/CartStore'
import type { PriceTier } from '../constants/ribbonPrice'
import type { OrderItemPayload } from './orders'

export interface QuoteItem {
  basePrice: number
  lineTotal: number
  tiers?: PriceTier[]
  error?: string
}

export function getCartState(): Promise<CartItem[]> {
  return api.get<CartItem[]>('/api/v1/cart/state')
}

export function saveCartState(items: CartItem[]): Promise<void> {
  return api.put<void>('/api/v1/cart/state', items)
}

export function quoteItems(items: OrderItemPayload[]): Promise<QuoteItem[]> {
  return api.post<QuoteItem[]>('/api/v1/orders/quote', { items })
}
