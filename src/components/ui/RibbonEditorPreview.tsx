import { useId, useRef, useState, useEffect, useCallback, type CSSProperties } from 'react'
import {
  RIBBON_COLORS,
  FONTS,
  RibbonColor,
  TextColor,
  ExtraTextColor,
  Font,
} from '../../constants/ribbonRules'
import {
  RIBBON_H, MAIN_FONT, SUB_FONT, EMBLEM_SCALE, EMBLEM_GAP, NAME_Y, MAIN_Y, MAIN_Y_WITH_NAME, BOTTOM_Y,
} from '../../constants/ribbonLayout'
import { GRADUATION_YEAR } from '../../constants/graduation'
import './RibbonEditorPreview.css'
import { cleanSvg } from '../../utils/cleanSvg'

// ─── Color utility ────────────────────────────────────────────────────────────

function darkenHex(hex: string, amount: number): string {
  const r = parseInt(hex.slice(1, 3), 16) / 255
  const g = parseInt(hex.slice(3, 5), 16) / 255
  const b = parseInt(hex.slice(5, 7), 16) / 255
  const max = Math.max(r, g, b), min = Math.min(r, g, b)
  let h = 0, s = 0
  const l = (max + min) / 2
  if (max !== min) {
    const d = max - min
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
    switch (max) {
      case r: h = ((g - b) / d + (g < b ? 6 : 0)) / 6; break
      case g: h = ((b - r) / d + 2) / 6; break
      case b: h = ((r - g) / d + 4) / 6; break
    }
  }
  const nL = Math.max(0, l - amount / 100)
  function hue2rgb(p: number, q: number, t: number) {
    if (t < 0) t += 1; if (t > 1) t -= 1
    if (t < 1 / 6) return p + (q - p) * 6 * t
    if (t < 1 / 2) return q
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6
    return p
  }
  let nr: number, ng: number, nb: number
  if (s === 0) { nr = ng = nb = nL } else {
    const q2 = nL < 0.5 ? nL * (1 + s) : nL + s - nL * s
    const p2 = 2 * nL - q2
    nr = hue2rgb(p2, q2, h + 1 / 3)
    ng = hue2rgb(p2, q2, h)
    nb = hue2rgb(p2, q2, h - 1 / 3)
  }
  const toH = (x: number) => Math.round(x * 255).toString(16).padStart(2, '0')
  return `#${toH(nr)}${toH(ng)}${toH(nb)}`
}

// ─── Lookups ──────────────────────────────────────────────────────────────────

const TEXT_HEX: Record<TextColor, string> = { white: '#e8e8e8', black: '#1a1a2e', gold: '#c9a84c' }
const EXTRA_HEX: Record<ExtraTextColor, string> = { white: '#e8e8e8', yellow: '#FFD700' }

function getRibbonHex(c: RibbonColor) { return RIBBON_COLORS.find(x => x.value === c)?.hex ?? '#dc2626' }
function getFontFamily(f: Font) { return FONTS.find(x => x.value === f)?.fontFamily ?? '"Times New Roman", serif' }

// ─── Dynamic emblem from URL ──────────────────────────────────────────────────

// Native emblem coordinate space (same as EmblemShape viewBox)
const EMB_NATIVE_W = 48
const EMB_NATIVE_H = 52

type SvgEntry = { inner: string; vbW: number; vbH: number }
const _svgCache = new Map<string, SvgEntry>()

function parseSvgViewBox(text: string): { vbW: number; vbH: number } {
  const vb = text.match(/viewBox=["']\s*[\d.]+\s+[\d.]+\s+([\d.]+)\s+([\d.]+)["']/)
  if (vb) return { vbW: parseFloat(vb[1]), vbH: parseFloat(vb[2]) }
  const w = text.match(/\bwidth=["']([\d.]+)["']/)
  const h = text.match(/\bheight=["']([\d.]+)["']/)
  if (w && h) return { vbW: parseFloat(w[1]), vbH: parseFloat(h[1]) }
  return { vbW: EMB_NATIVE_W, vbH: EMB_NATIVE_H }
}

interface EmblemFromUrlProps { url: string; color: string; opacity?: number }

function EmblemFromUrl({ url, color, opacity = 0.92 }: EmblemFromUrlProps) {
  const innerRef = useRef<SVGGElement>(null)

  useEffect(() => {
    if (!url) return

    const apply = ({ inner, vbW, vbH }: SvgEntry) => {
      const el = innerRef.current
      if (!el) return
      const scale = Math.min(EMB_NATIVE_W / vbW, EMB_NATIVE_H / vbH)
      const tx = (EMB_NATIVE_W - vbW * scale) / 2
      const ty = (EMB_NATIVE_H - vbH * scale) / 2
      el.setAttribute('transform', `translate(${tx},${ty}) scale(${scale})`)
      el.innerHTML = inner
    }

    const cached = _svgCache.get(url)
    if (cached) { apply(cached); return }

    fetch(url)
      .then(r => r.text())
      .then(text => {
        const inner = cleanSvg(text).match(/<svg[^>]*>([\s\S]*)<\/svg>/i)?.[1] ?? ''
        const entry = { inner, ...parseSvgViewBox(text) }
        _svgCache.set(url, entry)
        apply(entry)
      })
      .catch(() => {})
  }, [url])

  return (
    <g fill={color} fillOpacity={opacity}>
      <g ref={innerRef} />
    </g>
  )
}

// ─── Emblem shapes (native viewBox 0 0 48 52) ────────────────────────────────

export function EmblemShape({ k, color, opacity = 0.92 }: { k: number; color: string; opacity?: number }) {
  const p = { fill: color, fillOpacity: opacity }
  switch (k) {
    case 0: return (
      <g {...p}>
        <path d="M24 4C16 4 10 11 10 20v10l-4 6h36l-4-6V20C38 11 32 4 24 4z" />
        <circle cx="24" cy="42" r="4" />
        <path d="M20 4 Q24 1 28 4 Q24 6 20 4z" />
      </g>
    )
    case 1: return <path d="M24 3 L28 15H41L31 23L35 36L24 28L13 36L17 23L7 15H20Z" {...p} />
    case 2: return (
      <g {...p}>
        <rect x="8" y="4" width="32" height="38" rx="3" />
        <rect x="14" y="12" width="20" height="2.5" rx="1.2" fill="rgba(0,0,0,0.22)" fillOpacity={1} />
        <rect x="14" y="18" width="20" height="2.5" rx="1.2" fill="rgba(0,0,0,0.22)" fillOpacity={1} />
        <rect x="14" y="24" width="14" height="2.5" rx="1.2" fill="rgba(0,0,0,0.22)" fillOpacity={1} />
        <circle cx="33" cy="38" r="5" />
      </g>
    )
    case 3: return <path d="M24 43C24 43 4 30 4 17C4 11 9 7 14 7C18 7 22 9.5 24 13C26 9.5 30 7 34 7C39 7 44 11 44 17C44 30 24 43 24 43Z" {...p} />
    case 4: return (
      <g {...p}>
        <path d="M24 46 L20 30C17 26 17 16 20 10C21.5 7 26.5 7 28 10C31 16 31 26 28 30Z" />
        <path d="M19 10C18 6 21 2 24 2C27 2 30 6 29 10" fillOpacity={0.6} />
      </g>
    )
    case 5: return <path d="M24 3 L28 15H41L31 23L35 36L24 28L13 36L17 23L7 15H20Z" {...p} />
    default: return <path d="M24 3 L28 15H41L31 23L35 36L24 28L13 36L17 23L7 15H20Z" {...p} />
  }
}

/** One emblem as a button icon, takes the text colour of its parent */
export function EmblemIcon({ emblemKey, svgUrl }: { emblemKey: number; svgUrl?: string | null }) {
  return (
    <svg viewBox={`0 0 ${EMB_NATIVE_W} ${EMB_NATIVE_H}`} aria-hidden="true">
      {svgUrl
        ? <EmblemFromUrl url={svgUrl} color="currentColor" opacity={1} />
        : <EmblemShape k={emblemKey} color="currentColor" opacity={1} />}
      {!svgUrl && emblemKey === 5 && (
        <text x="24" y="51" textAnchor="middle" fontSize="16" fontWeight="700" fill="currentColor">3D</text>
      )}
    </svg>
  )
}

// ─── Constants ────────────────────────────────────────────────────────────────

const RY         = 6      // space above the ribbon
const VBH        = RIBBON_H + 18
const EMB_W      = EMB_NATIVE_W * EMBLEM_SCALE
const EMB_H      = EMB_NATIVE_H * EMBLEM_SCALE
const SIDE_PAD   = 50
const TIGHT_PAD  = 22     // side space when the ribbon is cropped to its inscription
const BASE_VBW   = 1000
const CHAR_W     = 0.52   // average width of a letter in the secondary inscriptions, in font sizes

// ─── Component ────────────────────────────────────────────────────────────────

export interface EmblemEntry { sortOrder: number; svgUrlLeft: string | null; svgUrlRight: string | null }

export interface RibbonEditorPreviewProps {
  mainText?:       string
  school?:         string
  className?:      string
  names?:          string[]
  color?:          RibbonColor
  /** A ribbon colour that the constructor does not have */
  fill?:           string
  textColor?:      TextColor
  extraTextColor?: ExtraTextColor
  font?:           Font
  fontFamily?:     string
  emblemKey?:      number
  emblems?:        EmblemEntry[]
  /** Crop the empty ends so the inscription is as large as the place allows. Always so on phones */
  tight?:          boolean
}

export default function RibbonEditorPreview({
  mainText       = `Випускник ${GRADUATION_YEAR}`,
  school,
  className: classNameProp,
  names,
  color          = 'blue-yellow',
  fill,
  textColor      = 'white',
  extraTextColor = 'white',
  font           = 'classic',
  fontFamily:    fontFamilyProp,
  emblemKey      = 0,
  emblems,
  tight          = false,
}: RibbonEditorPreviewProps) {
  const uid     = useId().replace(/:/g, '')
  const sheenId = `rep-sheen-${uid}`
  const byId    = `rep-by-${uid}`

  const mainTextRef = useRef<SVGTextElement>(null)
  const [measuredW, setMeasuredW] = useState(0)

  // ─── Cycling names ────────────────────────────────────────────────────
  const validNames = (names ?? []).filter(n => n.trim().length > 0)
  const [nameIdx, setNameIdx] = useState(0)

  useEffect(() => {
    setNameIdx(0)
    if (validNames.length <= 1) return
    const timer = setInterval(() => {
      setNameIdx(prev => (prev + 1) % validNames.length)
    }, 2000)
    return () => clearInterval(timer)
  }, [validNames.length])

  const currentName = validNames.length > 0 ? validNames[nameIdx % validNames.length].trim() : undefined

  // ─── Colors ───────────────────────────────────────────────────────────
  const isBlueYellow = !fill && color === 'blue-yellow'
  const ribbonHex  = fill ?? getRibbonHex(color)
  const shadowHex  = darkenHex(ribbonHex, 30)
  const textHex    = TEXT_HEX[textColor]
  const extraHex   = EXTRA_HEX[extraTextColor]
  const fontFamily = fontFamilyProp ?? getFontFamily(font)

  // ─── Measure text width ───────────────────────────────────────────────
  const measure = useCallback(() => {
    if (mainTextRef.current) {
      setMeasuredW(mainTextRef.current.getBBox().width)
    }
  }, [])

  useEffect(() => {
    measure()
    // A web font may arrive after the first draw
    document.fonts?.ready.then(measure)
  }, [mainText, fontFamily, measure])

  const emblemEntry    = emblems?.find(e => e.sortOrder === emblemKey)
  const emblemSvgLeft  = emblemEntry?.svgUrlLeft  ?? null
  const emblemSvgRight = emblemEntry?.svgUrlRight ?? null

  const is3D           = emblemKey === 5
  const hasRightEmblem = emblemSvgRight !== null || is3D
  const className      = classNameProp?.trim()
  const schoolName     = school?.trim()

  // ─── Layout ───────────────────────────────────────────────────────────
  const textW = measuredW > 0 ? measuredW : mainText.length * MAIN_FONT * 0.58
  const contentW = EMB_W + EMBLEM_GAP + textW + (hasRightEmblem ? EMBLEM_GAP + EMB_W : 0)
  const vbw = Math.max(BASE_VBW, contentW + SIDE_PAD * 2)
  const contentX = (vbw - contentW) / 2

  const embY      = RY + (RIBBON_H - EMB_H) / 2
  const textLeftX = contentX + EMB_W + EMBLEM_GAP
  const textCX    = textLeftX + textW / 2
  const embRightX = textLeftX + textW + EMBLEM_GAP

  // The name stands over the first word, the class under its beginning
  const nameX  = textLeftX + textW * 0.365
  const classX = textLeftX + textW * 0.14

  // The school takes the rest of the bottom line. A long one gets smaller, but never larger than the name
  const schoolStart = textW * (className ? 0.31 : 0.02)
  const schoolRoom  = textW - schoolStart
  const schoolFont  = schoolName ? Math.max(13, Math.min(SUB_FONT, schoolRoom / (schoolName.length * CHAR_W))) : SUB_FONT
  const schoolW     = (schoolName?.length ?? 0) * schoolFont * CHAR_W
  const schoolX     = textLeftX + Math.max(textW * 0.55, schoolStart + schoolW / 2)

  const secondary = {
    textAnchor: 'middle',
    fontSize: SUB_FONT,
    fontFamily,
    fontStyle: 'italic',
    fill: extraHex,
  } as const

  const ratios = {
    '--ribbon-full': vbw / VBH,
    '--ribbon-tight': (contentW + TIGHT_PAD * 2) / VBH,
  } as CSSProperties

  return (
    <div className={`ribbon-editor-wrap ${tight ? 'ribbon-editor-wrap--tight' : ''}`} style={ratios}>
      <svg
        viewBox={`0 0 ${vbw} ${VBH}`}
        preserveAspectRatio="xMidYMid slice"
        role="img"
        aria-label={['Стрічка', mainText, currentName, className, schoolName].filter(Boolean).join(', ')}
      >
        <defs>
          {/* Satin: light along the top edge, shade along the bottom one */}
          <linearGradient id={sheenId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0"    stopColor="#ffffff" stopOpacity="0.28" />
            <stop offset="0.4"  stopColor="#ffffff" stopOpacity="0" />
            <stop offset="0.62" stopColor="#ffffff" stopOpacity="0.08" />
            <stop offset="1"    stopColor="#000000" stopOpacity="0.16" />
          </linearGradient>
          {isBlueYellow && (
            <linearGradient id={byId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="50%" stopColor="#1a56a0" />
              <stop offset="50%" stopColor="#FFD500" />
            </linearGradient>
          )}
        </defs>

        <rect x="0" y={RY + 8} width={vbw} height={RIBBON_H} fill={shadowHex} opacity="0.28" />
        <rect
          x="0" y={RY} width={vbw} height={RIBBON_H}
          fill={isBlueYellow ? `url(#${byId})` : ribbonHex}
          style={{ transition: 'fill 0.25s ease' }}
        />
        <rect x="0" y={RY} width={vbw} height={RIBBON_H} fill={`url(#${sheenId})`} />

        <g transform={`translate(${contentX}, ${embY}) scale(${EMBLEM_SCALE})`}>
          {emblemSvgLeft
            ? <EmblemFromUrl url={emblemSvgLeft} color={textHex} />
            : <EmblemShape k={emblemKey} color={textHex} />}
        </g>

        {/* Right emblem is a mirror of the left one */}
        {hasRightEmblem && (
          <g
            transform={`translate(${embRightX + EMB_W}, ${embY}) scale(${-EMBLEM_SCALE}, ${EMBLEM_SCALE})`}
            opacity="0.78"
          >
            {emblemSvgRight
              ? <EmblemFromUrl url={emblemSvgRight} color={textHex} />
              : <EmblemShape k={emblemKey} color={textHex} />}
          </g>
        )}

        {currentName && (
          <text
            {...secondary}
            x={nameX} y={RY + NAME_Y}
            className={validNames.length > 1 ? 'ribbon-editor-name' : undefined}
          >
            {currentName}
          </text>
        )}

        <text
          ref={mainTextRef}
          x={textCX} y={RY + (currentName ? MAIN_Y_WITH_NAME : MAIN_Y)}
          textAnchor="middle"
          fontSize={MAIN_FONT}
          fontFamily={fontFamily}
          fontStyle="italic"
          fontWeight="700"
          fill={textHex}
          style={{ transition: 'fill 0.2s ease' }}
        >
          {mainText}
        </text>

        {className && <text {...secondary} x={classX} y={RY + BOTTOM_Y}>{className}</text>}
        {schoolName && (
          <text {...secondary} fontSize={schoolFont} x={schoolX} y={RY + BOTTOM_Y}>{schoolName}</text>
        )}
      </svg>
    </div>
  )
}
