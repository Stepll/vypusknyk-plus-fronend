import { api } from './client'
import { OrderResponse } from './types'

const GUEST_TOKEN_KEY = 'guestToken'

export function getGuestToken(): string {
  let token = localStorage.getItem(GUEST_TOKEN_KEY)
  if (!token) {
    token = crypto.randomUUID()
    localStorage.setItem(GUEST_TOKEN_KEY, token)
  }
  return token
}

export function clearGuestToken(): void {
  localStorage.removeItem(GUEST_TOKEN_KEY)
}

export function getGuestOrders(): Promise<{ items: OrderResponse[] }> {
  const token = localStorage.getItem(GUEST_TOKEN_KEY)
  if (!token) return Promise.resolve({ items: [] })
  return api.get<{ items: OrderResponse[] }>(`/api/v1/orders/guest/${token}`)
}

/** One order made without an account, to be followed in Telegram. No url when the bot is off or the order is already followed */
export function inviteToTelegram(guestToken: string, orderId: number): Promise<{ isConnected: boolean; url?: string }> {
  return api.post(`/api/v1/orders/guest/${encodeURIComponent(guestToken)}/${orderId}/telegram`, {})
}

export function claimGuestOrders(guestToken: string): Promise<void> {
  return api.post<void>('/api/v1/orders/claim', { guestToken })
}
