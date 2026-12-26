import { useEffect, useState } from 'react'
import RibbonEditorPreview from './RibbonEditorPreview'
import type { RibbonState } from '../../constants/ribbonRules'
import { CLASS_LOOKS } from '../../constants/classLooks'
import './ClassRibbons.css'

const CHANGE_EVERY_MS = 4500

interface ClassRibbonsProps {
  names: string[]
  /** Index of the design in CLASS_LOOKS */
  look: number
  onLook: (index: number) => void
}

/** Ribbons of one class. They all share a design, and the design changes by itself until one is picked */
export default function ClassRibbons({ names, look, onLook }: ClassRibbonsProps) {
  const [picked, setPicked] = useState(false)
  const [previous, setPrevious] = useState(look)

  function show(next: number) {
    if (next === look) return
    setPrevious(look)
    onLook(next)
  }

  useEffect(() => {
    if (picked || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const timer = setTimeout(() => show((look + 1) % CLASS_LOOKS.length), CHANGE_EVERY_MS)
    return () => clearTimeout(timer)
  })

  const ribbon = (design: Partial<RibbonState>, name: string) => (
    <RibbonEditorPreview {...design} names={[name]} className="11-А" school="Ліцей №42" tight />
  )

  return (
    <div className="class-ribbons">
      {names.map((name, i) => (
        <div key={i} className="class-ribbons__item">
          {/* The new design unrolls over the old one */}
          {previous !== look && (
            <div className="class-ribbons__old" aria-hidden="true">{ribbon(CLASS_LOOKS[previous].design, name)}</div>
          )}
          <div key={look} className={previous !== look ? 'class-ribbons__new' : undefined}>
            {ribbon(CLASS_LOOKS[look].design, name)}
          </div>
        </div>
      ))}

      <div className="class-ribbons__looks" role="group" aria-label="Дизайн стрічок">
        {CLASS_LOOKS.map((item, i) => (
          <button
            key={item.label}
            type="button"
            className="class-ribbons__look"
            aria-label={item.label}
            aria-pressed={i === look}
            onClick={() => { setPicked(true); show(i) }}
          >
            <span style={{ background: item.ribbon, color: item.inscription }} />
          </button>
        ))}
      </div>
    </div>
  )
}
