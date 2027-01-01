import process from 'node:process'

// Shared by the functions in this folder. Vercel does not publish files that start with "_"

export const siteUrl = `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL || 'vypusk.com.ua'}`
export const apiUrl = process.env.VITE_API_URL || 'https://api.vypusk.com.ua'

/** Groups of the catalogue with their own pages: address and name. The same as in src/constants/landings.ts */
export const LANDINGS = [
  ['/catalog/strichky-vypusknyk', 'Стрічки для випускників'],
  ['/catalog/strichky-9-klas', 'Стрічки для 9 класу'],
  ['/catalog/strichky-pochatkova-shkola', 'Стрічки для 4 класу'],
  ['/catalog/strichky-dytiachyi-sadok', 'Стрічки для дитячого садка'],
  ['/catalog/strichky-pershoklasnyk', 'Стрічки для першокласників'],
  ['/catalog/strichky-klasnyi-kerivnyk', 'Стрічки «Класний керівник»'],
  ['/catalog/strichky-pershyi-vchytel', 'Стрічки «Перший вчитель»'],
  ['/catalog/strichky-dlia-vchyteliv', 'Стрічки для вчителів'],
  ['/catalog/strichky-nahorodzhennia', 'Стрічки для нагородження'],
  ['/catalog/dzvonyky', 'Дзвоники на свято'],
  ['/catalog/znachky', 'Значки'],
  ['/catalog/butonierky', 'Бутоньєрки та брошки'],
]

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
