import { useRef } from 'react'
import './NamesTextarea.css'

interface NamesTextareaProps {
  id: string
  value: string
  onChange: (value: string) => void
  placeholder?: string
  minRows?: number
  maxRows?: number
}

/** A list of names along a measuring tape: the tape counts the names, an empty line has no number */
export default function NamesTextarea({ id, value, onChange, placeholder, minRows = 5, maxRows = 14 }: NamesTextareaProps) {
  const tapeRef = useRef<HTMLDivElement>(null)
  const lines = value.split('\n')
  const rows = Math.min(Math.max(lines.length + 1, minRows), maxRows)

  let count = 0
  const marks = Array.from({ length: Math.max(lines.length + 1, rows) }, (_, i) => {
    // Numbers after the last name are printed too, as on a real tape
    const isGap = i < lines.length - 1 && !lines[i].trim()
    return isGap ? '' : ++count
  })

  return (
    <div className="names-tape">
      <div ref={tapeRef} className="names-tape__marks" aria-hidden="true">
        {marks.map((n, i) => <span key={i}>{n}</span>)}
      </div>
      <textarea
        id={id}
        className="names-tape__list"
        rows={rows}
        value={value}
        placeholder={placeholder}
        wrap="off"
        spellCheck={false}
        autoComplete="off"
        onChange={e => onChange(e.target.value)}
        onScroll={e => { if (tapeRef.current) tapeRef.current.scrollTop = e.currentTarget.scrollTop }}
      />
    </div>
  )
}
