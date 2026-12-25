import { makeAutoObservable } from 'mobx'
import { initialData } from '../ssr/initialData'

export const settingsPath = '/api/v1/settings'

async function fetchPublicSettings(): Promise<Record<string, string>> {
  const base = import.meta.env.VITE_API_URL ?? ''
  const res = await fetch(`${base}${settingsPath}`)
  if (!res.ok) return {}
  return res.json()
}

class SettingsStore {
  settings: Record<string, string> = {}
  loaded = false

  constructor() {
    makeAutoObservable(this)
    const initial = initialData<Record<string, string>>(settingsPath)
    if (initial) this.apply(initial)
  }

  async load() {
    this.apply(await fetchPublicSettings())
  }

  apply(settings: Record<string, string>) {
    this.settings = settings
    this.loaded = true
  }

  get(key: string, fallback = ''): string {
    return this.settings[key] ?? fallback
  }

  getNumber(key: string, fallback: number): number {
    const v = this.settings[key]
    if (!v) return fallback
    const n = Number(v)
    return isNaN(n) ? fallback : n
  }

  getBool(key: string, fallback = true): boolean {
    const v = this.settings[key]
    if (v === undefined) return fallback
    return v === 'true'
  }
}

export default SettingsStore
