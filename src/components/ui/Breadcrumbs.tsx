import { Fragment } from 'react'
import { Link } from 'react-router-dom'
import './Breadcrumbs.css'

interface BreadcrumbsProps {
  /** Pages above this one */
  path: { label: string; to: string }[]
  current: string
}

export default function Breadcrumbs({ path, current }: BreadcrumbsProps) {
  return (
    <nav className="breadcrumbs" aria-label="Шлях">
      {path.map(({ label, to }) => (
        <Fragment key={to}>
          <Link to={to}>{label}</Link>
          <span aria-hidden="true">/</span>
        </Fragment>
      ))}
      <span aria-current="page">{current}</span>
    </nav>
  )
}
