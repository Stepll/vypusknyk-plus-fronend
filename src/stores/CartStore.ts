import { makeAutoObservable, reaction, runInAction, toJS } from 'mobx'
import { getCartState, quoteItems, saveCartState } from '../api/cart'
import type { OrderItemPayload } from '../api/orders'
import { fabricOf, tierFor, type PriceTier } from '../constants/ribbonPrice'
import { countStep } from '../utils/channel'
import { countNames, type NamesData } from '../utils/names'

export const NAMED_PRICE_EXTRA = 20

export interface RibbonCustomization {
  mainText: string
  school: string
  comment: string
  printType: string
  color: string
  material: string
  textColor: string
  extraTextColor: string
  font: string
  emblemKey: number
  designName: string
}

export interface BadgeCustomization {
  sizeId: number
  sizeLabel: string
  topText: string
  bottomText: string
  photoUrl: string | null
  photoTransform: { scale: number; x: number; y: number; rotation: number }
  textColorId: number
  textColorHex: string
  fontSize: number
  fontSlug: string
  comment: string
  designName: string
  namesCount: number
  namesTextPosition: 'top' | 'bottom'
  names?: string[]
}

export interface CertificateCustomization {
  templateId: number
  templateName: string
  paperTypeId: number
  paperTypeName: string
  orientation: 'landscape' | 'portrait'
  title: string
  bodyText: string
  organization: string
  year: string
  signerName: string
  signerTitle: string
  signer2Name: string
  signer2Title: string
  additionalText: string
  fontId: number
  fontFamily: string
  comment: string
  designName: string
  namesCount: number
  names?: string[]
}

export interface CartItem {
  id: string            // unique per addition (uuid-like)
  productId: number | null
  productName: string
  productCategory: string
  productColor?: string
  imageUrl?: string
  basePrice: number
  tiers?: PriceTier[]           // ribbons: prices by quantity, instead of basePrice
  qty: number
  namesData: NamesData | null   // null = no names customization
  ribbonCustomization?: RibbonCustomization  // full config for custom ribbons
  badgeCustomization?: BadgeCustomization
  certificateCustomization?: CertificateCustomization
}

/** How many ribbons of this fabric the items have together: a class takes «Випускник» and «Випускниця» in two lines */
export function ribbonsOf(fabric: string, items: CartItem[]): number {
  return items.reduce((sum, i) => i.tiers && itemFabric(i) === fabric ? sum + i.qty : sum, 0)
}

export const itemFabric = (item: CartItem) => item.ribbonCustomization?.material ?? fabricOf(item.productName)

/** Price of one item without a name and with it. `all` are the things of the same order, this one too */
export function unitPrice(item: CartItem, all: CartItem[]): { plain: number; named: number } {
  return item.tiers ? tierFor(item.tiers, ribbonsOf(itemFabric(item), all)) : { plain: item.basePrice, named: item.basePrice + NAMED_PRICE_EXTRA }
}

/** Such things are made only after a prepayment. The same rule as OrderPricingService.HasNames on the server. */
export function hasNames(item: CartItem): boolean {
  return (item.namesData !== null && countNames(item.namesData.groups) > 0)
    || (item.badgeCustomization?.namesCount ?? 0) > 0
    || (item.certificateCustomization?.namesCount ?? 0) > 0
}

export function cartItemTotal(item: CartItem, all: CartItem[]): number {
  const price = unitPrice(item, all)
  if (!item.namesData) return item.qty * price.plain
  const named = Math.min(countNames(item.namesData.groups), item.qty)
  const regular = item.qty - named
  return named * price.named + regular * price.plain
}

export function toOrderItem(item: CartItem, all: CartItem[]): OrderItemPayload {
  return {
    productId: item.productId,
    name: item.productName,
    qty: item.qty,
    price: cartItemTotal(item, all) / item.qty,
    namesData: item.namesData ?? undefined,
    ribbonCustomization: item.ribbonCustomization,
    badgeCustomization: item.badgeCustomization,
    certificateCustomization: item.certificateCustomization,
  }
}

// Account whose server-side cart the local one mirrors; absent for a guest cart
const OWNER_KEY = 'cart_owner'
// Set while local changes have not reached the server yet
const DIRTY_KEY = 'cart_dirty'
const SAVE_DELAY_MS = 800

function generateId(): string {
  return Math.random().toString(36).slice(2, 10)
}

class CartStore {
  items: CartItem[] = []
  private userId: number | null = null            // account being saved to
  private requestedUserId: number | null = null   // account last passed to setUser
  private syncing: Promise<void> = Promise.resolve()
  private saveTimer: ReturnType<typeof setTimeout> | undefined

  constructor() {
    makeAutoObservable<this, 'userId' | 'requestedUserId' | 'syncing' | 'saveTimer'>(this, {
      userId: false, requestedUserId: false, syncing: false, saveTimer: false,
    })
    const saved = localStorage.getItem('cart')
    if (saved) {
      try { this.items = JSON.parse(saved) } catch { /* ignore */ }
    }
    reaction(
      () => JSON.stringify(this.items),
      serialized => {
        localStorage.setItem('cart', serialized)
        this.scheduleSave()
      },
    )
  }

  /** Call when the signed-in user changes (null = signed out). */
  setUser(userId: number | null): Promise<void> {
    this.syncing = this.sync(userId)
    return this.syncing
  }

  private async sync(userId: number | null): Promise<void> {
    if (userId === this.requestedUserId) return
    this.requestedUserId = userId
    // Saving stays off until the server cart is merged, otherwise it could be overwritten
    this.userId = null
    clearTimeout(this.saveTimer)

    if (userId === null) {
      // The cart stays in the account and must not leak to the next person on this device
      if (localStorage.getItem(OWNER_KEY)) this.clear()
      localStorage.removeItem(OWNER_KEY)
      localStorage.removeItem(DIRTY_KEY)
      return
    }

    let remote: CartItem[]
    try {
      remote = await getCartState()
    } catch {
      return // offline or older API: keep working with the local cart
    }
    if (this.requestedUserId !== userId) return

    const owner = localStorage.getItem(OWNER_KEY)
    const local = toJS(this.items)
    const localIds = new Set(local.map(i => i.id))
    let next = remote
    if (owner === null) next = [...local, ...remote.filter(i => !localIds.has(i.id))]
    else if (owner === String(userId) && localStorage.getItem(DIRTY_KEY)) next = local

    localStorage.setItem(OWNER_KEY, String(userId))
    this.userId = userId
    runInAction(() => { this.items = next })
    if (JSON.stringify(next) !== JSON.stringify(remote)) await this.save()
  }

  private scheduleSave(): void {
    if (localStorage.getItem(OWNER_KEY)) localStorage.setItem(DIRTY_KEY, '1')
    if (this.userId === null) return
    clearTimeout(this.saveTimer)
    this.saveTimer = setTimeout(() => { void this.save() }, SAVE_DELAY_MS)
  }

  /** Sends the cart to the account now. */
  async save(): Promise<void> {
    if (this.userId === null) return
    clearTimeout(this.saveTimer)
    const snapshot = JSON.stringify(this.items)
    try {
      await saveCartState(toJS(this.items))
      if (snapshot === JSON.stringify(this.items)) localStorage.removeItem(DIRTY_KEY)
    } catch { /* stays dirty and is sent with the next change or visit */ }
  }

  /** Updates prices from the server. Returns messages to show the customer. */
  async refreshPrices(): Promise<string[]> {
    await this.syncing
    if (this.items.length === 0) return []
    const ids = this.items.map(i => i.id)
    let quotes
    try {
      quotes = await quoteItems(this.items.map(i => toOrderItem(i, this.items)))
    } catch {
      return []
    }

    const messages: string[] = []
    const totals = () => this.items.map(i => cartItemTotal(i, this.items)).join()
    const before = totals()
    runInAction(() => {
      quotes.forEach((quote, n) => {
        const item = this.items.find(i => i.id === ids[n])
        if (!item) return
        if (quote.error) messages.push(`«${item.productName}»: ${quote.error}`)
        else {
          item.basePrice = quote.basePrice
          item.tiers = quote.tiers
        }
      })
    })
    if (totals() !== before) messages.push('Ціни в кошику оновлено')
    return messages
  }

  get totalQty(): number {
    return this.items.reduce((sum, item) => sum + item.qty, 0)
  }

  get totalPrice(): number {
    return this.items.reduce((sum, item) => sum + cartItemTotal(item, this.items), 0)
  }

  addItem(item: Omit<CartItem, 'id'>): void {
    this.items.push({ ...item, id: generateId() })
    countStep('cart')
  }

  removeItem(id: string): void {
    this.items = this.items.filter(item => item.id !== id)
  }

  updateQty(id: string, qty: number): void {
    const item = this.items.find(i => i.id === id)
    if (item && qty > 0) item.qty = qty
  }

  clear(): void {
    this.items = []
  }
}

export default CartStore
