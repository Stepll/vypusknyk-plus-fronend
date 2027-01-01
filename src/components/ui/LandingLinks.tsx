import { Link } from 'react-router-dom'
import { LANDINGS, landingPath } from '../../constants/landings'
import './LandingLinks.css'

/** The way to the groups of the catalogue, for buyers and for search engines */
export default function LandingLinks({ current }: { current?: string }) {
  return (
    <nav className="landing-links" aria-labelledby="landing-links">
      <h2 id="landing-links" className="page-title">{current ? 'Інші товари для свята' : 'Для кого шукаєте?'}</h2>
      <ul>
        {LANDINGS.filter(l => l.slug !== current).map(l => (
          <li key={l.slug}><Link to={landingPath(l)}>{l.name}</Link></li>
        ))}
      </ul>
    </nav>
  )
}
