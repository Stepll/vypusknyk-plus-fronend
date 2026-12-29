import type { ReactNode } from 'react'
import './FormSection.css'

/** Part of the form of a constructor. Its fields take a whole row or a half of it */
export default function FormSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="cons-section">
      <h2>{title}</h2>
      {children}
    </section>
  )
}
