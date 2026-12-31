import { api } from './client'

export interface ChatMessageDto {
  id: number
  conversationId: number
  senderType: 'User' | 'Admin'
  senderId: number
  /** Empty when there is only a file */
  text: string
  file?: { name: string; size: number; isPicture: boolean } | null
  sentAt: string
  isRead: boolean
}

export function getMyMessages(): Promise<ChatMessageDto[]> {
  return api.get<ChatMessageDto[]>('/api/v1/chat/my/messages')
}

export function getMyConversation(): Promise<{ id: number }> {
  return api.get<{ id: number }>('/api/v1/chat/my')
}

export function sendMyFile(file: File, text: string): Promise<ChatMessageDto> {
  const form = new FormData()
  form.append('file', file)
  form.append('text', text)
  return api.postForm('/api/v1/chat/my/files', form)
}

export function getMyFile(messageId: number): Promise<Blob> {
  return api.getBlob(`/api/v1/chat/my/files/${messageId}`)
}
