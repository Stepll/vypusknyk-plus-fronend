import type { CSSProperties, ReactNode } from 'react'
import { Tooltip } from 'antd'
import './Choice.css'

export interface OptionStatus { disabled: boolean; warning: boolean; message: string | null }

interface ChoiceProps {
  kind: 'chip' | 'color' | 'emblem'
  active: boolean
  onClick: () => void
  /** Name of a choice that is only a picture */
  label?: string
  status?: OptionStatus
  style?: CSSProperties
  children: ReactNode
}

/** A choice that does not fit the others stays clickable: the others change to fit it */
export default function Choice({ kind, active, onClick, label, status, style, children }: ChoiceProps) {
  const title = status?.message ?? (status?.disabled ? 'Недоступно' : label)
  return (
    <Tooltip title={title}>
      <button
        type="button"
        className={`cons-choice cons-choice--${kind} ${status?.disabled ? 'cons-choice--unfit' : ''}`}
        aria-pressed={active}
        aria-label={label}
        style={style}
        onClick={onClick}
      >
        {children}
      </button>
    </Tooltip>
  )
}

/** Choices in a row, squares of colour stand closer to each other */
export function Choices({ colors, children }: { colors?: boolean; children: ReactNode }) {
  return <div className={colors ? 'cons-choices cons-choices--color' : 'cons-choices'}>{children}</div>
}
