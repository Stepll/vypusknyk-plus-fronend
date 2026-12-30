import type { ReactNode } from 'react'
import './promo.css'

interface CouponProps {
  discount: string
  title: string
  desc?: string
  /** When the discount works, one after another */
  terms: (string | false | undefined)[]
  /** Colour that the admin chose for a promo code */
  color?: string
  children?: ReactNode
}

/** A piece of the measuring tape with the discount on it */
export default function Coupon({ discount, title, desc, terms, color, children }: CouponProps) {
  return (
    <li className="coupon">
      <p className="coupon__discount" style={color ? { borderColor: color } : undefined}>{discount}</p>
      <h3>{title}</h3>
      {desc && <p>{desc}</p>}
      <p className="coupon__terms">{terms.filter(Boolean).join(', ')}</p>
      {children}
    </li>
  )
}
