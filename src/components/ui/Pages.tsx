import { Link } from 'react-router-dom'
import './Pages.css'

/** The first page, the last one and those near the current one. null = a gap */
function pageNumbers(page: number, count: number): (number | null)[] {
  const near = [...new Set([1, page - 1, page, page + 1, count])].filter(n => n >= 1 && n <= count).sort((a, b) => a - b)
  return near.flatMap((n, i) => {
    const skipped = i > 0 ? n - near[i - 1] - 1 : 0
    return skipped === 0 ? [n] : [skipped === 1 ? n - 1 : null, n]
  })
}

/** Links to the other pages of a list */
export default function Pages({ page, count, linkTo }: { page: number; count: number; linkTo: (page: number) => string }) {
  if (count < 2) return null
  return (
    <nav className="pages" aria-label="Сторінки">
      {page > 1 && <Link className="pages__step" to={linkTo(page - 1)}>Попередня</Link>}
      <ul>
        {pageNumbers(page, count).map((n, i) => (
          <li key={n ?? `gap-${i}`}>
            {n === null
              ? <span>…</span>
              : <Link to={linkTo(n)} aria-label={`Сторінка ${n}`} aria-current={n === page ? 'page' : undefined}>{n}</Link>}
          </li>
        ))}
      </ul>
      {page < count && <Link className="pages__step" to={linkTo(page + 1)}>Наступна</Link>}
    </nav>
  )
}
