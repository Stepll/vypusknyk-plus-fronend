import { api } from './client'
import { OrderResponse } from './types'
import type { BadgeCustomization, CertificateCustomization } from '../stores/CartStore'

interface NamesDataPayload {
  school: string
  groups: { className: string; names: string }[]
}

interface RibbonCustomizationPayload {
  mainText: string; school: string; comment: string; printType: string
  color: string; material: string; textColor: string; extraTextColor: string
  font: string; emblemKey: number; designName: string
}

export interface OrderItemPayload {
  productId: number | null
  name: string
  qty: number
  price: number
  namesData?: NamesDataPayload | null
  ribbonCustomization?: RibbonCustomizationPayload
  badgeCustomization?: BadgeCustomization
  certificateCustomization?: CertificateCustomization
}

export interface CreateOrderPayload {
  items: OrderItemPayload[]
  delivery: { method: string; city?: string; warehouse?: string; cityRef?: string; warehouseRef?: string; postalCode?: string }
  recipient: { fullName: string; phone: string }
  payment: string
  email?: string
  comment?: string
  guestToken?: string
  userPromoCardId?: number | null
  /** What the buyer saw: the server refuses the order if a discount has ended meanwhile */
  expectedTotal?: number
  /** What brought the buyer to the shop, for statistics */
  channel?: string
  /** The click on a Google ad within 30 days */
  adClick?: string
}

export function createOrder(payload: CreateOrderPayload): Promise<OrderResponse> {
  return api.post<OrderResponse>('/api/v1/orders', payload)
}

export function getUserOrders(): Promise<{ items: OrderResponse[] }> {
  return api.get<{ items: OrderResponse[] }>('/api/v1/orders')
}

export function getOrder(id: number): Promise<OrderResponse> {
  return api.get<OrderResponse>(`/api/v1/orders/${id}`)
}
