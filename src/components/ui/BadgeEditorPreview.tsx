import { useEffect, useRef, useCallback } from 'react'
import type { BadgePhotoTransform } from '../../constants/badgeData'

const CANVAS_SIZE = 320
const CX = CANVAS_SIZE / 2
const CY = CANVAS_SIZE / 2
const BADGE_RADIUS = 148

function drawArcText(
  ctx: CanvasRenderingContext2D,
  text: string,
  pos: 'top' | 'bottom',
  fontSize: number,
  fontFamily: string,
  textColor: string,
) {
  // Text sits just inside the badge edge
  const r = BADGE_RADIUS - fontSize / 2 - 4

  ctx.save()
  ctx.font = `bold ${fontSize}px ${fontFamily}`
  ctx.fillStyle = textColor
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'

  const chars = text.split('')
  let totalWidth = 0
  chars.forEach(ch => { totalWidth += ctx.measureText(ch).width })
  const totalAngle = totalWidth / r

  ctx.translate(CX, CY)

  if (pos === 'top') {
    // Clockwise at top — rotate(θ)+translate(0,-r): θ=0 → top (12 o'clock)
    let angle = -totalAngle / 2
    for (const ch of chars) {
      const ca = ctx.measureText(ch).width / r
      angle += ca / 2
      ctx.save()
      ctx.rotate(angle)
      ctx.translate(0, -r)
      ctx.fillText(ch, 0, 0)
      ctx.restore()
      angle += ca / 2
    }
  } else {
    // Counter-clockwise at bottom — θ=π → bottom (6 o'clock)
    // Decreasing angle = counter-clockwise = left-to-right when reading from outside
    let angle = Math.PI + totalAngle / 2
    for (const ch of chars) {
      const ca = ctx.measureText(ch).width / r
      angle -= ca / 2
      ctx.save()
      ctx.rotate(angle)
      ctx.translate(0, -r)
      ctx.rotate(Math.PI)
      ctx.fillText(ch, 0, 0)
      ctx.restore()
      angle -= ca / 2
    }
  }

  ctx.restore()
}

interface Point { x: number; y: number }

const MIN_SCALE = 0.3
const MAX_SCALE = 8

const clampScale = (scale: number) => Math.max(MIN_SCALE, Math.min(MAX_SCALE, scale))

function centreOf(points: Point[]): Point {
  return {
    x: points.reduce((sum, p) => sum + p.x, 0) / points.length,
    y: points.reduce((sum, p) => sum + p.y, 0) / points.length,
  }
}

/** Distance between two fingers, 0 for one */
function spreadOf([a, b]: Point[]): number {
  return b ? Math.hypot(a.x - b.x, a.y - b.y) : 0
}

interface Props {
  photoUrl: string | null
  photoTransform: BadgePhotoTransform
  topText: string
  bottomText: string
  textColor: string
  fontSize: number
  fontFamily: string
  onTransformChange: (t: BadgePhotoTransform) => void
  previewName: string
  namePosition: 'top' | 'bottom'
}

export default function BadgeEditorPreview({
  photoUrl,
  photoTransform,
  topText,
  bottomText,
  textColor,
  fontSize,
  fontFamily,
  onTransformChange,
  previewName,
  namePosition,
}: Props) {
  const canvasRef     = useRef<HTMLCanvasElement>(null)
  const imgRef        = useRef<HTMLImageElement | null>(null)
  const pointersRef   = useRef(new Map<number, Point>())
  const gestureRef    = useRef<{ from: BadgePhotoTransform; centre: Point; spread: number } | null>(null)
  const drawRef       = useRef<(() => void) | null>(null)
  const transformRef  = useRef(photoTransform)
  const photoUrlRef   = useRef(photoUrl)

  // Keep refs in sync so wheel handler always has fresh values
  useEffect(() => { transformRef.current  = photoTransform }, [photoTransform])
  useEffect(() => { photoUrlRef.current   = photoUrl },       [photoUrl])

  const draw = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    ctx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE)

    // 1. Background circle
    ctx.save()
    ctx.beginPath()
    ctx.arc(CX, CY, BADGE_RADIUS, 0, Math.PI * 2)
    ctx.fillStyle = '#f0f0f0'
    ctx.fill()
    ctx.restore()

    // 2. Photo clipped to circle
    if (imgRef.current) {
      const img = imgRef.current
      const { scale, x, y, rotation } = photoTransform

      ctx.save()
      ctx.beginPath()
      ctx.arc(CX, CY, BADGE_RADIUS, 0, Math.PI * 2)
      ctx.clip()

      const fitScale =
        Math.max(
          (BADGE_RADIUS * 2) / img.naturalWidth,
          (BADGE_RADIUS * 2) / img.naturalHeight,
        ) * scale

      ctx.translate(CX + x, CY + y)
      ctx.rotate((rotation * Math.PI) / 180)
      ctx.drawImage(
        img,
        (-img.naturalWidth  * fitScale) / 2,
        (-img.naturalHeight * fitScale) / 2,
        img.naturalWidth  * fitScale,
        img.naturalHeight * fitScale,
      )
      ctx.restore()
    } else {
      // Placeholder
      ctx.save()
      ctx.beginPath()
      ctx.arc(CX, CY, BADGE_RADIUS, 0, Math.PI * 2)
      ctx.clip()
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.font = '600 16px "Commissioner Variable", Arial'
      ctx.fillStyle = '#56607c'
      ctx.fillText('Завантажте фото', CX, CY)
      ctx.restore()
    }

    // 3. Badge boundary overlay
    ctx.save()
    ctx.beginPath()
    ctx.arc(CX, CY, BADGE_RADIUS - 1, 0, Math.PI * 2)
    ctx.strokeStyle = 'rgba(200, 32, 47, 0.6)'
    ctx.lineWidth = 2
    ctx.setLineDash([6, 5])
    ctx.stroke()
    ctx.restore()

    // 4. Arc texts
    const displayTop    = previewName && namePosition === 'top'    ? previewName : topText
    const displayBottom = previewName && namePosition === 'bottom' ? previewName : bottomText

    if (displayTop)    drawArcText(ctx, displayTop,    'top',    fontSize, fontFamily, textColor)
    if (displayBottom) drawArcText(ctx, displayBottom, 'bottom', fontSize, fontFamily, textColor)
  }, [photoTransform, topText, bottomText, textColor, fontSize, fontFamily, previewName, namePosition])

  useEffect(() => { drawRef.current = draw }, [draw])

  // Load image
  useEffect(() => {
    if (!photoUrl) {
      imgRef.current = null
      drawRef.current?.()
      return
    }
    const img = new Image()
    if (!photoUrl.startsWith('data:')) img.crossOrigin = 'anonymous'
    img.onload = () => { imgRef.current = img; drawRef.current?.() }
    img.src = photoUrl
  }, [photoUrl])

  // Redraw on state change
  useEffect(() => { draw() }, [draw])

  // Non-passive wheel listener to prevent page scroll on zoom
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    function onWheel(e: WheelEvent) {
      if (!photoUrlRef.current) return
      e.preventDefault()
      const delta = e.deltaY < 0 ? 0.1 : -0.1
      const t = transformRef.current
      onTransformChange({
        ...t,
        scale: clampScale(t.scale + delta),
      })
    }

    canvas.addEventListener('wheel', onWheel, { passive: false })
    return () => canvas.removeEventListener('wheel', onWheel)
  }, [onTransformChange])

  // ── One finger or the mouse moves the photo, two fingers also resize it ─────

  function restartGesture() {
    const points = [...pointersRef.current.values()].slice(0, 2)
    gestureRef.current = points.length
      ? { from: transformRef.current, centre: centreOf(points), spread: spreadOf(points) }
      : null
  }

  function handlePointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!photoUrl) return
    e.currentTarget.setPointerCapture(e.pointerId)
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    restartGesture()
  }

  function handlePointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    const gesture = gestureRef.current
    if (!gesture || !pointersRef.current.has(e.pointerId)) return
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY })

    const points = [...pointersRef.current.values()].slice(0, 2)
    const centre = centreOf(points)
    const pixel = CANVAS_SIZE / e.currentTarget.getBoundingClientRect().width
    onTransformChange({
      ...transformRef.current,
      x: gesture.from.x + (centre.x - gesture.centre.x) * pixel,
      y: gesture.from.y + (centre.y - gesture.centre.y) * pixel,
      scale: gesture.spread > 0
        ? clampScale(gesture.from.scale * spreadOf(points) / gesture.spread)
        : transformRef.current.scale,
    })
  }

  function handlePointerEnd(e: React.PointerEvent<HTMLCanvasElement>) {
    pointersRef.current.delete(e.pointerId)
    restartGesture()
  }

  return (
    <canvas
      ref={canvasRef}
      width={CANVAS_SIZE}
      height={CANVAS_SIZE}
      style={{
        display: 'block',
        maxWidth: '100%',
        borderRadius: '50%',
        cursor: photoUrl ? 'grab' : 'default',
        // With a photo the finger moves the photo, not the page
        touchAction: photoUrl ? 'none' : 'auto',
        boxShadow: '0 4px 24px rgba(0,0,0,0.13)',
        userSelect: 'none',
      }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
    />
  )
}
