import type { OrderItemPayload } from '../../api/orders'
import type { QuoteItem } from '../../api/cart'
import type { ProductResponse } from '../../api/types'
import type { CartItem } from '../../stores/CartStore'
import { countNames, splitNames, type NamesData } from '../../utils/names'

/** One thing of an old order on its way to the cart */
export interface RepeatLine {
  id: string
  source: OrderItemPayload
  /** The same product as it is now. Undefined for a design and for a product that is gone */
  product?: ProductResponse
  /** Names by class: a ribbon */
  names: NamesData
  /** One list of names: a badge or a certificate. As typed, with empty lines */
  list: string
  /** Set by hand. Until then it follows the names, if there was one thing for every name */
  qty?: number
  removed?: boolean
}

const NO_GROUPS = [{ className: '', names: '' }]

export function toLine(source: OrderItemPayload, index: number, product?: ProductResponse): RepeatLine {
  const { namesData, ribbonCustomization, badgeCustomization, certificateCustomization } = source
  return {
    id: String(index),
    source,
    product,
    names: {
      school: namesData?.school ?? ribbonCustomization?.school ?? '',
      groups: namesData?.groups.length ? namesData.groups : NO_GROUPS,
    },
    list: (badgeCustomization?.names ?? certificateCustomization?.names ?? []).join('\n'),
  }
}

/** How the names of the line are entered, or null when it has none */
export function namesKind({ source, product }: RepeatLine): 'classes' | 'list' | null {
  if (source.badgeCustomization || source.certificateCustomization) return 'list'
  return source.ribbonCustomization || product?.takesNames ? 'classes' : null
}

export function lineNames(line: RepeatLine): number {
  const kind = namesKind(line)
  return kind === 'classes' ? countNames(line.names.groups) : kind === 'list' ? splitNames(line.list).length : 0
}

/** The school stays: next year only the pupils are different */
export const withoutNames = (line: RepeatLine): RepeatLine => ({ ...line, list: '', names: { ...line.names, groups: NO_GROUPS } })

export const minQty = (line: RepeatLine) => Math.max(1, line.product?.minOrder ?? 1, lineNames(line))

function lineQty(line: RepeatLine): number {
  const before = lineNames(toLine(line.source, 0, line.product))
  const now = lineNames(line)
  const own = now > 0 && before === line.source.qty ? now : line.source.qty
  return Math.max(line.qty ?? own, minQty(line))
}

const categoryOf = ({ ribbonCustomization, badgeCustomization }: OrderItemPayload) =>
  ribbonCustomization ? 'ribbon' : badgeCustomization ? 'badge' : 'certificate'

export function toCartItem(line: RepeatLine, quote?: QuoteItem): CartItem {
  const { source, product, names } = line
  const { ribbonCustomization: ribbon, badgeCustomization: badge, certificateCustomization: certificate } = source
  const list = splitNames(line.list)
  const listed = { names: list, namesCount: list.length }
  // A class is printed on a designed ribbon even without names
  const keepsNames = namesKind(line) === 'classes'
    && (countNames(names.groups) > 0 || Boolean(ribbon && names.groups.some(g => g.className.trim())))

  return {
    id: line.id,
    productId: source.productId ?? null,
    productName: product?.name ?? source.name,
    productCategory: product?.categoryName ?? categoryOf(source),
    productColor: product?.color,
    imageUrl: product?.imageUrl,
    basePrice: quote?.basePrice ?? source.price,
    tiers: quote?.tiers ?? undefined,
    qty: lineQty(line),
    namesData: keepsNames ? names : null,
    ribbonCustomization: ribbon ?? undefined,
    badgeCustomization: badge ? { ...badge, ...listed } : undefined,
    certificateCustomization: certificate ? { ...certificate, ...listed } : undefined,
  }
}

/** A year on the thing that has already passed, for example «Випускник 2026» */
export function pastYear(item: CartItem, now = new Date().getFullYear()): number | undefined {
  const { ribbonCustomization: ribbon, badgeCustomization: badge, certificateCustomization: certificate } = item
  const texts = [item.productId ? item.productName : '', ribbon?.mainText, badge?.topText, badge?.bottomText, certificate?.year, certificate?.bodyText]
  const years = texts.flatMap(text => text?.match(/\b20\d\d\b/g) ?? []).map(Number)
  return years.find(year => year < now)
}
