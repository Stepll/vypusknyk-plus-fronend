import { useEffect } from 'react'
import { PAGE_META, SITE_NAME, type PageMeta } from '../constants/pageMeta'

function setContent(selector: string, value: string) {
  document.querySelector(`meta[${selector}]`)?.setAttribute('content', value)
}

function apply({ title, description }: PageMeta) {
  const fullTitle = `${title} | ${SITE_NAME}`
  const text = description || PAGE_META['/'].description!
  document.title = fullTitle
  setContent('name="description"', text)
  setContent('property="og:title"', fullTitle)
  setContent('property="og:description"', text)
}

/** Sets the title of the current route. */
export function useRouteMeta(pathname: string) {
  useEffect(() => {
    const path = pathname.replace(/\/+$/, '') || '/'
    const dynamic = path.startsWith('/catalog/') ? { title: 'Товар' }
      : path.startsWith('/orders/') ? { title: 'Замовлення' }
      : { title: 'Сторінку не знайдено' }
    apply(PAGE_META[path] ?? dynamic)
  }, [pathname])
}

/** Overrides the title once the data of the page has loaded. */
export function usePageMeta(title: string | undefined, description?: string) {
  useEffect(() => {
    if (title) apply({ title, description })
  }, [title, description])
}
