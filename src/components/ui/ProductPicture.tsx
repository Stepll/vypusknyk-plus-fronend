import { useId } from 'react'
import type { Product, RibbonColor } from '../../types/product'
import { GRADUATION_YEAR } from '../../constants/graduation'
import {
  RIBBON_H, MAIN_FONT, EMBLEM_SCALE, EMBLEM_GAP, MAIN_Y,
} from '../../constants/ribbonLayout'
import { EmblemShape } from './RibbonEditorPreview'
import './ProductPicture.css'

const GOLD = '#c9a84c'
const GOLD_DARK = '#a4832f'
const GOLD_LIGHT = '#e3c876'

const RIBBON: Record<RibbonColor, { fill: string; text: string }> = {
  coral:         { fill: '#ff6b5b', text: '#ffffff' },
  'blue-yellow': { fill: '#1a56a0', text: '#ffffff' },
  white:         { fill: '#ffffff', text: '#1d2540' },
  gold:          { fill: GOLD,      text: '#1d2540' },
  red:           { fill: '#c62828', text: '#ffffff' },
  green:         { fill: '#2e7d32', text: '#ffffff' },
  purple:        { fill: '#6d28d9', text: '#ffffff' },
  black:         { fill: '#222222', text: GOLD_LIGHT },
}

const STAR = 'M0 -30 L8.8 -9.3 L28.5 -9.3 L12.6 3.6 L17.6 24.3 L0 12 L-17.6 24.3 L-12.6 3.6 L-28.5 -9.3 L-8.8 -9.3Z'

/** The drawings use a 400x260 field. The ribbon goes past its sides so it reaches the card edges */
function Ribbon({ name, color = 'blue-yellow' }: { name: string; color?: RibbonColor }) {
  const sheen = `sheen-${useId().replace(/:/g, '')}`
  const { fill, text } = RIBBON[color] ?? RIBBON['blue-yellow']
  const inscription = /переможець/i.test(name) ? 'Переможець' : `Випускник ${GRADUATION_YEAR}`

  const scale = 0.44
  const emblemW = 48 * EMBLEM_SCALE
  const textW = inscription.length * MAIN_FONT * 0.65
  const left = (400 / scale - emblemW - EMBLEM_GAP - textW) / 2
  const outline = color === 'blue-yellow'
    ? { stroke: '#123f78', strokeWidth: 9, strokeLinejoin: 'round', paintOrder: 'stroke' } as const
    : {}

  return (
    <g transform={`rotate(-7 200 130) translate(0 ${130 - (RIBBON_H * scale) / 2}) scale(${scale})`}>
      <defs>
        <linearGradient id={sheen} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.28" />
          <stop offset="0.45" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="1" stopColor="#000000" stopOpacity="0.16" />
        </linearGradient>
      </defs>
      <rect x="-900" y="12" width="2700" height={RIBBON_H} fill="#1d2540" opacity="0.14" />
      <rect x="-900" y="0" width="2700" height={RIBBON_H} fill={fill} />
      {color === 'blue-yellow' && <rect x="-900" y={RIBBON_H / 2} width="2700" height={RIBBON_H / 2} fill="#ffd500" />}
      <rect x="-900" y="0" width="2700" height={RIBBON_H} fill={`url(#${sheen})`} />
      <g
        transform={`translate(${left} ${(RIBBON_H - 52 * EMBLEM_SCALE) / 2}) scale(${EMBLEM_SCALE})`}
        {...outline}
        strokeWidth={4}
      >
        <EmblemShape k={0} color={text} opacity={1} />
      </g>
      <text
        x={left + emblemW + EMBLEM_GAP} y={MAIN_Y}
        fontSize={MAIN_FONT} fontWeight="700" fontStyle="italic"
        fontFamily="Georgia, 'Times New Roman', serif" fill={text}
        {...outline}
      >
        {inscription}
      </text>
    </g>
  )
}

function Medal() {
  return (
    <g>
      <path d="M150 -120 H190 L222 92 H188Z" fill="#1a56a0" />
      <path d="M250 -120 H210 L178 92 H212Z" fill="#ffd500" />
      <circle cx="200" cy="96" r="9" fill="none" stroke={GOLD_DARK} strokeWidth="5" />
      <circle cx="200" cy="158" r="56" fill={GOLD_DARK} />
      <circle cx="200" cy="155" r="55" fill={GOLD} />
      <circle cx="200" cy="155" r="44" fill="none" stroke={GOLD_LIGHT} strokeWidth="3" />
      <path d={STAR} transform="translate(200 156)" fill={GOLD_LIGHT} />
    </g>
  )
}

function Certificate({ title }: { title: string }) {
  return (
    <g>
      <rect x="84" y="44" width="240" height="172" rx="3" fill="#1d2540" opacity="0.12" />
      <rect x="80" y="38" width="240" height="172" rx="3" fill="#ffffff" />
      <rect x="89" y="47" width="222" height="154" fill="none" stroke={GOLD} strokeWidth="5" />
      <rect x="97" y="55" width="206" height="138" fill="none" stroke={GOLD_LIGHT} strokeWidth="1.5" />
      <text x="200" y="98" textAnchor="middle" fontSize="27" fontWeight="700" fontFamily="Georgia, 'Times New Roman', serif" fill="#1d2540">
        {title}
      </text>
      <g fill="#cbd2dd">
        <rect x="135" y="116" width="130" height="5" rx="2.5" />
        <rect x="150" y="129" width="100" height="5" rx="2.5" />
        <rect x="118" y="170" width="60" height="4" rx="2" />
      </g>
      <circle cx="262" cy="164" r="16" fill={GOLD} />
      <path d={STAR} transform="translate(262 164.5) scale(0.36)" fill="#ffffff" />
    </g>
  )
}

function Pendant() {
  return (
    <g>
      <path d="M130 -120 L200 84 L270 -120" fill="none" stroke="#8a94a6" strokeWidth="4" />
      <circle cx="200" cy="88" r="10" fill="none" stroke={GOLD_DARK} strokeWidth="5" />
      <path d={STAR} transform="translate(200 158) scale(2)" fill={GOLD_DARK} />
      <path d={STAR} transform="translate(200 155) scale(2)" fill={GOLD} />
      <path d={STAR} transform="translate(200 155) scale(1.35)" fill={GOLD_LIGHT} />
    </g>
  )
}

/** Set for the class: certificate, ribbon and medal */
function Kit() {
  return (
    <g>
      <g transform="translate(-22 2) scale(0.92)"><Certificate title="Грамота" /></g>
      <g transform="translate(196 62) scale(0.62)"><Medal /></g>
    </g>
  )
}

function Drawing({ product }: { product: Product }) {
  const { name, categoryName, color } = product
  if (/набір/i.test(name)) return <Kit />
  if (categoryName === 'Стрічки') return <Ribbon name={name} color={color} />
  if (categoryName === 'Медалі') return <Medal />
  if (categoryName === 'Грамоти') return <Certificate title={/диплом/i.test(name) ? 'Диплом' : 'Грамота'} />
  return <Pendant />
}

/** Product photo, or a drawing of the product while there is no photo */
export default function ProductPicture({ product }: { product: Product }) {
  if (product.imageUrl) {
    return (
      <div
        className="product-picture product-picture--photo"
        role="img"
        aria-label={product.name}
        style={{ backgroundImage: `url(${product.imageUrl})` }}
      />
    )
  }
  return (
    <div className="product-picture">
      <svg viewBox="0 0 400 260" role="img" aria-label={`${product.name}, малюнок`}>
        <Drawing product={product} />
      </svg>
    </div>
  )
}
