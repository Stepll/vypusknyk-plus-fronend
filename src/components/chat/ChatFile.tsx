import { useEffect, useRef, useState } from 'react'
import { getMyFile, type ChatMessageDto } from '../../api/chat'
import { sizeText } from './chatFiles'

/** A file of the chat is given out only with the token, so an ordinary link or <img> cannot open it. */
export default function ChatFile({ message }: { message: ChatMessageDto }) {
  const file = message.file!
  const place = useRef<HTMLDivElement>(null)
  const [url, setUrl] = useState('')
  const [state, setState] = useState<'' | 'loading' | 'failed'>('')

  // Pictures load when they come into view: a long conversation may have many
  useEffect(() => {
    if (!file.isPicture || !place.current) return
    let address = ''
    let gone = false
    const watcher = new IntersectionObserver(entries => {
      if (!entries.some(e => e.isIntersecting)) return
      watcher.disconnect()
      getMyFile(message.id)
        .then(blob => {
          if (gone) return
          address = URL.createObjectURL(blob)
          setUrl(address)
        })
        .catch(() => { if (!gone) setState('failed') })
    })
    watcher.observe(place.current)
    return () => {
      gone = true
      watcher.disconnect()
      if (address) URL.revokeObjectURL(address)
    }
  }, [message.id, file.isPicture])

  const download = async () => {
    setState('loading')
    try {
      const address = URL.createObjectURL(await getMyFile(message.id))
      const link = document.createElement('a')
      link.href = address
      link.download = file.name
      link.click()
      setTimeout(() => URL.revokeObjectURL(address), 60_000)
      setState('')
    } catch {
      setState('failed')
    }
  }

  if (file.isPicture && state !== 'failed') {
    return (
      <div ref={place} className="chat-picture">
        {url && (
          <a href={url} target="_blank" rel="noreferrer" aria-label={`Відкрити фото «${file.name}»`}>
            <img src={url} alt={file.name} />
          </a>
        )}
      </div>
    )
  }

  return (
    <button type="button" className="chat-file" onClick={download} disabled={state === 'loading'}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <path d="M14 2H5V22H19V7ZM14 2V7H19M12 11V18M9 15L12 18L15 15" />
      </svg>
      <span>
        <b>{file.name}</b>
        <small>{state === 'loading' ? 'Завантажуємо…' : state === 'failed' ? 'Не вдалося, спробуйте ще раз' : sizeText(file.size)}</small>
      </span>
    </button>
  )
}
