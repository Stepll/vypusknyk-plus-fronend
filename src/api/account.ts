import { api } from './client'
import type { CreateOrderPayload } from './orders'

/** Where and to whom the buyer usually orders */
export interface SavedDelivery {
  fullName: string
  phone: string
  method: string
  city?: string | null
  settlementRef?: string | null
  cityRef?: string | null
  warehouse?: string | null
  warehouseRef?: string | null
  postalCode?: string | null
}

export interface SavedDeliveryResponse {
  delivery: SavedDelivery
  /** False when it is only the delivery of the last order */
  saved: boolean
}

export interface SaveDeliveryPayload extends Pick<CreateOrderPayload, 'recipient' | 'delivery'> {
  settlementRef?: string
}

const path = '/api/v1/account/delivery'

/** Undefined when the buyer has neither saved it nor ordered yet */
export const getSavedDelivery = () => api.get<SavedDeliveryResponse | undefined>(path)

export const saveDelivery = (payload: SaveDeliveryPayload) => api.put<SavedDeliveryResponse>(path, payload)

export const removeSavedDelivery = () => api.delete<void>(path)

/** isAvailable is false until the bot is set up on the server */
export interface TelegramConnection { isAvailable: boolean; isConnected: boolean; name?: string; username?: string }

const telegram = '/api/v1/account/telegram'

export const getTelegram = () => api.get<TelegramConnection>(telegram)

/** The link works once and for 10 minutes */
export const createTelegramLink = () => api.post<{ url: string }>(telegram, {})

export const disconnectTelegram = () => api.delete<void>(telegram)
