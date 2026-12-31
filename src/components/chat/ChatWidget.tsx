import { useEffect, useRef, useState } from 'react'
import { observer } from 'mobx-react-lite'
import { useRootStore } from '../../stores/RootStore'
import { ApiError } from '../../api/client'
import ChatFile from './ChatFile'
import { FILE_TYPES, MAX_FILES, refusal, sizeText } from './chatFiles'
import './ChatWidget.css'

const ChatWidget = observer(() => {
  const { auth, chat } = useRootStore()
  const [input, setInput] = useState('')
  const [files, setFiles] = useState<File[]>([])
  const filePicker = useRef<HTMLInputElement>(null)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const messagesEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (auth.isLoggedIn) {
      chat.connect()
      return () => {
        chat.disconnect()
        // Nothing prepared by one person is left for the next one at this computer
        setInput('')
        setFiles([])
      }
    }
  }, [auth.isLoggedIn])

  useEffect(() => {
    if (chat.isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
    }
  }, [chat.messages.length, chat.isOpen])

  if (!auth.isLoggedIn) return null

  const canSend = (!!input.trim() || files.length > 0) && chat.isConnected && !sending

  const handleSend = async () => {
    if (!canSend) return
    setSending(true)
    setError('')
    // What has been sent goes away at once, so another attempt sends only the rest
    let text = input.trim()
    try {
      for (const file of files) {
        await chat.sendFile(file, text)
        text = ''
        setInput('')
        setFiles(rest => rest.filter(f => f !== file))
      }
      if (text) await chat.sendMessage(text)
      setInput('')
    } catch (e) {
      setError(e instanceof ApiError && e.status < 500 ? e.message : 'Повідомлення не надіслано. Спробуйте ще раз.')
    } finally {
      setSending(false)
    }
  }

  const addFiles = (chosen: Iterable<File>) => {
    const all = [...chosen]
    const problem = all.map(refusal).find(Boolean) ?? ''
    const good = [...files, ...all.filter(f => !refusal(f))]
    setError(problem || (good.length > MAX_FILES ? `За один раз можна надіслати до ${MAX_FILES} файлів.` : ''))
    setFiles(good.slice(0, MAX_FILES))
  }

  const handlePaste = (e: React.ClipboardEvent) => {
    if (!e.clipboardData.files.length) return
    e.preventDefault()
    addFiles(e.clipboardData.files)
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
            {msg.file && <ChatFile message={msg} />}
            {msg.text && <p>{msg.text}</p>}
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

      {files.length > 0 && (
        <ul className="chat-window__files" aria-label="Вибрані файли">
          {files.map((file, i) => (
            <li key={`${file.name}-${i}`}>
              <span>{file.name}</span>
              <small>{sizeText(file.size)}</small>
              <button type="button" aria-label={`Прибрати «${file.name}»`} disabled={sending} onClick={() => setFiles(files.filter(f => f !== file))}>
                <svg width="12" height="12" viewBox="0 0 18 18" stroke="currentColor" strokeWidth="3" aria-hidden="true">
                  <path d="M2 2L16 16M16 2L2 16" />
                </svg>
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="chat-window__form">
        <input
          ref={filePicker}
          type="file"
          hidden
          multiple
          accept={`image/*,${FILE_TYPES}`}
          onChange={e => {
            addFiles(e.target.files ?? [])
            e.target.value = '' // the same file may be chosen again
          }}
        />
        <button
          type="button"
          className="chat-window__attach"
          aria-label="Додати фото або файл"
          title="Фото, PDF, Word, Excel, до 10 МБ"
          disabled={sending}
          onClick={() => filePicker.current?.click()}
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="M20 11L12 19A5 5 0 0 1 5 12L13.5 3.5A3.5 3.5 0 0 1 18.5 8.5L10.5 16.5A1.8 1.8 0 0 1 8 14L15 7" />
          </svg>
        </button>
        <input
          aria-label="Повідомлення"
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          onPaste={handlePaste}
          maxLength={2000}
          placeholder={sending && files.length ? 'Надсилаємо…' : 'Ваше повідомлення'}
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
