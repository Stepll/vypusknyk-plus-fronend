// Links that AI assistants give to buyers: /order?items=2:28,7:3 (product id : quantity).
// The format is described in llms.txt (vite.config.js), change them together

export const MAX_LINK_ITEMS = 20
const MAX_QTY = 100_000 // the same as in CreateOrderItemRequestValidator on the server

export interface WantedItem {
  id: number
  /** undefined = the smallest quantity the product is sold in */
  qty?: number
}

export interface CartLinkItems {
  wanted: WantedItem[]
  /** Parts of the link that make no sense */
  unread: string[]
}

export function parseCartLink(search: string): CartLinkItems {
  const parts = new URLSearchParams(search).getAll('items').join(',').split(/[,;\s]+/).filter(Boolean)
  const found = new Map<number, WantedItem>()
  const unread: string[] = []
  for (const part of parts) {
    const [, idText, qtyText] = part.match(/^(\d{1,9})(?::(\d{1,6}))?$/) ?? []
    const id = Number(idText)
    const qty = qtyText === undefined ? undefined : Number(qtyText)
    const known = found.get(id)
    if (!id || qty === 0 || (qty ?? 0) > MAX_QTY || (!known && found.size === MAX_LINK_ITEMS)) unread.push(part.slice(0, 40))
    else if (known) known.qty = Math.min(MAX_QTY, (known.qty ?? 1) + (qty ?? 1))
    else found.set(id, { id, qty })
  }
  return { wanted: [...found.values()], unread: unread.slice(0, 5) }
}
