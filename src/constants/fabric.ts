import type { RibbonColor as ProductColor } from '../types/product'

/**
 * Calm tones of real satin for the screen, by the slug of a ribbon colour. The database keeps plain
 * bright colours: next to the green of the page they are hard on the eyes
 */
const FABRIC: Record<string, string> = {
  'blue-yellow': '#2f5a96',
  blue: '#2a4b8d',
  red: '#b13d38',
  white: '#fbfbfa',
  burgundy: '#7a2935',
  ivory: '#efe9db',
  gold: '#c8ab63',
  silver: '#a8b0b8',
  coral: '#d9776a',
  green: '#4c8a57',
  purple: '#6a4b97',
  black: '#2b2b2d',
}

export const FLAG_YELLOW = '#e5c44f'

export const fabricHex = (slug: string, hex = '#a8b0b8'): string => FABRIC[slug] ?? hex

/** The tone of a small sample. A two-coloured ribbon is split in half */
export const fabricSample = (slug: string, hex?: string, secondaryHex?: string | null): string =>
  slug === 'blue-yellow' || secondaryHex
    ? `linear-gradient(${fabricHex(slug, hex)} 50%, ${slug === 'blue-yellow' ? FLAG_YELLOW : secondaryHex} 50%)`
    : fabricHex(slug, hex)

/** Inscription of the ready ribbons from the catalogue */
export const productInscription = (color: ProductColor): 'white' | 'black' | 'gold' =>
  color === 'black' ? 'gold' : color === 'white' || color === 'gold' ? 'black' : 'white'
