import './LinedTextarea.css'

interface LinedTextareaProps {
  id: string
  value: string
  onChange: (value: string) => void
  placeholder?: string
  minRows?: number
  maxRows?: number
}

/** Ruled notebook page for a list of names. It grows with the list */
export default function LinedTextarea({ id, value, onChange, placeholder, minRows = 5, maxRows = 14 }: LinedTextareaProps) {
  const rows = Math.min(Math.max(value.split('\n').length + 1, minRows), maxRows)
  return (
    <textarea
      id={id}
      className="lined-textarea"
      rows={rows}
      value={value}
      placeholder={placeholder}
      spellCheck={false}
      autoComplete="off"
      onChange={e => onChange(e.target.value)}
    />
  )
}
