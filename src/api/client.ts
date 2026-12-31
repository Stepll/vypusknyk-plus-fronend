import { getToken, setToken, getRefreshToken, setRefreshToken } from './token'

export { setToken, setRefreshToken } from './token'

const BASE_URL = import.meta.env.VITE_API_URL ?? ''

export class ApiError extends Error {
  constructor(message: string, readonly status: number) { super(message) }
}

let refreshing: Promise<boolean> | null = null

async function tryRefresh(): Promise<boolean> {
  const refreshToken = getRefreshToken()
  if (!refreshToken) return false
  try {
    const res = await fetch(`${BASE_URL}/api/v1/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    })
    if (!res.ok) return false
    const data = await res.json()
    setToken(data.token)
    setRefreshToken(data.refreshToken)
    return true
  } catch {
    return false
  }
}

// A refresh token works once, so parallel requests must share one refresh
function refreshOnce(): Promise<boolean> {
  refreshing ??= tryRefresh().finally(() => { refreshing = null })
  return refreshing
}

// Validation errors come as { errors: { field: [message] } }, the rest as { message }
function errorMessage(body: { message?: string; errors?: Record<string, string[]> } | null, res: Response): string {
  return body?.message ?? Object.values(body?.errors ?? {})[0]?.[0] ?? `Request failed: ${res.status} ${res.statusText}`
}

async function send(path: string, options?: RequestInit, extraHeaders?: Record<string, string>): Promise<Response> {
  // The browser itself writes the type of a form, with the boundary between its parts
  const headers: Record<string, string> = { ...(options?.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }), ...extraHeaders }

  const token = getToken()
  if (token) headers['Authorization'] = `Bearer ${token}`

  const res = await fetch(`${BASE_URL}${path}`, { headers, ...options })

  // Without a token a 401 is a failed login, not an expired session
  if (res.status === 401 && token) {
    const current = getToken()
    const refreshed = (current !== null && current !== token) || await refreshOnce()

    if (refreshed) {
      const newToken = getToken()
      if (newToken) headers['Authorization'] = `Bearer ${newToken}`
      const retry = await fetch(`${BASE_URL}${path}`, { headers, ...options })
      if (retry.ok) return retry
      const retryBody = await retry.json().catch(() => null)
      throw new ApiError(errorMessage(retryBody, retry), retry.status)
    }

    setToken(null)
    setRefreshToken(null)
    window.dispatchEvent(new Event('auth:session-expired'))
    throw new Error('Сесія закінчилась. Будь ласка, увійдіть знову.')
  }

  if (!res.ok) {
    const body = await res.json().catch(() => null)
    throw new ApiError(errorMessage(body, res), res.status)
  }

  return res
}

async function request<T>(path: string, options?: RequestInit, extraHeaders?: Record<string, string>): Promise<T> {
  const res = await send(path, options, extraHeaders)
  return res.status === 204 ? undefined as T : res.json() as Promise<T>
}

/** For the endpoints that need a token of `useHumanCheck` */
export const humanHeader = (token: string): Record<string, string> => token ? { 'X-Human-Check': token } : {}

export const api = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body: unknown, headers?: Record<string, string>) =>
    request<T>(path, { method: 'POST', body: JSON.stringify(body) }, headers),
  postForm: <T>(path: string, form: FormData) => request<T>(path, { method: 'POST', body: form }),
  getBlob: async (path: string) => (await send(path)).blob(),
  put: <T>(path: string, body: unknown) =>
    request<T>(path, { method: 'PUT', body: JSON.stringify(body) }),
  patch: <T>(path: string, body: unknown) =>
    request<T>(path, { method: 'PATCH', body: JSON.stringify(body) }),
  delete: <T>(path: string) => request<T>(path, { method: 'DELETE' }),
}
