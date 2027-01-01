import type SettingsStore from '../stores/SettingsStore'

/** Prices of one ribbon when the order has at least `from` ribbons of its fabric */
export interface PriceTier {
  from: number
  plain: number
  named: number
}

/** Used until the settings load; the real ones are in the admin panel, group «Ціни на стрічки» */
export const RIBBON_PRICE_DEFAULTS = {
  price_ribbon: 60,
  price_ribbon_3d: 65,
  price_ribbon_extra_text: 20,
  price_ribbon_named: 100,
  price_ribbon_named_bulk: 80,
  price_ribbon_named_bulk_from: 20,
  price_satin: 90,
  price_satin_bulk: 70,
  price_satin_bulk_from: 20,
  price_satin_named: 175,
  price_satin_named_bulk: 125,
  price_satin_named_bulk_from: 10,
}

// The same rules as RibbonPrices.cs on the server, change them together

function buildTiers(
  settings: SettingsStore, plain: number, satin: boolean, modifiers = 0, plainFrom = 1, plainBulk?: number,
): PriceTier[] {
  const get = (key: keyof typeof RIBBON_PRICE_DEFAULTS) => settings.getNumber(key, RIBBON_PRICE_DEFAULTS[key])
  const key = satin ? 'price_satin_named' : 'price_ribbon_named'
  const namedFrom = Math.trunc(get(`${key}_bulk_from`))
  return [...new Set([1, plainFrom, namedFrom])].filter(f => f >= 1).sort((a, b) => a - b).map(from => {
    const named = get(from >= namedFrom ? `${key}_bulk` : key)
    const own = plainBulk !== undefined && from >= plainFrom ? plainBulk : plain
    // A ribbon without a name never costs more than the same one with it
    return { from, plain: Math.min(own, named) + modifiers, named: named + modifiers }
  })
}

/** A ribbon from the constructor */
export function designedRibbonTiers(
  settings: SettingsStore,
  { material, printType, extraText, modifiers = 0 }: { material: string; printType: string; extraText: boolean; modifiers?: number },
): PriceTier[] {
  const get = (key: keyof typeof RIBBON_PRICE_DEFAULTS) => settings.getNumber(key, RIBBON_PRICE_DEFAULTS[key])
  if (material === 'satin') {
    return buildTiers(settings, get('price_satin'), true, modifiers, Math.trunc(get('price_satin_bulk_from')), get('price_satin_bulk'))
  }
  const plain = get(printType === '3d' ? 'price_ribbon_3d' : 'price_ribbon') + (extraText ? get('price_ribbon_extra_text') : 0)
  return buildTiers(settings, plain, false, modifiers)
}

/**
 * A ready ribbon from the catalogue: its own price without a name, the common one with a name, but never less than its own.
 * A ribbon that costs exactly as a common one with a name is that ribbon, so the whole price list is for it
 */
export function readyRibbonTiers(settings: SettingsStore, name: string, price: number): PriceTier[] {
  const satin = fabricOf(name) === 'satin'
  const key = satin ? 'price_satin_named' : 'price_ribbon_named'
  const tiers = buildTiers(settings, price, satin)
  if (price === settings.getNumber(key, RIBBON_PRICE_DEFAULTS[key])) return tiers
  return tiers
    .map(t => ({ from: t.from, plain: price, named: Math.max(price, t.named) }))
    .filter((t, i, all) => i === 0 || t.named !== all[i - 1].named)
}

/** Ribbons of one fabric are counted together, whatever is written on them. The same words as the materials of the constructor */
export function fabricOf(name: string): string {
  return /сатин/i.test(name) ? 'satin' : /шовк/i.test(name) ? 'silk' : 'atlas'
}

/** Prices by quantity of what is being added, when the cart already has `inCart` ribbons of the same fabric */
export function tiersAfter(tiers: PriceTier[], inCart: number): PriceTier[] {
  return tiers
    .map(t => ({ ...t, from: Math.max(1, t.from - inCart) }))
    .filter((t, i, all) => all[i + 1]?.from !== t.from)
}

/** Why a few more ribbons may already have the price for a large quantity */
export const togetherNote = (inCart: number) => `У кошику вже ${inCart} шт з цієї тканини, ціну рахуємо разом із ними.`

export function tierFor(tiers: PriceTier[], qty: number): PriceTier {
  return [...tiers].reverse().find(t => t.from <= qty) ?? tiers[0]
}

/** «Від 20 шт з цієї тканини: 80 грн», or '' when more ribbons do not make one cheaper */
export function nextTierHint(tiers: PriceTier[], qty: number, kind: 'plain' | 'named'): string {
  const now = tierFor(tiers, qty)[kind]
  const next = tiers.find(t => t.from > qty && t[kind] < now)
  return next ? `Від ${next.from} шт з цієї тканини: ${next[kind]} грн за стрічку, навіть з різними написами` : ''
}
