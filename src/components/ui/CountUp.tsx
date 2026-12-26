import { useEffect, useRef, useState } from 'react'
import { useInView } from 'framer-motion'

interface CountUpProps {
  to: number
  duration?: number
  suffix?: string
}

export default function CountUp({ to, duration = 1500, suffix = '' }: CountUpProps) {
  const [value, setValue] = useState(typeof window === 'undefined' ? to : 0) // the server sends the final number
  const ref = useRef<HTMLSpanElement>(null)
  const isInView = useInView(ref, { once: true, amount: 0.5 })
  const started = useRef(false)
  const isYear = !suffix && to >= 1900 && to <= 2100 // «2003», not «2 003»

  useEffect(() => {
    if (!isInView || started.current) return
    started.current = true

    const startTime = performance.now()

    const tick = (now: number) => {
      const elapsed = now - startTime
      const progress = Math.min(elapsed / duration, 1)
      // ease out cubic
      const eased = 1 - Math.pow(1 - progress, 3)
      setValue(Math.round(eased * to))
      if (progress < 1) requestAnimationFrame(tick)
    }

    requestAnimationFrame(tick)
  }, [isInView, to, duration])

  return (
    <span ref={ref}>
      {isYear ? value : value.toLocaleString('uk-UA')}
      {suffix}
    </span>
  )
}
