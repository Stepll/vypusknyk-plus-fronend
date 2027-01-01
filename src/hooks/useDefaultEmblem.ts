import { useEffect, useState } from 'react'
import { getRibbonEmblems } from '../api/ribbon-emblems'
import { DEFAULT_EMBLEM } from '../constants/ribbonLayout'

/** One request for all ribbons of the site */
let loading: Promise<string | null> | undefined

const load = () => loading ??= getRibbonEmblems(true)
  .then(emblems => emblems.find(e => e.sortOrder === DEFAULT_EMBLEM)?.svgUrlLeft ?? null)
  .catch(() => {
    loading = undefined
    return null
  })

/** The file of the bell with flowers, for ribbons drawn without a design of their own. Null while it is loading */
export function useDefaultEmblem(needed = true) {
  const [url, setUrl] = useState<string | null>(null)

  useEffect(() => {
    if (needed) load().then(setUrl)
  }, [needed])

  return needed ? url : null
}
