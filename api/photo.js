import { Buffer } from 'node:buffer'
import sharp from 'sharp'
import { apiUrl, loadJson } from './_shop.js'

// Vercel Function behind /photo/<product id>/<file name>.jpg: the main photo of a product for Google Merchant Center.
// From 31.01.2027 Google takes only photos of 500×500 and more, and ribbons are long and narrow:
// they get white margins, nothing is cut off. The address comes from api/googleProducts.js

const MIN_SIDE = 500

export async function GET(request) {
  const params = new URL(request.url).searchParams
  const id = params.get('id') ?? ''
  if (!/^\d{1,18}$/.test(id)) return notFound()
  try {
    // The photo is found by the product, so the function cannot be used to load other addresses
    const { imageUrl } = await loadJson(`/products/${id}`)
    if (!imageUrl?.startsWith(`${apiUrl}/`) || !imageUrl.includes(`/${params.get('file')}.`)) return notFound()
    const photo = await fetch(imageUrl, { signal: AbortSignal.timeout(8000) })
    if (!photo.ok) throw new Error(`Photo ${imageUrl} failed: ${photo.status}`)

    const image = sharp(Buffer.from(await photo.arrayBuffer())).rotate().flatten({ background: '#fff' })
    const { data, info } = await image.toBuffer({ resolveWithObject: true })
    const x = Math.max(0, MIN_SIDE - info.width), y = Math.max(0, MIN_SIDE - info.height)
    const jpeg = await sharp(data)
      .extend({ left: x >> 1, right: x - (x >> 1), top: y >> 1, bottom: y - (y >> 1), background: '#fff' })
      .jpeg({ quality: 90 })
      .toBuffer()
    return new Response(jpeg, {
      headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'public, max-age=86400, s-maxage=31536000, immutable' },
    })
  } catch (error) {
    if (/failed: 404$/.test(error.message)) return notFound()
    console.error(error)
    return new Response('The photo is temporarily unavailable', { status: 503, headers: { 'Cache-Control': 'no-store' } })
  }
}

function notFound() {
  return new Response('Not found', { status: 404, headers: { 'Cache-Control': 'public, s-maxage=300' } })
}

export const HEAD = GET
