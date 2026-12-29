import process from 'node:process'

// Shared by the functions in this folder. Vercel does not publish files that start with "_"

export const siteUrl = `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL || 'vypusk.com.ua'}`
export const apiUrl = process.env.VITE_API_URL || 'https://api.vypusk.com.ua'

const PAGE_SIZE = 200 // the most the API returns at once

export async function loadJson(path) {
  const res = await fetch(`${apiUrl}/api/v1${path}`, { signal: AbortSignal.timeout(8000) })
  if (!res.ok) throw new Error(`Request ${path} failed: ${res.status}`)
  return res.json()
}

/** All products of the catalogue, by id */
export async function loadProducts() {
  const products = new Map()
  for (let page = 1, pages = 1; page <= pages; page++) {
    const { items, total } = await loadJson(`/products?page=${page}&pageSize=${PAGE_SIZE}`)
    items.forEach(item => products.set(item.id, item))
    pages = Math.ceil(total / PAGE_SIZE)
  }
  return [...products.values()].sort((a, b) => a.id - b.id)
}
