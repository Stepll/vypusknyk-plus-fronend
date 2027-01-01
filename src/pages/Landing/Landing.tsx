import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { observer } from 'mobx-react-lite'
import { getProducts } from '../../api/products'
import type { PagedResponse, ProductResponse } from '../../api/types'
import Breadcrumbs from '../../components/ui/Breadcrumbs'
import LandingLinks from '../../components/ui/LandingLinks'
import Markdown from '../../components/ui/Markdown'
import ProductBlocks from '../../components/ui/ProductBlocks'
import { landingProductsPath, type Landing as LandingInfo } from '../../constants/landings'
import { initialData, rememberData } from '../../ssr/initialData'
import { useRootStore } from '../../stores/RootStore'
import { fillLanding } from '../../utils/landingText'
import '../InfoPage/InfoPage.css'
import './Landing.css'

/** A group of the catalogue with its own address and text, see constants/landings.ts */
const Landing = observer(function Landing({ landing }: { landing: LandingInfo }) {
  const { settings } = useRootStore()
  const path = landingProductsPath(landing)
  const [list, setList] = useState(() => initialData<PagedResponse<ProductResponse>>(path))
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let left = false
    getProducts(path)
      .then(res => { rememberData(path, res); if (!left) setList(res) })
      .catch(() => { if (!left) setFailed(true) })
    return () => { left = true }
  }, [path])

  const products = list?.items ?? []
  const fill = (text: string) => fillLanding(text, products, settings)

  return (
    <div className="page container landing">
      <Breadcrumbs path={[{ label: 'Головна', to: '/' }, { label: 'Каталог', to: '/catalog' }]} current={landing.name} />
      <h1 className="page-title page-title--large">{landing.heading}</h1>
      {(list || failed) && <p className="landing__lead">{fill(landing.lead)}</p>}

      <div className="landing__products" aria-busy={!list && !failed}>
        {products.length > 0 && <ProductBlocks products={products} />}
        {(failed && !list || list?.items.length === 0) && (
          <p>Товарів зараз не видно. <Link to="/catalog" className="main-link">Відкрити каталог</Link></p>
        )}
      </div>

      {(list || failed) && <div className="info-body landing__text"><Markdown>{fill(landing.text)}</Markdown></div>}
      <LandingLinks current={landing.slug} />
    </div>
  )
})

export default Landing
