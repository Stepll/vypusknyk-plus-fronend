import { tierFor } from '../../constants/ribbonPrice'
import { itemFabric, ribbonsOf, unitPrice, type CartItem } from '../../stores/CartStore'
import { countNames } from '../../utils/names'
import { plural } from '../../utils/plural'

interface PriceBreakdownProps {
  item: CartItem
  /** Things of the same order: together they may get the price for a larger quantity */
  all: CartItem[]
  className?: string
}

/** How the price of a cart line is made up: ribbons with a name cost more than the rest */
export default function PriceBreakdown({ item, all, className }: PriceBreakdownProps) {
  const named = item.namesData ? Math.min(countNames(item.namesData.groups), item.qty) : 0
  const regular = item.qty - named
  const price = unitPrice(item, all)
  const alone = item.tiers ? tierFor(item.tiers, item.qty) : price
  const cheaper = (named > 0 && price.named < alone.named) || (regular > 0 && price.plain < alone.plain)

  return (
    <div className={className}>
      {named > 0 && (
        <div>{named} {plural(named, ['іменна', 'іменні', 'іменних'])} × {price.named} грн</div>
      )}
      {regular > 0 && (
        <div>{regular} шт × {price.plain} грн</div>
      )}
      {cheaper && <div>Гуртова ціна: разом {ribbonsOf(itemFabric(item), all)} шт з цієї тканини</div>}
    </div>
  )
}
