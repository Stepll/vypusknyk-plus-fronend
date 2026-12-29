import type { ReactNode } from 'react'
import './Field.css'

interface FieldProps {
  label: ReactNode
  /** Id of the input. Without it the field is a group of choices, then the label must be a plain text */
  htmlFor?: string
  /** Takes half of the row on a wide screen */
  half?: boolean
  error?: string
  /** Shown while there is no error */
  note?: ReactNode
  children: ReactNode
}

export default function Field({ label, htmlFor, half, error, note, children }: FieldProps) {
  return (
    <div
      className={half ? 'form-field form-field--half' : 'form-field'}
      {...(htmlFor ? {} : { role: 'group', 'aria-label': String(label) })}
    >
      {htmlFor
        ? <label className="form-label" htmlFor={htmlFor}>{label}</label>
        : <span className="form-label" aria-hidden="true">{label}</span>}
      {children}
      {error ? <p className="form-error">{error}</p> : note && <p className="form-note">{note}</p>}
    </div>
  )
}
