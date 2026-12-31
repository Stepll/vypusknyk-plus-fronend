import { makeAutoObservable, runInAction } from 'mobx'
import * as signalR from '@microsoft/signalr'
import * as api from '../api/chat'
import type { ChatMessageDto } from '../api/chat'
import { getToken } from '../api/token'

const HUB_URL = `${import.meta.env.VITE_API_URL ?? ''}/hubs/chat`
const MAX_RETRY_DELAY = 30_000

class ChatStore {
  messages: ChatMessageDto[] = []
  conversationId: number | null = null
  isOpen = false
  isConnected = false

  private connection: signalR.HubConnection | null = null

  constructor() {
    makeAutoObservable(this)
  }

  get unreadCount() {
    return this.messages.filter(m => m.senderType === 'Admin' && !m.isRead).length
  }

  connect() {
    if (this.connection || !getToken()) return

    const conn = new signalR.HubConnectionBuilder()
      .withUrl(HUB_URL, { accessTokenFactory: () => getToken() ?? '' })
      .build()

    conn.on('ReceiveMessage', (msg: ChatMessageDto) => {
      if (this.connection !== conn) return
      this.addMessages([msg])
      if (this.isOpen) void this.markRead()
    })

    conn.onclose(() => {
      if (this.connection !== conn) return
      runInAction(() => { this.isConnected = false })
      void this.start(conn)
    })

    this.connection = conn
    void this.start(conn)
  }

  // Runs on the first connect and after every lost connection: the server forgets
  // the joined conversation, and messages may have been missed meanwhile
  private async start(conn: signalR.HubConnection) {
    for (let delay = 1000; this.connection === conn; delay = Math.min(delay * 2, MAX_RETRY_DELAY)) {
      try {
        // A REST call first: it refreshes an expired access token, the hub cannot do that
        const { id } = await api.getMyConversation()
        if (this.connection !== conn) return
        if (conn.state === signalR.HubConnectionState.Disconnected) await conn.start()
        await conn.invoke('JoinConversation', id)
        const history = await api.getMyMessages()
        if (this.connection !== conn) return
        runInAction(() => {
          this.conversationId = id
          this.isConnected = conn.state === signalR.HubConnectionState.Connected
        })
        this.addMessages(history)
        if (this.isOpen) void this.markRead()
        return
      } catch {
        if (!getToken()) return
        await new Promise(resolve => setTimeout(resolve, delay))
      }
    }
  }

  disconnect() {
    const conn = this.connection
    this.connection = null
    this.isConnected = false
    this.conversationId = null
    this.messages = []
    this.isOpen = false
    conn?.stop().catch(() => {})
  }

  async sendMessage(text: string) {
    if (!this.connection || !this.conversationId || !this.isConnected) {
      throw new Error("Немає зв'язку з чатом")
    }
    await this.connection.invoke('SendMessage', this.conversationId, text)
  }

  /** With the text of the message, if there is any. The message itself comes back through the hub too */
  async sendFile(file: File, text: string) {
    const message = await api.sendMyFile(file, text)
    this.addMessages([message])
  }

  open() {
    this.isOpen = true
    void this.markRead()
  }

  close() {
    this.isOpen = false
  }

  private addMessages(incoming: ChatMessageDto[]) {
    const byId = new Map(this.messages.map(m => [m.id, m]))
    incoming.forEach(m => byId.set(m.id, m))
    this.messages = [...byId.values()].sort((a, b) => a.id - b.id)
  }

  private async markRead() {
    if (!this.unreadCount || !this.isConnected || !this.conversationId) return
    try {
      await this.connection?.invoke('MarkRead', this.conversationId)
      runInAction(() => {
        this.messages.forEach(m => { if (m.senderType === 'Admin') m.isRead = true })
      })
    } catch {
      // Stays unread and is marked after the next reconnect
    }
  }
}

export default ChatStore
