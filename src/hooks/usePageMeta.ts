import { useEffect, useLayoutEffect } from 'react'
import { PAGE_META, fullMeta, type PageMeta } from '../constants/pageMeta'
import { catalogHead } from '../utils/catalogQuery'

function setContent(selector: string, value: string) {
  document.querySelector(`meta[${selector}]`)?.setAttribute('content', value)
}

function apply(meta: PageMeta) {
  const { title: fullTitle, description: text } = fullMeta(meta)
  document.title = fullTitle
  setContent('name="description"', text)
  setContent('property="og:title"', fullTitle)
  setContent('property="og:description"', text)
}

/** Sets the title of the current route. The layout effect runs before usePageMeta of the page. */
export function useRouteMeta(pathname: string, search: string) {
  const path = pathname.replace(/\/+$/, '') || '/'
  // Parameters of the other pages do not change their title
  const list = path === '/catalog' ? search : ''

  useLayoutEffect(() => {
    const head = path === '/catalog' ? catalogHead(list) : undefined
    const dynamic = path.startsWith('/catalog/') ? { title: 'Товар' }
      : /^\/orders\/\d+\/repeat$/.test(path) ? { title: 'Замовити ще раз' }
      : path.startsWith('/orders/') ? { title: 'Замовлення' }
      : path.startsWith('/draft/') ? { title: 'Перевірка замовлення' }
      : { title: 'Сторінку не знайдено' }
    apply(head?.meta ?? PAGE_META[path] ?? dynamic)

    // Only pages rendered on the server have it
    const canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]')
    if (canonical) {
      canonical.href = new URL(head?.path ?? path, canonical.href).href
      setContent('property="og:url"', canonical.href)
    }
  }, [path, list])
}

/** Overrides the title once the data of the page has loaded. */
export function usePageMeta(title: string | undefined, description?: string) {
  useEffect(() => {
    if (title) apply({ title, description })
  }, [title, description])
}
