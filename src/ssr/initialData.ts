declare global {
  interface Window {
    __INITIAL_DATA__?: Record<string, unknown>
  }
}

// API answers by path that the server used to render the page (see src/entry-server.tsx).
// The first render in the browser starts from them, then every page loads fresh data as usual
let answers: Record<string, unknown> =
  typeof window === 'undefined' ? {} : window.__INITIAL_DATA__ ?? {}

export function setInitialData(next: Record<string, unknown>) {
  answers = next
}

export function initialData<T>(path: string): T | undefined {
  return answers[path] as T | undefined
}
