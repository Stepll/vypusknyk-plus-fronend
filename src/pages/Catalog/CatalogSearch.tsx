import { useEffect, useRef, useState } from 'react'
import { Input } from 'antd'
import { SearchOutlined } from '@ant-design/icons'
import { MAX_SEARCH } from '../../utils/catalogQuery'

interface Props {
  /** What the list is found by now */
  value: string
  onSearch: (text: string) => void
}

/** The list follows the typing after a short pause, Enter does not wait for it */
export default function CatalogSearch({ value, onSearch }: Props) {
  const [text, setText] = useState(value)
  const timer = useRef<number>(undefined)
  const sent = useRef(value)

  // «Back» or a button under the list has changed the search. What the person types at this moment stays
  useEffect(() => {
    if (value === sent.current) return
    window.clearTimeout(timer.current)
    sent.current = value
    setText(value)
  }, [value])
  useEffect(() => () => window.clearTimeout(timer.current), [])

  const send = (next: string) => {
    window.clearTimeout(timer.current)
    const search = next.trim()
    if (search === sent.current) return
    sent.current = search
    onSearch(search)
  }

  return (
    <form
      role="search"
      className="catalog-search"
      onSubmit={e => {
        e.preventDefault()
        send(text)
        // The keyboard of a phone would cover what is found
        if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
      }}
    >
      <Input
        value={text}
        onChange={e => {
          const next = e.target.value
          setText(next)
          window.clearTimeout(timer.current)
          timer.current = window.setTimeout(() => send(next), next ? 350 : 0)
        }}
        type="text"
        enterKeyHint="search"
        maxLength={MAX_SEARCH}
        allowClear
        prefix={<SearchOutlined aria-hidden="true" />}
        placeholder="Пошук: завуч, синя стрічка, дзвоник"
        aria-label="Пошук у каталозі"
      />
    </form>
  )
}
