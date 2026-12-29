import type { ReactNode, Ref } from 'react'
import { Button } from 'antd'
import QtyStepper from '../ui/QtyStepper'
import './ConstructorTotal.css'

interface ConstructorTotalProps {
  /** Name of the quantity for a screen reader */
  qtyLabel: string
  qty: number
  minQty: number
  onQty: (qty: number) => void
  total: number
  onBuy: () => void
  buttonRef: Ref<HTMLButtonElement>
  /** Stands in a column, not across the page */
  narrow?: boolean
  /** What the sum consists of */
  children: ReactNode
}

export default function ConstructorTotal({ qtyLabel, qty, minQty, onQty, total, onBuy, buttonRef, narrow, children }: ConstructorTotalProps) {
  return (
    <section className={narrow ? 'cons-total cons-total--narrow' : 'cons-total'} aria-label="Вартість">
      <QtyStepper value={qty} min={minQty} onChange={onQty} label={qtyLabel} />
      <div className="cons-total__text">
        <p className="cons-total__sum" aria-live="polite">{total} грн</p>
        {children}
      </div>
      <Button ref={buttonRef} type="primary" className="main-btn" onClick={onBuy}>Додати до кошика</Button>
    </section>
  )
}
