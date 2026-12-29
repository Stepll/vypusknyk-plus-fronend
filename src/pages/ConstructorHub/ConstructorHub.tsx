import { useState, useEffect, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Button } from 'antd'
import Breadcrumbs from '../../components/ui/Breadcrumbs'
import PeakSeasonBanner from '../../components/ui/PeakSeasonBanner'
import { BadgeDrawing, CertificateDrawing } from '../../components/ui/ProductPicture'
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

function HubItem({ title, desc, to, children }: { title: string; desc: string; to: string; children: ReactNode }) {
  return (
    <li className="hub-item">
      <div className="hub-item__mat mat">{children}</div>
      <div className="hub-item__text">
        <h2>{title}</h2>
        <p>{desc}</p>
        <Link to={to}><Button type="primary" className="main-btn">Відкрити конструктор</Button></Link>
      </div>
    </li>
  )
}

export default function ConstructorHub() {
  const [cms, setCms] = useState(() => initialData<ConstructorsContent>(pageContentPath('constructors')) ?? DEFAULT)

  useEffect(() => {
    getPageContent<ConstructorsContent>('constructors').then(setCms).catch(() => {})
  }, [])

  return (
    <div className="page">
      <PeakSeasonBanner />
      <div className="container">
        <Breadcrumbs path={[{ label: 'Головна', to: '/' }]} current="Конструктори" />
        <h1 className="page-title page-title--large">{cms.hero.title}</h1>
        <p className="page-lead">{cms.hero.subtitle}</p>

        <ul className="hub-list">
          <HubItem title={cms.ribbon.title} desc={cms.ribbon.desc} to="/constructor/ribbon">
            <RibbonEditorPreview color="red" names={['Марія Іваненко']} className="11-А" school="Ліцей №42" tight />
          </HubItem>
          <HubItem
            title="Значок"
            desc="Завантажте фото, додайте написи по колу, верхній і нижній. Можна замовити іменні значки на весь клас."
            to="/constructor/badge"
          >
            <svg viewBox="0 0 400 260" role="img" aria-label="Значок, малюнок"><BadgeDrawing /></svg>
          </HubItem>
          <HubItem title={cms.cert.title} desc={cms.cert.desc} to="/constructor/certificate">
            <svg viewBox="0 0 400 260" role="img" aria-label="Грамота, малюнок">
              <CertificateDrawing title="Грамота" />
            </svg>
          </HubItem>
        </ul>
      </div>
    </div>
  )
}
