import type { ReactNode } from 'react'
import './Section.css'

interface SectionProps {
  title: string
  /** Short text at the end of the heading row */
  aside?: ReactNode
  children: ReactNode
}

/** Part of a page under its own heading. The fields of a form in it take a whole row or a half of it */
export default function Section({ title, aside, children }: SectionProps) {
  return (
    <section className="section">
      <div className="section__head">
        <h2>{title}</h2>
        {aside && <p>{aside}</p>}
      </div>
      {children}
    </section>
  )
}
