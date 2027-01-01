import { useId, type CSSProperties } from 'react'
import type { PreviewCrop } from '../../api/types'
import type { Product, RibbonColor } from '../../types/product'
import { fabricHex, FLAG_YELLOW, productInscription } from '../../constants/fabric'
import { GRADUATION_YEAR } from '../../constants/graduation'
import {
  RIBBON_H, MAIN_FONT, EMBLEM_SCALE, EMBLEM_GAP, MAIN_Y,
} from '../../constants/ribbonLayout'
import { useDefaultEmblem } from '../../hooks/useDefaultEmblem'
import { EmblemFromUrl } from './RibbonEditorPreview'
import './ProductPicture.css'

const GOLD = '#c9a84c'
const GOLD_DARK = '#a4832f'
const GOLD_LIGHT = '#e3c876'

const INSCRIPTION = { white: '#ffffff', black: '#23282d', gold: '#dcc283' }
const SHADOW = '#0a1914'

/** What is printed on a ready ribbon */
export const inscriptionOf = (name: string) =>
  /переможець/i.test(name) ? 'Переможець' : `Випускник ${GRADUATION_YEAR}`

const STAR = 'M0 -30 L8.8 -9.3 L28.5 -9.3 L12.6 3.6 L17.6 24.3 L0 12 L-17.6 24.3 L-12.6 3.6 L-28.5 -9.3 L-8.8 -9.3Z'

/** The drawings use a 400x260 field. The ribbon goes past its sides so it reaches the card edges */
function Ribbon({ name, color = 'blue-yellow' }: { name: string; color?: RibbonColor }) {
  const sheen = `sheen-${useId().replace(/:/g, '')}`
  const emblem = useDefaultEmblem()
  const fill = fabricHex(color)
  const text = INSCRIPTION[productInscription(color)]
  const inscription = inscriptionOf(name)

  const scale = 0.44
  const emblemW = 48 * EMBLEM_SCALE
  const textW = inscription.length * MAIN_FONT * 0.65
  const left = (400 / scale - emblemW - EMBLEM_GAP - textW) / 2
  const outline = color === 'blue-yellow'
    ? { stroke: '#24457a', strokeWidth: 9, strokeLinejoin: 'round', paintOrder: 'stroke' } as const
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
      <rect x="-900" y="12" width="2700" height={RIBBON_H} fill={SHADOW} opacity="0.3" />
      <rect x="-900" y="0" width="2700" height={RIBBON_H} fill={fill} />
      {color === 'blue-yellow' && <rect x="-900" y={RIBBON_H / 2} width="2700" height={RIBBON_H / 2} fill={FLAG_YELLOW} />}
      <rect x="-900" y="0" width="2700" height={RIBBON_H} fill={`url(#${sheen})`} />
      <g
        transform={`translate(${left} ${(RIBBON_H - 52 * EMBLEM_SCALE) / 2}) scale(${EMBLEM_SCALE})`}
        {...outline}
        strokeWidth={4}
      >
        {emblem && <EmblemFromUrl url={emblem} color={text} opacity={1} />}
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
      <path d="M150 -120 H190 L222 92 H188Z" fill={fabricHex('blue-yellow')} />
      <path d="M250 -120 H210 L178 92 H212Z" fill={FLAG_YELLOW} />
      <circle cx="200" cy="96" r="9" fill="none" stroke={GOLD_DARK} strokeWidth="5" />
      <circle cx="200" cy="158" r="56" fill={GOLD_DARK} />
      <circle cx="200" cy="155" r="55" fill={GOLD} />
      <circle cx="200" cy="155" r="44" fill="none" stroke={GOLD_LIGHT} strokeWidth="3" />
      <path d={STAR} transform="translate(200 156)" fill={GOLD_LIGHT} />
    </g>
  )
}

export function CertificateDrawing({ title }: { title: string }) {
  return (
    <g>
      <rect x="84" y="44" width="240" height="172" fill={SHADOW} opacity="0.3" />
      <rect x="80" y="38" width="240" height="172" fill="#ffffff" />
      <rect x="89" y="47" width="222" height="154" fill="none" stroke={GOLD} strokeWidth="5" />
      <rect x="97" y="55" width="206" height="138" fill="none" stroke={GOLD_LIGHT} strokeWidth="1.5" />
      <text x="200" y="98" textAnchor="middle" fontSize="27" fontWeight="700" fontFamily="Georgia, 'Times New Roman', serif" fill="#23282d">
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

/** A round badge with a photo and two inscriptions along its edge */
export function BadgeDrawing() {
  const id = `badge-${useId().replace(/:/g, '')}`
  return (
    <g>
      <defs>
        <path id={`${id}-top`} d="M118 130 A82 82 0 0 1 282 130" />
        <path id={`${id}-bottom`} d="M103 130 A97 97 0 0 0 297 130" />
      </defs>
      <circle cx="204" cy="138" r="110" fill="#0a1914" opacity="0.3" />
      <circle cx="200" cy="130" r="110" fill="#ffffff" />
      <circle cx="200" cy="130" r="72" fill={fabricHex('blue')} />
      <circle cx="200" cy="112" r="22" fill="#ffffff" />
      <path d="M156 184 Q160 144 200 144 Q240 144 244 184 A72 72 0 0 1 156 184Z" fill="#ffffff" />
      <g fontSize="21" fontWeight="700" fontFamily="var(--font-body)" fill="#23282d" textAnchor="middle">
        <text><textPath href={`#${id}-top`} startOffset="50%">Випускник {GRADUATION_YEAR}</textPath></text>
        <text><textPath href={`#${id}-bottom`} startOffset="50%">11-А, Ліцей №42</textPath></text>
      </g>
    </g>
  )
}

function Pendant() {
  return (
    <g>
      <path d="M130 -120 L200 84 L270 -120" fill="none" stroke="#c3cdc7" strokeWidth="4" />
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
      <g transform="translate(-22 2) scale(0.92)"><CertificateDrawing title="Грамота" /></g>
      <g transform="translate(196 62) scale(0.62)"><Medal /></g>
    </g>
  )
}

type Pictured = Pick<Product, 'name' | 'categoryName' | 'color' | 'imageUrl' | 'previewWide' | 'previewCrop'>

function Drawing({ product }: { product: Pictured }) {
  const { name, categoryName, color } = product
  if (/набір/i.test(name)) return <Kit />
  if (categoryName === 'Стрічки') return <Ribbon name={name} color={color} />
  if (categoryName === 'Медалі') return <Medal />
  if (categoryName === 'Значки' || categoryName === 'badge') return <BadgeDrawing />
  if (categoryName === 'Грамоти' || categoryName === 'certificate') {
    return <CertificateDrawing title={/диплом/i.test(name) ? 'Диплом' : 'Грамота'} />
  }
  return <Pendant />
}

const percent = (share: number) => `${share * 100}%`

/** Moves and enlarges the photo so that the chosen part fills the frame around it */
const cropStyle = ({ x, y, width, height }: PreviewCrop): CSSProperties => ({
  left: percent(-x / width),
  top: percent(-y / height),
  width: percent(1 / width),
  height: percent(1 / height),
})

/**
 * The part of the photo chosen in the admin panel. The panel cuts it in the proportions of the frame,
 * 5:1 for a wide card and 3:2 for a tile: change them in both places (previewShape.ts there).
 */
export function CroppedPhoto({ src, alt, crop, wide }: { src: string; alt: string; crop?: PreviewCrop; wide?: boolean }) {
  return (
    <span className={`photo-crop photo-crop--${wide ? 'wide' : 'tile'}`}>
      <img src={src} alt={alt} loading="lazy" className={crop && 'photo-crop__part'} style={crop && cropStyle(crop)} />
    </span>
  )
}

/** Product photo, or a drawing of the product while there is no photo */
export default function ProductPicture({ product }: { product: Pictured }) {
  // The part cut for a wide card would be a thin line here
  if (product.imageUrl && product.previewCrop && !product.previewWide) {
    return (
      <div className="product-picture product-picture--cropped mat">
        <CroppedPhoto src={product.imageUrl} alt={product.name} crop={product.previewCrop} />
      </div>
    )
  }
  if (product.imageUrl) {
    return (
      <div className="product-picture product-picture--photo mat">
        <img src={product.imageUrl} alt={product.name} loading="lazy" />
      </div>
    )
  }
  return (
    <div className="product-picture mat">
      <svg viewBox="0 0 400 260" role="img" aria-label={`${product.name}, малюнок`}>
        <Drawing product={product} />
      </svg>
    </div>
  )
}
