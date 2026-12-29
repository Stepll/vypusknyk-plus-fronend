import { useEffect, useRef, useState } from 'react'

interface CountUpProps {
  to: number
  duration?: number
  suffix?: string
}

export default function CountUp({ to, duration = 1500, suffix = '' }: CountUpProps) {
  const [value, setValue] = useState(typeof window === 'undefined' ? to : 0) // the server sends the final number
  const ref = useRef<HTMLSpanElement>(null)
  const isYear = !suffix && to >= 1900 && to <= 2100 // «2003», not «2 003»

  useEffect(() => {
    let frame = 0
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      observer.disconnect()

      const startTime = performance.now()
      const tick = (now: number) => {
        const progress = Math.min((now - startTime) / duration, 1)
        // ease out cubic
        setValue(Math.round((1 - Math.pow(1 - progress, 3)) * to))
        if (progress < 1) frame = requestAnimationFrame(tick)
      }
      frame = requestAnimationFrame(tick)
    }, { threshold: 0.5 })

    observer.observe(ref.current!)
    return () => { observer.disconnect(); cancelAnimationFrame(frame) }
  }, [to, duration])

  return (
    <span ref={ref}>
      {isYear ? value : value.toLocaleString('uk-UA')}
      {suffix}
    </span>
  )
}
