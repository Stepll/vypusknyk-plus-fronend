import { useLayoutEffect } from 'react'
import { useLocation, useNavigationType } from 'react-router-dom'

/** A new page opens from its beginning. After "back" the browser returns to the place where the visitor was */
export function useScrollToTop(pathname: string) {
  const type = useNavigationType()
  // Another variant of the same product, see VariantPicker
  const stays = !!useLocation().state?.variant

  useLayoutEffect(() => {
    if (type !== 'POP' && !stays) window.scrollTo({ top: 0, behavior: 'instant' })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname])
}
