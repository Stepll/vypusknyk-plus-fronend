const SEEN_KEY = 'visit'
const CHANNEL_KEY = 'channel'
const STEP_KEY = 'visit_step'
const CLICK_KEY = 'ad_click'
const REMEMBER_MS = 30 * 24 * 60 * 60 * 1000

// The same names as in VisitChannel of the backend. Checked from top to bottom: gemini.google.com is not a Google search
const CHANNELS: [name: string, address: RegExp][] = [
  ['chatgpt', /(^|\.)(chatgpt|openai)(\.com)?$/],
  ['claude', /(^|\.)claude(\.ai|\.com)?$/],
  ['perplexity', /(^|\.)perplexity(\.ai)?$/],
  ['gemini', /(^|\.)gemini(\.google\.com)?$/],
  ['copilot', /(^|\.)copilot(\.microsoft\.com|\.com)?$/],
  ['other', /^(mail|accounts|docs|drive|classroom)\.google\.com$|^com\.google\.android\.gm$/],
  ['google', /^google$|(^|\.)google\.[a-z.]+$|googlequicksearchbox$/],
  ['bing', /(^|\.)bing(\.com)?$/],
  ['facebook', /(^|\.)(facebook|messenger|fb)(\.com)?$/],
  ['instagram', /(^|\.)(instagram|ig)(\.com)?$/],
  ['telegram', /(^|\.)(t\.me|telegram)(\.org|\.me)?$|^org\.telegram\./],
  ['viber', /(^|\.)viber(\.com)?$/],
  ['tiktok', /(^|\.)tiktok(\.com)?$/],
]

/** The click on a Google ad, "gclid=...": Google adds it to the address itself. gbraid and wbraid come from some iPhones. */
export function adClickOf(search: string): string | undefined {
  const params = new URLSearchParams(search)
  for (const name of ['gclid', 'gbraid', 'wbraid']) {
    const id = params.get(name)
    if (id && /^[\w-]{10,250}$/.test(id)) return `${name}=${id}`
  }
}

function send(what: 'visit' | 'steps', body: object) {
  fetch(`${import.meta.env.VITE_API_URL ?? ''}/api/v1/metrics/${what}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), keepalive: true,
  }).catch(() => {})
}

function hostOf(address: string): string {
  try { return new URL(address).hostname.toLowerCase() } catch { return '' }
}

/** Where the visitor came from. A tag in the link says it more exactly than the browser does. */
export function channelOf(search: string, referrer: string, ownHost: string): string {
  if (adClickOf(search)) return 'google_ads'
  const tag = new URLSearchParams(search).get('utm_source')?.trim().toLowerCase()
  const from = tag || hostOf(referrer)
  if (!from || from === ownHost) return 'direct'
  return CHANNELS.find(([, address]) => address.test(from))?.[0] ?? 'other'
}

/**
 * Tells the shop that a visit has started: one word, no address, no page and no visitor id.
 * The word stays in the browser for 30 days, so that an order made later still shows what brought the buyer.
 */
export function countVisit() {
  // The page of a draft is opened from the chat where the order was collected, that is not a new visit
  if (navigator.webdriver || /bot|crawl|spider|preview/i.test(navigator.userAgent) || location.pathname.startsWith('/draft/')) return
  try {
    const channel = channelOf(location.search, document.referrer, location.hostname)
    const click = adClickOf(location.search)
    if (click) localStorage.setItem(CLICK_KEY, JSON.stringify({ click, at: Date.now() }))
    // Opening pages and reloading them within one tab is the same visit; coming again from another site is a new one
    const seen = sessionStorage.getItem(SEEN_KEY)
    if (seen && (channel === 'direct' || channel === seen)) return
    sessionStorage.setItem(SEEN_KEY, channel)
    if (channel !== 'direct') localStorage.setItem(CHANNEL_KEY, JSON.stringify({ channel, at: Date.now() }))

    sessionStorage.removeItem(STEP_KEY)
    send('visit', { channel })
  } catch { /* storage is closed in this browser: the shop works without statistics */ }
}

/** The way to an order. The same names as in VisitStep of the backend */
const STEPS = ['product', 'cart', 'checkout', 'order'] as const

/**
 * Tells the shop how far the visit has gone: one word, each only once in a visit. The steps before it are counted too,
 * so that a buyer who comes back to yesterday's cart does not make more checkouts than carts.
 */
export function countStep(step: typeof STEPS[number]) {
  try {
    if (!sessionStorage.getItem(SEEN_KEY)) return // not counted as a visit
    const done = Number(sessionStorage.getItem(STEP_KEY) ?? 0)
    const now = STEPS.indexOf(step) + 1
    if (now <= done) return
    sessionStorage.setItem(STEP_KEY, String(now))
    send('steps', { steps: STEPS.slice(done, now) })
  } catch { /* the shop works without statistics */ }
}

/** The last click on an ad, for the order. Kept apart from the channel: people often click an ad and come back later from a search. */
export function orderAdClick(): string | undefined {
  try {
    const { click, at } = JSON.parse(localStorage.getItem(CLICK_KEY) ?? '{}')
    return typeof click === 'string' && Date.now() - at < REMEMBER_MS ? click : undefined
  } catch {
    return undefined
  }
}

/** What to write in the order. */
export function orderChannel(): string {
  try {
    const { channel, at } = JSON.parse(localStorage.getItem(CHANNEL_KEY) ?? '{}')
    return typeof channel === 'string' && Date.now() - at < REMEMBER_MS ? channel : 'direct'
  } catch {
    return 'direct'
  }
}
