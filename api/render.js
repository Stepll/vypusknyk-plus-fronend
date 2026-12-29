import process from 'node:process'
import { readFile } from 'node:fs/promises'

// Vercel Function that sends public pages with their text already inside,
// for search engines, AI bots and messengers that do not run JavaScript

process.env.TZ = 'Europe/Kyiv' // dates in promotions and events

const template = await readFile(new URL('../dist-ssr/app.html', import.meta.url), 'utf8')

function respond(html, status, cacheControl) {
  return new Response(html, {
    status,
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': cacheControl },
  })
}

export async function GET(request) {
  // vercel.json passes the address of the page here
  const query = new URL(request.url).searchParams
  const path = query.get('path') ?? '/'
  query.delete('path')
  // Only these two pages depend on their parameters
  const search = path === '/order' ? `?${new URLSearchParams({ items: query.getAll('items').join(',') })}`
    : path === '/catalog' ? `?${query}`
    : ''
  try {
    const { render } = await import('../dist-ssr/entry-server.js')
    const { html, status } = await render(path, template, search)
    return respond(html, status, status === 200
      ? 'public, max-age=0, s-maxage=600, stale-while-revalidate=3600'
      : 'no-store')
  } catch (error) {
    // The page still works: the browser builds it as before
    console.error(path, error)
    return respond(template, 200, 'no-store')
  }
}

// Link checkers and some bots ask for the headers only
export const HEAD = GET
