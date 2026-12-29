import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { cartItemTotal, type CartItem } from '../../stores/CartStore'
import type { RibbonColor } from '../../types/product'
import { itemFacts } from '../../utils/itemFacts'
import { splitNames, type NamesData } from '../../utils/names'
import DesignRibbon from '../ui/DesignRibbon'
import { ProductRibbon } from '../ui/ProductCards'
import ProductPicture from '../ui/ProductPicture'
import QtyStepper from '../ui/QtyStepper'
import PriceBreakdown from './PriceBreakdown'
import './CartLine.css'

/** The thing as it will be made. A ribbon lies on the mat along the whole card */
function Picture({ item, imageUrl }: { item: CartItem; imageUrl?: string }) {
  const { ribbonCustomization: design, namesData } = item
  const text = {
    names: namesData?.groups.flatMap(g => splitNames(g.names)),
    className: namesData?.groups[0]?.className || undefined,
  }
  const color = item.productColor as RibbonColor | undefined

  if (design) return <div className="cart-item__mat mat"><DesignRibbon design={design} {...text} whole /></div>
  if (item.productCategory === 'Стрічки' && !imageUrl) {
    return (
      <div className="cart-item__mat mat">
        <ProductRibbon product={{ name: item.productName, color }} school={namesData?.school || undefined} {...text} />
      </div>
    )
  }
  return (
    <div className="cart-item__picture">
      <ProductPicture product={{ name: item.productName, categoryName: item.productCategory, color, imageUrl }} />
    </div>
  )
}

function Names({ data }: { data: NamesData }) {
  const groups = data.groups.filter(g => splitNames(g.names).length > 0)
  if (!data.school.trim() && groups.length === 0) return null

  return (
    <div className="cart-item__names">
      {data.school.trim() && <p>{data.school}</p>}
      {groups.map((g, i) => (
        <p key={i}>
          {g.className.trim() && <strong>{g.className}: </strong>}
          {splitNames(g.names).join(', ')}
        </p>
      ))}
    </div>
  )
}

interface CartLineProps {
  item: CartItem
  minQty?: number
  imageUrl?: string
  /** Page of the product */
  to?: string
  onQty: (qty: number) => void
  onRemove: () => void
  children?: ReactNode
}

/** One thing in the cart, with its picture, price and quantity */
export default function CartLine({ item, minQty, imageUrl, to, onQty, onRemove, children }: CartLineProps) {
  const facts = itemFacts(item)
  return (
    <li className="cart-item">
      <Picture item={item} imageUrl={imageUrl} />
      <div className="cart-item__text">
        <h2>{to ? <Link to={to}>{item.productName}</Link> : item.productName}</h2>
        <PriceBreakdown item={item} className="cart-item__price" />
        {facts.length > 0 && (
          <dl className="cart-item__facts">
            {facts.map(([label, value]) => (
              <div key={label}>
                <dt>{label}:</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        )}
        {item.namesData && <Names data={item.namesData} />}
        {children}
      </div>
      <div className="cart-item__side">
        <p className="cart-item__total">{cartItemTotal(item)} грн</p>
        <QtyStepper value={item.qty} min={minQty} onChange={onQty} />
        <button type="button" className="cart-item__remove" onClick={onRemove}>Видалити</button>
      </div>
    </li>
  )
}
