import { useEffect, useState } from 'react'
import { getRibbonEmblems } from '../../api/ribbon-emblems'
import type { RibbonEmblemResponse } from '../../api/types'
import RibbonEditorPreview from './RibbonEditorPreview'
import { CLASS_LOOKS, type ClassLook } from '../../constants/classLooks'
import './ChangingRibbon.css'

const CHANGE_EVERY_MS = 4500

interface ChangingLook {
  /** Index of the design in CLASS_LOOKS */
  look: number
  previous: number
  pick: (index: number) => void
}

/** The design of the sample ribbon. It changes by itself until one is picked */
export function useChangingLook(): ChangingLook {
  const [picked, setPicked] = useState(false)
  const [[look, previous], setLooks] = useState([0, 0])

  const show = (next: number) => setLooks(([now, before]) => (next === now ? [now, before] : [next, now]))

  useEffect(() => {
    if (picked || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const timer = setTimeout(() => show((look + 1) % CLASS_LOOKS.length), CHANGE_EVERY_MS)
    return () => clearTimeout(timer)
  }, [picked, look])

  return { look, previous, pick: index => { setPicked(true); show(index) } }
}

/** The bell of the first ribbon is drawn by the page itself, so it is there from the start. Other emblems are files */
const ribbon = ({ design, name }: ClassLook, emblems: RibbonEmblemResponse[]) => (
  <RibbonEditorPreview {...design} emblems={design.emblemKey ? emblems : undefined} names={[name]} className="11-А" school="Ліцей №42" whole />
)

/** One whole ribbon. A new design unrolls over the old one */
export default function ChangingRibbon({ look, previous }: Pick<ChangingLook, 'look' | 'previous'>) {
  const changed = previous !== look
  const [emblems, setEmblems] = useState<RibbonEmblemResponse[]>([])

  useEffect(() => { getRibbonEmblems().then(setEmblems).catch(() => {}) }, [])

  return (
    <div className="changing-ribbon">
      {changed && <div className="changing-ribbon__old" aria-hidden="true">{ribbon(CLASS_LOOKS[previous], emblems)}</div>}
      <div key={look} className={changed ? 'changing-ribbon__new' : undefined}>{ribbon(CLASS_LOOKS[look], emblems)}</div>
    </div>
  )
}

/** The choice of a design: small ribbons with a line in place of the inscription */
export function LookPicker({ look, pick }: Pick<ChangingLook, 'look' | 'pick'>) {
  return (
    <div className="look-picker" role="group" aria-label="Дизайн стрічки">
      {CLASS_LOOKS.map((item, i) => (
        <button key={item.label} type="button" aria-label={item.label} aria-pressed={i === look} onClick={() => pick(i)}>
          <span style={{ background: item.ribbon, color: item.inscription }} />
        </button>
      ))}
    </div>
  )
}
