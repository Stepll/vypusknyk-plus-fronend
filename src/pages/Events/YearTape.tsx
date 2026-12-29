import type { CSSProperties } from 'react'

const MONTHS = ['вересень', 'жовтень', 'листопад', 'грудень', 'січень', 'лютий', 'березень', 'квітень', 'травень', 'червень']

interface YearTapeProps {
  /** The school year goes from September of this year to the end of the next June */
  startYear: number
  today: Date
  dates: Date[]
}

/** The school year as a measuring tape: months, events and the present day */
export default function YearTape({ startYear, today, dates }: YearTapeProps) {
  // All months are equally long here, as the parts of a tape
  const place = (d: Date) => {
    const month = (d.getFullYear() - startYear) * 12 + d.getMonth() - 8
    const days = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()
    const at = (month + (d.getDate() - 1) / days) / MONTHS.length
    return { '--at': Math.min(Math.max(at, 0), 1) } as CSSProperties
  }

  return (
    <div className="year-tape" aria-hidden="true">
      <div className="container">
        <div className="year-tape__field">
          <span className="year-tape__today" style={place(today)}>Сьогодні</span>
          <div className="year-tape__body">
            {MONTHS.map((name, i) => (
              <span key={name} className="year-tape__month" style={{ '--at': i / MONTHS.length } as CSSProperties}>
                <span>{name.slice(0, 3)}<i>{name.slice(3)}</i></span>
              </span>
            ))}
            {dates.map((d, i) => <span key={i} className="year-tape__event" style={place(d)} />)}
          </div>
        </div>
      </div>
    </div>
  )
}
