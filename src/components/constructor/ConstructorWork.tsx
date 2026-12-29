import type { ReactNode } from 'react'
import './ConstructorWork.css'

interface ConstructorWorkProps {
  /** The product on the cutting mat. It stays on a wide screen while the form scrolls */
  preview: ReactNode
  total: ReactNode
  /** Sections of the form */
  children: ReactNode
}

/** A constructor of a thing that is not as long as a ribbon: the mat on the left, the form on the right */
export default function ConstructorWork({ preview, total, children }: ConstructorWorkProps) {
  return (
    <div className="container cons-work">
      <div className="cons-work__side">
        {preview}
        {total}
      </div>
      <div className="cons-work__form">{children}</div>
    </div>
  )
}
