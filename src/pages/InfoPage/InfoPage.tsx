import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { observer } from 'mobx-react-lite'
import ReactMarkdown, { type Components } from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { getInfoPage, infoPagePath, type InfoPageData } from '../../api/info-pages'
import { initialData } from '../../ssr/initialData'
import { usePageMeta } from '../../hooks/usePageMeta'
import { useRootStore } from '../../stores/RootStore'
import { fillTerms } from '../../utils/shopTerms'
import './InfoPage.css'

const MARKDOWN: Components = {
  a: ({ href = '', children }) =>
    href.startsWith('/') ? <Link to={href}>{children}</Link> : <a href={href}>{children}</a>,
}

const InfoPage = observer(function InfoPage() {
  const { settings } = useRootStore()
  const { pathname } = useLocation()
  const slug = pathname.split('/').filter(Boolean).pop() ?? ''
  const [page, setPage] = useState(() => initialData<InfoPageData>(infoPagePath(slug)) ?? null)
  const [loading, setLoading] = useState(!page)
  const [error, setError] = useState(false)
  usePageMeta(page?.slug === slug ? page.title : undefined)

  useEffect(() => {
    if (!slug) return
    const known = initialData<InfoPageData>(infoPagePath(slug))
    if (known) setPage(known)
    setLoading(!known)
    setError(false)
    getInfoPage(slug)
      .then(setPage)
      .catch(() => setError(true))
      .finally(() => setLoading(false))
  }, [slug])

  if (loading) return <div className="page container" aria-busy="true" />

  if (error || !page) {
    return (
      <div className="page container">
        <h1 className="page-title page-title--large">Сторінку не знайдено</h1>
        <Link to="/" className="main-link">На головну</Link>
      </div>
    )
  }

  return (
    <div className="page container">
      <h1 className="page-title page-title--large">{page.title}</h1>
      {page.updatedAt && <p className="info-updated">Оновлено {new Date(page.updatedAt).toLocaleDateString('uk-UA')}</p>}
      <div className="info-body">
        <ReactMarkdown remarkPlugins={[remarkGfm]} components={MARKDOWN}>{fillTerms(page.content, settings)}</ReactMarkdown>
      </div>
    </div>
  )
})

export default InfoPage
