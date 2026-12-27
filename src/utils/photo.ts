const TYPES = ['image/jpeg', 'image/png', 'image/webp']
const KEEP_AS_IS = 1_000_000
// Enough to print the largest badge at 600 dpi with room for zooming in
const MAX_SIDE = 2000

const readFile = (file: File) => new Promise<string>((resolve, reject) => {
  const reader = new FileReader()
  reader.onload = () => resolve(reader.result as string)
  reader.onerror = () => reject(reader.error)
  reader.readAsDataURL(file)
})

/**
 * The photo as a data URL. A phone photo of 5-10 MB does not fit into the cart kept by the browser
 * and takes long to send, so large ones are made smaller.
 */
export async function preparePhoto(file: File): Promise<string> {
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.src = url
    // Fails for anything that is not a picture, and for HEIC outside Safari
    await img.decode()
    if (file.size <= KEEP_AS_IS && TYPES.includes(file.type)) return await readFile(file)

    const scale = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale))
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale))
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('No canvas')
    // JPEG has no transparency, black would show instead
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
    return canvas.toDataURL('image/jpeg', 0.9)
  } finally {
    URL.revokeObjectURL(url)
  }
}
