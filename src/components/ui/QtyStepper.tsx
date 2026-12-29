import { useState } from 'react'
import './QtyStepper.css'

const MAX = 999

interface QtyStepperProps {
  value: number
  onChange: (value: number) => void
  min?: number
  label?: string
}

/** Exact number of pieces: buttons for one more or less, or typing for a large order */
export default function QtyStepper({ value, onChange, min = 1, label = 'Кількість' }: QtyStepperProps) {
  // Text of the field while a person types in it; the number changes only when the text is a number
  const [draft, setDraft] = useState<string | null>(null)
  const set = (n: number) => onChange(Math.min(Math.max(n, min), MAX))

  return (
    <div className="qty-stepper">
      <button type="button" aria-label="Менше" disabled={value <= min} onClick={() => set(value - 1)}>&minus;</button>
      <input
        inputMode="numeric"
        aria-label={label}
        value={draft ?? value}
        onChange={e => {
          const text = e.target.value.replace(/\D/g, '').slice(0, 3)
          setDraft(text)
          if (text) set(Number(text))
        }}
        onFocus={e => e.target.select()}
        onBlur={() => setDraft(null)}
      />
      <button type="button" aria-label="Більше" disabled={value >= MAX} onClick={() => set(value + 1)}>+</button>
    </div>
  )
}
