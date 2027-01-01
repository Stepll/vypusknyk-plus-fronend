import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react'
import type { Product } from '../types/product'

const CHANGE_EVERY_MS = 8000

/** Cards begin at different moments, so they do not all change at once */
const firstChange = (id: number) => CHANGE_EVERY_MS - (id % 5) * 900

async function loadPhoto(url?: string) {
  if (!url) return
  const photo = new Image()
  photo.src = url
  await photo.decode()
}

/**
 * A card of the catalogue stands for all variants of a product and shows them in turn.
 * It waits while it is off the screen, under the mouse or has the focus, and does not change for those who asked for less motion.
 */
export function useVariantSlides(product: Product) {
  const slides = useMemo((): Product[] => [
    product,
    ...(product.variantPreviews ?? []).map(({ previewCrop, ...variant }) => ({ ...product, ...variant, previewCrop })),
  ], [product])
  const [{ now, before }, setSlide] = useState<{ now: number; before?: number }>({ now: 0 })
  const [held, setHeld] = useState(false)
  const [onScreen, setOnScreen] = useState(false)
  const ref = useRef<HTMLLIElement>(null)
  const several = slides.length > 1

  useEffect(() => {
    if (!several || !ref.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const observer = new IntersectionObserver(([entry]) => setOnScreen(entry.isIntersecting))
    observer.observe(ref.current)
    return () => observer.disconnect()
  }, [several])

  useEffect(() => {
    if (!several || !onScreen || held) return
    let stopped = false
    let timer: ReturnType<typeof setTimeout>
    let next = now
    const wait = (ms: number) => {
      timer = setTimeout(async () => {
        if (document.hidden) return wait(CHANGE_EVERY_MS)
        next = (next + 1) % slides.length
        // The photo comes first, so the card is never empty. One that fails is passed over
        const ready = next !== now && await loadPhoto(slides[next].imageUrl).then(() => true, () => false)
        if (stopped) return
        if (ready) setSlide({ now: next, before: now })
        else wait(CHANGE_EVERY_MS)
      }, ms)
    }
    wait(before === undefined ? firstChange(product.id) : CHANGE_EVERY_MS)
    return () => { stopped = true; clearTimeout(timer) }
  }, [several, onScreen, held, now, before, slides, product.id])

  return {
    shown: slides[now] ?? product,
    before: before === undefined ? undefined : slides[before],
    /** The card keeps a place for it, so the page does not jump */
    longestName: several ? slides.reduce((longest, { name }) => (name.length > longest.length ? name : longest), '') : undefined,
    card: {
      ref,
      // A finger leaves no hover behind
      onPointerEnter: (e: PointerEvent) => { if (e.pointerType === 'mouse') setHeld(true) },
      onPointerLeave: () => setHeld(false),
      onFocus: () => setHeld(true),
      onBlur: () => setHeld(false),
    },
  }
}
