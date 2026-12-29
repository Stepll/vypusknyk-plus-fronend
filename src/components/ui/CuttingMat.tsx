import type { ReactNode } from 'react'
import './CuttingMat.css'

/** Marks of the ruler, in centimetres */
export function MatRuler({ to = 110 }: { to?: number }) {
  return (
    <div className="mat-ruler" aria-hidden="true">
      {Array.from({ length: to / 10 + 1 }, (_, i) => (
        <span key={i} style={{ left: `calc(var(--mat-start) + ${i} * var(--cell))` }}>{i * 10}</span>
      ))}
    </div>
  )
}

interface CuttingMatProps {
  /** A ribbon. It lies on the marks from 0 to 100 cm */
  children: ReactNode
  /** Height of the ribbon at the free end of the mat */
  showHeight?: boolean
}

/** Green cutting mat across the whole page. One cell is 10 cm, so the ribbon on it has its true proportions */
export default function CuttingMat({ children, showHeight = false }: CuttingMatProps) {
  return (
    <div className="cutting-mat">
      <div className="cutting-mat__inner">
        <MatRuler />
        <div className="cutting-mat__field">
          <div className="cutting-mat__ribbon">{children}</div>
          {showHeight && <div className="cutting-mat__height" aria-hidden="true"><span>10 см</span></div>}
        </div>
      </div>
    </div>
  )
}
