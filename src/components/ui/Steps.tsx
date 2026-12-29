import type { ReactNode } from 'react'
import './Steps.css'

interface StepsProps {
  title: string
  steps: { title: string; desc: ReactNode }[]
}

/** What happens with an order, in turn */
export default function Steps({ title, steps }: StepsProps) {
  return (
    <section className="steps">
      <div className="container">
        <h2 className="page-title">{title}</h2>
        <ol>
          {steps.map(step => (
            <li key={step.title}>
              <h3>{step.title}</h3>
              <p>{step.desc}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
