import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Button } from 'antd'
import PeakSeasonBanner from '../../components/ui/PeakSeasonBanner'
import RibbonEditorPreview from '../../components/ui/RibbonEditorPreview'
import { getPageContent, pageContentPath } from '../../api/page-content'
import { initialData } from '../../ssr/initialData'
import './ConstructorHub.css'

interface ConstructorsContent {
  hero: { title: string; subtitle: string }
  ribbon: { title: string; desc: string }
  medal: { title: string; desc: string }
  cert: { title: string; desc: string }
}

const DEFAULT: ConstructorsContent = {
  hero: { title: 'Конструктори', subtitle: 'Налаштуйте продукт під себе — побачте результат ще до замовлення' },
  ribbon: { title: 'Стрічка', desc: 'Оберіть колір, введіть імена, додайте емблему — і побачте результат у реальному часі.' },
  medal: { title: 'Медаль', desc: '' },
  cert: { title: 'Грамота', desc: 'Оберіть шаблон, введіть назву нагороди та дані — отримайте готовий макет для друку.' },
}

function RibbonIllustration() {
  return (
    <div className="hub-card__ribbon-preview">
      <RibbonEditorPreview color="red" names={['Марія Іваненко']} className="11-А" school="Ліцей №42" tight />
    </div>
  )
}


function BadgeIllustration() {
  return (
    <div className="hub-card__illustration hub-card__illustration--badge">
      <svg viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg">
        <circle cx="60" cy="60" r="50" fill="#cfdcee" />
        <circle cx="60" cy="60" r="50" fill="none" stroke="#1f3a93" strokeWidth="3" strokeDasharray="8 5" />
        <circle cx="60" cy="60" r="36" fill="#ffffff" />
        {/* Person silhouette */}
        <circle cx="60" cy="50" r="11" fill="#1f3a93" opacity="0.7" />
        <path d="M38 82 Q38 66 60 66 Q82 66 82 82" fill="#1f3a93" opacity="0.7" />
        {/* Top arc text dots */}
        <circle cx="27" cy="45" r="2.5" fill="#1f3a93" opacity="0.4" />
        <circle cx="33" cy="31" r="2.5" fill="#1f3a93" opacity="0.4" />
        <circle cx="45" cy="21" r="2.5" fill="#1f3a93" opacity="0.4" />
        <circle cx="60" cy="17" r="2.5" fill="#1f3a93" opacity="0.55" />
        <circle cx="75" cy="21" r="2.5" fill="#1f3a93" opacity="0.4" />
        <circle cx="87" cy="31" r="2.5" fill="#1f3a93" opacity="0.4" />
        <circle cx="93" cy="45" r="2.5" fill="#1f3a93" opacity="0.4" />
      </svg>
    </div>
  )
}

function CertIllustration() {
  return (
    <div className="hub-card__illustration hub-card__illustration--cert">
      <svg viewBox="0 0 100 130" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect x="8" y="8" width="84" height="114" rx="6" fill="#ffffff" stroke="#a9bddb" strokeWidth="2" />
        <rect x="16" y="20" width="68" height="6" rx="3" fill="#cfdcee" />
        <rect x="24" y="34" width="52" height="4" rx="2" fill="#cfdcee" />
        <rect x="28" y="44" width="44" height="4" rx="2" fill="#cfdcee" />
        <rect x="20" y="58" width="60" height="3" rx="1.5" fill="#a9bddb" />
        <rect x="20" y="66" width="60" height="3" rx="1.5" fill="#a9bddb" />
        <rect x="20" y="74" width="40" height="3" rx="1.5" fill="#a9bddb" />
        <circle cx="50" cy="98" r="10" fill="#cfdcee" />
        <path d="M44 98 L48 102 L56 94" stroke="#1f3a93" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>
  )
}

export default function ConstructorHub() {
  const [cms, setCms] = useState(() => initialData<ConstructorsContent>(pageContentPath('constructors')) ?? DEFAULT)

  useEffect(() => {
    getPageContent<ConstructorsContent>('constructors').then(setCms).catch(() => {})
  }, [])

  return (
    <div className="hub-page">
      <div className="hub-top-band">
        <div className="hub-container">
          <nav className="hub-breadcrumbs">
            <Link to="/" className="hub-breadcrumbs__link">Головна</Link>
            <span className="hub-breadcrumbs__sep">/</span>
            <span className="hub-breadcrumbs__current">Конструктори</span>
          </nav>
          <div className="hub-hero">
            <h1 className="hub-hero__title">{cms.hero.title}</h1>
            <p className="hub-hero__sub">{cms.hero.subtitle}</p>
          </div>
        </div>
      </div>
      <PeakSeasonBanner />

      <div className="hub-container">
        {/* Ribbon — full row */}
        <div className="hub-card hub-card--wide paper">
          <div className="hub-card--wide__inner">
            <RibbonIllustration />
            <div className="hub-card__body">
              <div className="hub-card__header">
                <h2 className="hub-card__title">{cms.ribbon.title}</h2>
              </div>
              <p className="hub-card__desc">{cms.ribbon.desc}</p>
              <Link to="/constructor/ribbon">
                <Button type="primary" className="hub-card__btn">Відкрити конструктор</Button>
              </Link>
            </div>
          </div>
        </div>

        {/* Badge — full row */}
        <div className="hub-card hub-card--wide paper">
          <div className="hub-card--wide__inner">
            <BadgeIllustration />
            <div className="hub-card__body">
              <div className="hub-card__header">
                <h2 className="hub-card__title">Значок</h2>
              </div>
              <p className="hub-card__desc">
                Завантажте фото, задайте написи по колу — верхній і нижній. Підтримка іменних значків для цілого класу.
              </p>
              <Link to="/constructor/badge">
                <Button type="primary" className="hub-card__btn">Відкрити конструктор</Button>
              </Link>
            </div>
          </div>
        </div>

        {/* Certificate — full row */}
        <div className="hub-card hub-card--wide paper">
          <div className="hub-card--wide__inner">
            <CertIllustration />
            <div className="hub-card__body">
              <div className="hub-card__header">
                <h2 className="hub-card__title">{cms.cert.title}</h2>
              </div>
              <p className="hub-card__desc">{cms.cert.desc}</p>
              <Link to="/constructor/certificate">
                <Button type="primary" className="hub-card__btn">Відкрити конструктор</Button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
