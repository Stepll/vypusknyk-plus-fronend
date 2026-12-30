import { useCallback, useEffect, useRef } from 'react'
import './useHumanCheck.css'

// Public, it works only on the shop's own domains. The API checks the token with the secret one
const SITE_KEY = '0x4AAAAAAHJzgY0rvP_vSNi8'
const SCRIPT = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
const WAIT_MS = 30_000

interface Turnstile {
  render(box: HTMLElement, options: Record<string, unknown>): string
  reset(id: string): void
  remove(id: string): void
}

declare global {
  interface Window { turnstile?: Turnstile }
}

const onShop = () => /(^|\.)vypusk\.com\.ua$/.test(window.location.hostname)

let loading: Promise<Turnstile> | null = null

function loadTurnstile(): Promise<Turnstile> {
  loading ??= new Promise<Turnstile>((resolve, reject) => {
    const script = document.createElement('script')
    script.src = SCRIPT
    script.async = true
    script.onload = () => window.turnstile ? resolve(window.turnstile) : reject(new Error('Turnstile is missing'))
    script.onerror = () => { script.remove(); reject(new Error('Turnstile is blocked')) }
    document.head.append(script)
  }).catch(e => { loading = null; throw e })
  return loading
}

/**
 * Cloudflare's check that a person fills in the form. Usually it shows nothing, sometimes a checkbox.
 * Put `box` inside the form and send the result of `getToken` with the request: a token works once.
 * On other addresses (localhost) there is no check and the token is empty.
 */
export function useHumanCheck() {
  const place = useRef<HTMLDivElement>(null)
  const widget = useRef<string | null>(null)
  const token = useRef('')
  const broken = useRef(false)
  /** The checkbox is on the page: the person needs as long as they need */
  const asking = useRef(false)
  const waiting = useRef<((token: string) => void) | null>(null)

  const settle = useCallback((value: string) => {
    broken.current = !value
    asking.current = false
    if (waiting.current) { waiting.current(value); waiting.current = null } else token.current = value
  }, [])

  useEffect(() => {
    if (!onShop()) return
    let gone = false
    loadTurnstile().then(turnstile => {
      if (gone || !place.current) return
      widget.current = turnstile.render(place.current, {
        sitekey: SITE_KEY,
        language: 'uk',
        size: 'flexible',
        appearance: 'interaction-only',
        callback: settle,
        'before-interactive-callback': () => { asking.current = true },
        'expired-callback': () => { token.current = '' },
        'error-callback': () => { settle(''); return true },
      })
    }).catch(() => settle(''))
    return () => {
      gone = true
      if (widget.current) window.turnstile?.remove(widget.current)
      widget.current = null
      token.current = ''
      settle('')
    }
  }, [settle])

  const getToken = useCallback(async (): Promise<string> => {
    if (!onShop()) return ''
    let value = token.current
    token.current = ''
    // Without the check there is nothing to wait for: the API explains what to do
    if (!value && !broken.current) {
      value = await new Promise<string>(resolve => {
        const timer = setTimeout(() => {
          if (asking.current) return
          waiting.current = null
          resolve('')
        }, WAIT_MS)
        waiting.current = v => { clearTimeout(timer); resolve(v) }
      })
    }
    // The next attempt needs a new token
    if (widget.current) window.turnstile?.reset(widget.current)
    return value
  }, [])

  return { box: <div ref={place} className="human-check" />, getToken }
}
