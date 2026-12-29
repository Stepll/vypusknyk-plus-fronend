import { useId, type CSSProperties } from 'react'
import type { PriceTier } from '../../constants/ribbonPrice'
import { plural } from '../../utils/plural'
import './MeasuringTape.css'

/** Numbers printed on the tape. A larger class still fits: the mark stays at the end */
const LENGTH = 40

const at = (n: number) => (Math.min(Math.max(n, 1), LENGTH) - 1) / (LENGTH - 1)
const place = (n: number) => ({ '--at': at(n) }) as CSSProperties

interface MeasuringTapeProps {
  value: number
  onChange: (value: number) => void
  tiers: PriceTier[]
  /** Which price the tape shows: of a ribbon with a name or without it */
  kind: 'plain' | 'named'
}

/** Yellow measuring tape with a sliding mark: the number of pupils and the place where the price drops */
export default function MeasuringTape({ value, onChange, tiers, kind }: MeasuringTapeProps) {
  const id = useId()
  const pupils = `${value} ${plural(value, ['учень', 'учні', 'учнів'])}`
  const steps = tiers.filter((t, i) => t.from <= LENGTH && (i === 0 || t[kind] !== tiers[i - 1][kind]))

  return (
    <div className="tape">
      <div className="tape__inner">
        <div className="tape__mark-row">
          <output className="tape__mark" htmlFor={id} style={place(value)}>{pupils}</output>
        </div>
        <div className="tape__body">
          <div className="tape__scale" aria-hidden="true">
            {Array.from({ length: LENGTH }, (_, i) => i + 1).map(n => {
              const major = n === 1 || n % 5 === 0
              return (
                <span key={n} className={major ? 'tape__tick tape__tick--major' : 'tape__tick'} style={place(n)}>
                  {major && n}
                </span>
              )
            })}
          </div>
          {steps.map((t, i) => (
            <span key={t.from} className={i === 0 ? 'tape__price' : 'tape__price tape__price--step'} style={place(t.from)}>
              {i === 0 ? `по ${t[kind]} грн` : `від ${t.from} шт. по ${t[kind]} грн`}
            </span>
          ))}
          <input
            id={id}
            type="range"
            className="tape__range"
            min={1}
            max={LENGTH}
            value={Math.min(value, LENGTH)}
            aria-label="Кількість учнів"
            aria-valuetext={pupils}
            onChange={e => onChange(Number(e.target.value))}
          />
        </div>
      </div>
    </div>
  )
}
