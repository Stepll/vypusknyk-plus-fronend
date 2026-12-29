import CountUp from './CountUp'
import './Stats.css'

/** Numbers about the shop */
export default function Stats({ items }: { items: { value: number; suffix: string; label: string }[] }) {
  return (
    <dl className="stats">
      {items.map(({ value, suffix, label }) => (
        <div key={label}>
          <dd><CountUp to={value} suffix={suffix} /></dd>
          <dt>{label}</dt>
        </div>
      ))}
    </dl>
  )
}
