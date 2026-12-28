import type { OrderItemPayload } from '../api/orders'
import type { ConstructorRulesResponse, RibbonEmblemResponse } from '../api/types'
import { countNames, splitNames, type ClassGroup } from './names'

/** Names of the item by class; badges and certificates have one list without a class */
export function nameGroups(item: OrderItemPayload): ClassGroup[] {
  if (item.namesData) return item.namesData.groups
  const names = item.badgeCustomization?.names ?? item.certificateCustomization?.names ?? []
  return names.length ? [{ className: '', names: names.join('\n') }] : []
}

export const itemNamesCount = (item: OrderItemPayload) => countNames(nameGroups(item))

/** The price of one is rounded to a kopiyka, so 3 × 76.67 is really 230 */
export function lineTotal({ qty, price }: OrderItemPayload): number {
  const total = qty * price
  return Math.abs(total - Math.round(total)) <= qty * 0.005 ? Math.round(total) : Number(total.toFixed(2))
}

/** Names met twice in one class: usually a slip, sometimes namesakes */
export function repeatedNames(groups: ClassGroup[]): string[] {
  return groups.flatMap(g => {
    const seen = new Set<string>(), repeated = new Set<string>()
    for (const name of splitNames(g.names)) {
      const key = name.toLowerCase().replace(/\s+/g, ' ')
      if (seen.has(key)) repeated.add(name)
      seen.add(key)
    }
    return [...repeated]
  })
}

/** Everybody on the list needs an item. The quantity follows the list while they are equal. */
export function quantityFor(item: OrderItemPayload, namesBefore: number): number {
  const names = itemNamesCount(item)
  return names > 0 && item.qty === namesBefore ? names : Math.max(item.qty, names, 1)
}

/** Some print types and emblems come only with ready inscriptions */
export function readyTexts(item: OrderItemPayload, rules: ConstructorRulesResponse, emblems: RibbonEmblemResponse[]): string[] | null {
  const r = item.ribbonCustomization
  if (!r) return null
  const chosen: Record<string, string | undefined> = {
    printType: r.printType, material: r.material, font: r.font, textColor: r.textColor, color: r.color,
    emblem: emblems.find(e => e.sortOrder === r.emblemKey)?.slug,
  }
  return rules.forcedTexts.find(f => f.targetField === 'mainText' && chosen[f.triggerType] === f.triggerSlug)?.values ?? null
}

/** Removes empty lines and classes left after editing */
export function tidyItem(item: OrderItemPayload): OrderItemPayload {
  if (!item.namesData) return item
  const groups = item.namesData.groups
    .map(g => ({ className: g.className.trim(), names: splitNames(g.names).join('\n') }))
    .filter(g => g.className || g.names)
  return { ...item, namesData: groups.length ? { ...item.namesData, groups } : null }
}
