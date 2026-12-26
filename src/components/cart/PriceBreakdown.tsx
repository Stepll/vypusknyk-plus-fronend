import { unitPrice, type CartItem } from '../../stores/CartStore'
import { countNames } from '../../utils/names'
import { plural } from '../../utils/plural'

/** How the price of a cart line is made up: ribbons with a name cost more than the rest */
export default function PriceBreakdown({ item, className }: { item: CartItem; className?: string }) {
  const named = item.namesData ? Math.min(countNames(item.namesData.groups), item.qty) : 0
  const regular = item.qty - named
  const price = unitPrice(item)

  return (
    <div className={className}>
      {named > 0 && (
        <div>{named} {plural(named, ['іменна', 'іменні', 'іменних'])} × {price.named} грн</div>
      )}
      {regular > 0 && (
        <div>{regular} шт × {price.plain} грн</div>
      )}
    </div>
  )
}
