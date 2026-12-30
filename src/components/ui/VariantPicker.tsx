import { Link } from 'react-router-dom'
import type { ProductVariant } from '../../api/types'
import { fabricSample } from '../../constants/fabric'
import './VariantPicker.css'

const COLOR = 'Колір'

/** Links to the same thing with another inscription or colour. Every variant is a page of its own */
export default function VariantPicker({ id, variants }: { id: number; variants: ProductVariant[] }) {
  const current = variants.find(v => v.id === id)
  if (!current) return null
  const names = [...new Set(variants.flatMap(v => Object.keys(v.values)))]

  /** The variant with this value that keeps the most of the other choices */
  const nearest = (name: string, value: string) => {
    const kept = (v: ProductVariant) => names.filter(n => n !== name && v.values[n] === current.values[n]).length
    return variants.filter(v => v.values[name] === value).reduce((best, v) => (kept(v) > kept(best) ? v : best))
  }

  return (
    <div className="variants">
      {names.map(name => (
        <div key={name} role="group" aria-label={name}>
          <p className="variants__name">{name}: <b>{current.values[name]}</b></p>
          <ul>
            {[...new Set(variants.flatMap(v => v.values[name] ?? []))].map(value => {
              const active = value === current.values[name]
              const to = active ? current : nearest(name, value)
              const out = to.availability === 'out_of_stock'
              return (
                <li key={value}>
                  <Link
                    to={`/catalog/${to.id}`}
                    className={`variants__choice${out ? ' variants__choice--out' : ''}`}
                    aria-current={active || undefined}
                    title={out ? 'Немає в наявності' : undefined}
                    state={{ variant: true }}
                  >
                    {name === COLOR && to.color && <span style={{ background: fabricSample(to.color) }} />}
                    {value}
                  </Link>
                </li>
              )
            })}
          </ul>
        </div>
      ))}
    </div>
  )
}
