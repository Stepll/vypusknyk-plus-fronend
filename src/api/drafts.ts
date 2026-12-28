import { api } from './client'
import type { CreateOrderPayload } from './orders'
import type { OrderResponse } from './types'

/** An order collected by an AI assistant. The buyer opens it by a secret link and confirms it. */
export interface OrderDraft {
  /** The server refuses to change or confirm an older version */
  version: number
  isDraft: boolean
  /** What the buyer may correct */
  content: CreateOrderPayload
  order: OrderResponse
  discount: number
}

const path = (token: string) => `/api/v1/orders/draft/${encodeURIComponent(token)}`

export const getDraft = (token: string) => api.get<OrderDraft>(path(token))

export const updateDraft = (token: string, version: number, content: CreateOrderPayload) =>
  api.put<OrderDraft>(path(token), { version, content })

export const confirmDraft = (token: string, version: number) =>
  api.post<OrderDraft>(`${path(token)}/confirm`, { version })
