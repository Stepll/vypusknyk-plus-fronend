// A data block, not a script: the Content-Security-Policy in vercel.json allows no inline scripts
export const INITIAL_DATA_ID = 'initial-data'

function readPage(): Record<string, unknown> {
  const text = typeof window === 'undefined' ? null : document.getElementById(INITIAL_DATA_ID)?.textContent
  return text ? JSON.parse(text) : {}
}

// API answers by path that the server used to render the page (see src/entry-server.tsx).
// The first render in the browser starts from them, then every page loads fresh data as usual
let answers: Record<string, unknown> = readPage()

export function setInitialData(next: Record<string, unknown>) {
  answers = next
}

export function initialData<T>(path: string): T | undefined {
  return answers[path] as T | undefined
}

/** Keeps an answer for the next visit of the page, so that it opens at once and "back" returns to the same place */
export function rememberData(path: string, answer: unknown) {
  answers[path] = answer
}
