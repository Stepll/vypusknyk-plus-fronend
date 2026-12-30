import { Link } from 'react-router-dom'
import type { ProductVariant } from '../../api/types'
import { fabricSample } from '../../constants/fabric'
import './VariantPicker.css'

const COLOR = 'Колір'
/** More buttons than this would push the cart off the screen, so small photos take their place */
const MANY = 10

/** «На вибір: синя або біла» is too long for a button, and one product may carry either of two inscriptions */
const short = (value: string) => value.split(':')[0].replace(/ \/ /g, ' або ')

/**
 * Links to the same thing with another inscription or colour. Every variant is a page of its own.
 * A row offers only what exists with the rows above it, so a click never changes what was chosen earlier.
 */
export default function VariantPicker({ id, variants }: { id: number; variants: ProductVariant[] }) {
  const current = variants.find(v => v.id === id)
  if (!current) return null
  const names = Object.keys(current.values)

  const rows = names.map((name, i) => {
    const fitting = variants.filter(v => names.slice(0, i).every(n => v.values[n] === current.values[n]))
    // Of the rows below, the upper ones matter more: the colour stays rather than the emblem
    const kept = (v: ProductVariant) => names.slice(i + 1).reduce((sum, n) => sum * 2 + (v.values[n] === current.values[n] ? 1 : 0), 0)
    const options = [...new Set(fitting.map(v => v.values[name]))].map(value => ({
      value,
      active: value === current.values[name],
      to: fitting.filter(v => v.values[name] === value).reduce((best, v) => (kept(v) > kept(best) ? v : best)),
    }))
    return { name, options, pictured: name !== COLOR && options.length > MANY && options.every(o => o.to.imageUrl) }
  }).filter(row => row.options.length > 1)
  if (rows.length === 0) return null

  return (
    <div className="variants">
      {rows.map(({ name, options, pictured }) => (
        <div key={name} role="group" aria-label={name}>
          <p className="variants__name">{name}: <b>{current.values[name].replace(/ \/ /g, ' або ')}</b></p>
          <ul className={pictured ? 'variants__photos' : undefined}>
            {options.map(({ value, active, to }) => {
              const out = to.availability === 'out_of_stock'
              return (
                <li key={value}>
                  <Link
                    to={`/catalog/${active ? id : to.id}`}
                    className={`variants__choice${out ? ' variants__choice--out' : ''}`}
                    aria-current={active || undefined}
                    title={out ? 'Немає в наявності' : pictured ? value : undefined}
                    state={{ variant: true }}
                  >
                    {name === COLOR && to.color && <span style={{ background: fabricSample(to.color) }} />}
                    {pictured ? <img src={to.imageUrl} alt={value} loading="lazy" /> : short(value)}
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
