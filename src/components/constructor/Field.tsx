import type { ReactNode } from 'react'
import './Field.css'

interface FieldProps {
  label: string
  /** Id of the input. Without it the field is a group of choices */
  htmlFor?: string
  /** Takes half of the row on a wide screen */
  half?: boolean
  children: ReactNode
}

export default function Field({ label, htmlFor, half, children }: FieldProps) {
  return (
    <div
      className={half ? 'cons-field cons-field--half' : 'cons-field'}
      {...(htmlFor ? {} : { role: 'group', 'aria-label': label })}
    >
      {htmlFor
        ? <label className="cons-label" htmlFor={htmlFor}>{label}</label>
        : <span className="cons-label" aria-hidden="true">{label}</span>}
      {children}
    </div>
  )
}
