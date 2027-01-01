import { useId, useRef, useState, useEffect, useCallback, type CSSProperties } from 'react'
import {
  FONTS,
  RibbonColor,
  TextColor,
  ExtraTextColor,
  Font,
} from '../../constants/ribbonRules'
import {
  RIBBON_H, MAIN_FONT, SUB_FONT, EMBLEM_SCALE, EMBLEM_GAP, EMBLEM_FIELD, EMBLEM_3D, EMBLEM_3D_LEFT, EMBLEM_3D_RIGHT,
  NAME_Y, MAIN_Y, MAIN_Y_WITH_NAME, BOTTOM_Y,
} from '../../constants/ribbonLayout'
import { GRADUATION_YEAR } from '../../constants/graduation'
import { fabricHex, FLAG_YELLOW } from '../../constants/fabric'
import './RibbonEditorPreview.css'
import { cleanSvg } from '../../utils/cleanSvg'
import { useDefaultEmblem } from '../../hooks/useDefaultEmblem'

// ─── Lookups ──────────────────────────────────────────────────────────────────

const TEXT_HEX: Record<TextColor | ExtraTextColor, string> = {
  white: '#ffffff', black: '#23282d', gold: '#d6b765', yellow: '#f0cf55',
}
/** Keeps a light inscription readable where it crosses the yellow half */
const FLAG_OUTLINE = '#24457a'

function getFontFamily(f: Font) { return FONTS.find(x => x.value === f)?.fontFamily ?? '"Times New Roman", serif' }

// ─── Dynamic emblem from URL ──────────────────────────────────────────────────

type SvgEntry = { inner: string; vbW: number; vbH: number }
const _svgCache = new Map<string, SvgEntry>()

function parseSvgViewBox(text: string): { vbW: number; vbH: number } {
  const vb = text.match(/viewBox=["']\s*[\d.]+\s+[\d.]+\s+([\d.]+)\s+([\d.]+)["']/)
  if (vb) return { vbW: parseFloat(vb[1]), vbH: parseFloat(vb[2]) }
  const w = text.match(/\bwidth=["']([\d.]+)["']/)
  const h = text.match(/\bheight=["']([\d.]+)["']/)
  if (w && h) return { vbW: parseFloat(w[1]), vbH: parseFloat(h[1]) }
  return { vbW: EMBLEM_FIELD.w, vbH: EMBLEM_FIELD.h }
}

interface EmblemFromUrlProps { url: string; color: string; opacity?: number; field?: { w: number; h: number } }

const EMBLEM_OUTLINE = 4 / EMBLEM_SCALE

export function EmblemFromUrl({ url, color, opacity = 0.92, field = EMBLEM_FIELD }: EmblemFromUrlProps) {
  const innerRef = useRef<SVGGElement>(null)

  useEffect(() => {
    if (!url) return

    const apply = ({ inner, vbW, vbH }: SvgEntry) => {
      const el = innerRef.current
      if (!el) return
      const scale = Math.min(field.w / vbW, field.h / vbH)
      const tx = (field.w - vbW * scale) / 2
      const ty = (field.h - vbH * scale) / 2
      el.setAttribute('transform', `translate(${tx},${ty}) scale(${scale})`)
      // Seen only where the parent sets a stroke. Files have fields of their own size, the outline is the same for all
      el.setAttribute('stroke-width', String(EMBLEM_OUTLINE / scale))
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
  }, [url, field])

  return (
    <g fill={color} fillOpacity={opacity}>
      <g ref={innerRef} />
    </g>
  )
}

// ─── Emblem shapes (native viewBox 0 0 48 52) ────────────────────────────────
// They can no longer be chosen, ribbons made earlier have them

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
    // Its file is still loading
    default: return null
  }
}

/** One emblem as a button icon, takes the text colour of its parent */
export function EmblemIcon({ emblemKey, svgUrl }: { emblemKey: number; svgUrl?: string | null }) {
  return (
    <svg viewBox={`0 0 ${EMBLEM_FIELD.w} ${EMBLEM_FIELD.h}`} aria-hidden="true">
      {/* This one is white and gold, so it needs a piece of ribbon under it */}
      {emblemKey === EMBLEM_3D && <rect y="5" width="48" height="42" rx="3" fill={fabricHex('blue')} />}
      {svgUrl
        ? <EmblemFromUrl url={svgUrl} color="currentColor" opacity={1} />
        : <EmblemShape k={emblemKey} color="currentColor" opacity={1} />}
    </svg>
  )
}

// ─── Constants ────────────────────────────────────────────────────────────────

const SIDE_PAD   = 50
const TIGHT_PAD  = 22     // side space when the ribbon is cropped to its inscription
const CUT_VBW    = 1000   // enough for the inscription with some room
const FULL_VBW   = RIBBON_H * 10 // a whole ribbon is 100 cm long and 10 cm wide
const NOTCH      = 40     // depth of the cut at the end of a whole ribbon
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
  /** The bell with flowers when not given */
  emblemKey?:      number
  emblems?:        EmblemEntry[]
  /** Crop the empty ends so the inscription is as large as the place allows. Always so on phones */
  tight?:          boolean
  /** The whole ribbon with its notched end: 100 x 10 cm, for a place that is drawn to scale */
  whole?:          boolean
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
  emblemKey,
  emblems,
  tight          = false,
  whole          = false,
}: RibbonEditorPreviewProps) {
  const uid     = useId().replace(/:/g, '')
  const sheenId = `rep-sheen-${uid}`
  const raisedId = `rep-raised-${uid}`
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
  const ribbonHex  = fill ?? fabricHex(color)
  const textHex    = TEXT_HEX[textColor]
  const extraHex   = TEXT_HEX[extraTextColor]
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
    document.fonts?.addEventListener('loadingdone', measure)
    return () => document.fonts?.removeEventListener('loadingdone', measure)
  }, [mainText, fontFamily, measure])

  const emblemEntry    = emblems?.find(e => e.sortOrder === emblemKey)
  const defaultEmblem  = useDefaultEmblem(emblemKey === undefined)
  const emblemSvgLeft  = emblemEntry?.svgUrlLeft ?? defaultEmblem
  const emblemSvgRight = emblemEntry?.svgUrlRight ?? null

  const is3D           = emblemKey === EMBLEM_3D
  const leftField      = is3D ? EMBLEM_3D_LEFT : EMBLEM_FIELD
  const rightField     = is3D ? EMBLEM_3D_RIGHT : EMBLEM_FIELD
  const leftW          = leftField.w * EMBLEM_SCALE
  const rightW         = rightField.w * EMBLEM_SCALE
  const className      = classNameProp?.trim()
  const schoolName     = school?.trim()

  // ─── Layout ───────────────────────────────────────────────────────────
  const textW = measuredW > 0 ? measuredW : mainText.length * MAIN_FONT * 0.58
  // 3D print always has both, the place is kept while the files load
  const contentW = leftW + EMBLEM_GAP + textW + (emblemSvgRight || is3D ? EMBLEM_GAP + rightW : 0)
  const vbw = Math.max(whole ? FULL_VBW : CUT_VBW, contentW + SIDE_PAD * 2)
  const contentX = (vbw - contentW) / 2

  const leftY     = (RIBBON_H - leftField.h * EMBLEM_SCALE) / 2
  const rightY    = (RIBBON_H - rightField.h * EMBLEM_SCALE) / 2
  const textLeftX = contentX + leftW + EMBLEM_GAP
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
    ...(isBlueYellow ? { stroke: FLAG_OUTLINE, strokeWidth: 4, strokeLinejoin: 'round' as const, paintOrder: 'stroke' } : {}),
  } as const

  // Letters of 3D print have a raised white edge
  const edge = is3D ? '#ffffff' : isBlueYellow && textColor === 'white' ? FLAG_OUTLINE : null
  const outline = edge ? { stroke: edge, strokeWidth: 7, strokeLinejoin: 'round' as const, paintOrder: 'stroke' } : {}
  // Thin lines of an emblem get lost on the yellow half
  const emblemOutline = edge && !is3D ? { ...outline, strokeWidth: EMBLEM_OUTLINE } : {}
  const shape = whole
    ? `M0 0H${vbw}V${RIBBON_H}H0L${NOTCH} ${RIBBON_H / 2}Z`
    : `M0 0H${vbw}V${RIBBON_H}H0Z`

  const ratios = {
    '--ribbon-full': vbw / RIBBON_H,
    '--ribbon-tight': (contentW + TIGHT_PAD * 2) / RIBBON_H,
  } as CSSProperties

  return (
    <div className={`ribbon-editor-wrap ${tight ? 'ribbon-editor-wrap--tight' : ''}`} style={ratios}>
      <svg
        viewBox={`0 0 ${vbw} ${RIBBON_H}`}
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
              <stop offset="50%" stopColor={ribbonHex} />
              <stop offset="50%" stopColor={FLAG_YELLOW} />
            </linearGradient>
          )}
          {is3D && (
            <filter id={raisedId} x="-5%" y="-10%" width="110%" height="125%">
              <feDropShadow dx="0" dy="1" stdDeviation="0.9" floodColor="#14203a" floodOpacity="0.5" />
            </filter>
          )}
        </defs>

        <path
          d={shape}
          fill={isBlueYellow ? `url(#${byId})` : ribbonHex}
          style={{ transition: 'fill 0.25s ease' }}
        />
        <path d={shape} fill={`url(#${sheenId})`} />

        <g filter={is3D ? `url(#${raisedId})` : undefined}>
          <g transform={`translate(${contentX}, ${leftY}) scale(${EMBLEM_SCALE})`} {...emblemOutline}>
            {emblemSvgLeft
              ? <EmblemFromUrl url={emblemSvgLeft} color={textHex} field={leftField} opacity={is3D ? 1 : undefined} />
              : emblemKey !== undefined && <EmblemShape k={emblemKey} color={textHex} />}
          </g>

          {/* Right emblem is a mirror of the left one, only 3D print has another picture there */}
          {emblemSvgRight && (
            <g
              transform={is3D
                ? `translate(${embRightX}, ${rightY}) scale(${EMBLEM_SCALE})`
                : `translate(${embRightX + rightW}, ${rightY}) scale(${-EMBLEM_SCALE}, ${EMBLEM_SCALE})`}
              opacity={is3D ? undefined : 0.78}
              {...emblemOutline}
            >
              <EmblemFromUrl url={emblemSvgRight} color={textHex} field={rightField} opacity={is3D ? 1 : undefined} />
            </g>
          )}

          <text
            ref={mainTextRef}
            x={textCX} y={(currentName ? MAIN_Y_WITH_NAME : MAIN_Y)}
            textAnchor="middle"
            fontSize={MAIN_FONT}
            fontFamily={fontFamily}
            fontStyle="italic"
            fontWeight="700"
            fill={textHex}
            style={{ transition: 'fill 0.2s ease' }}
            {...outline}
          >
            {mainText}
          </text>
        </g>

        {currentName && (
          <text
            {...secondary}
            x={nameX} y={NAME_Y}
            className={validNames.length > 1 ? 'ribbon-editor-name' : undefined}
          >
            {currentName}
          </text>
        )}

        {className && <text {...secondary} x={classX} y={BOTTOM_Y}>{className}</text>}
        {schoolName && (
          <text {...secondary} fontSize={schoolFont} x={schoolX} y={BOTTOM_Y}>{schoolName}</text>
        )}
      </svg>
    </div>
  )
}
