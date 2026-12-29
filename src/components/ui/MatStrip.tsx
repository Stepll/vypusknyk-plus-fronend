import type { ReactNode } from 'react'
import './MatStrip.css'

/** A strip of the cutting mat with one ribbon along it */
export default function MatStrip({ children }: { children: ReactNode }) {
  return <div className="mat-strip mat">{children}</div>
}
