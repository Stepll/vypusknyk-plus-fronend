import { useEffect, useRef, useState } from 'react'
import { observer } from 'mobx-react-lite'
import { useRootStore } from '../../stores/RootStore'
import './ChatWidget.css'

const ChatWidget = observer(() => {
  const { auth, chat } = useRootStore()
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const messagesEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (auth.isLoggedIn) {
      chat.connect()
      return () => { chat.disconnect() }
    }
  }, [auth.isLoggedIn])

  useEffect(() => {
    if (chat.isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
    }
  }, [chat.messages.length, chat.isOpen])

  if (!auth.isLoggedIn) return null

  const canSend = !!input.trim() && chat.isConnected && !sending

  const handleSend = async () => {
    if (!canSend) return
    setSending(true)
    setError('')
    try {
      await chat.sendMessage(input.trim())
      setInput('')
    } catch {
      setError('Повідомлення не надіслано. Спробуйте ще раз.')
    } finally {
      setSending(false)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  if (!chat.isOpen) {
    return (
      <button type="button" className="chat-button" aria-label="Відкрити чат" onClick={() => chat.open()}>
        <svg width="24" height="24" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M2 2H22V17H8L2 22Z" />
        </svg>
        {chat.unreadCount > 0 && <span className="chat-button__count">{chat.unreadCount}</span>}
      </button>
    )
  }

  return (
    <section className="chat-window" aria-label="Чат з підтримкою">
      <header className="chat-window__head">
        <h2>Чат з підтримкою</h2>
        <button type="button" aria-label="Закрити чат" onClick={() => chat.close()}>
          <svg width="18" height="18" viewBox="0 0 18 18" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
            <path d="M2 2L16 16M16 2L2 16" />
          </svg>
        </button>
      </header>

      <div className="chat-window__messages">
        {chat.messages.length === 0 && <p className="chat-window__empty">Вітаємо! Як ми можемо вам допомогти?</p>}
        {chat.messages.map(msg => (
          <div key={msg.id} className={msg.senderType === 'User' ? 'chat-message chat-message--mine' : 'chat-message'}>
            <p>{msg.text}</p>
            <time dateTime={msg.sentAt}>
              {new Date(msg.sentAt).toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit' })}
            </time>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      {(error || !chat.isConnected) && (
        <p role="status" className="chat-window__status">{chat.isConnected ? error : "Встановлюємо зв'язок…"}</p>
      )}

      <div className="chat-window__form">
        <input
          aria-label="Повідомлення"
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          maxLength={2000}
          placeholder="Ваше повідомлення"
        />
        <button type="button" aria-label="Надіслати" disabled={!canSend} onClick={handleSend}>
          <svg width="20" height="20" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z" />
          </svg>
        </button>
      </div>
    </section>
  )
})

export default ChatWidget
