import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { Product } from '../../types/product'
import { fabricHex, productInscription } from '../../constants/fabric'
import { MatRuler } from './CuttingMat'
import ProductPicture, { inscriptionOf } from './ProductPicture'
import RibbonEditorPreview from './RibbonEditorPreview'
import './ProductCards.css'

export function ProductBadges({ product }: { product: Product }) {
  if (!product.popular && !product.isNew) return null
  return (
    <span className="product-badges">
      {product.popular && <span>Популярне</span>}
      {product.isNew && <span>Нове</span>}
    </span>
  )
}

/** The ribbon of a product, whole and to scale */
export function ProductRibbon({ product, ...text }: {
  product: Pick<Product, 'name' | 'color'>
  names?: string[]
  className?: string
  school?: string
}) {
  const color = product.color ?? 'blue-yellow'
  const ink = productInscription(color)
  return (
    <RibbonEditorPreview
      {...text}
      whole
      mainText={inscriptionOf(product.name)}
      {...(color === 'blue-yellow' ? { color } : { fill: fabricHex(color) })}
      textColor={ink}
      extraTextColor={ink}
    />
  )
}

/** A ribbon without a photo is drawn to scale */
export const isDrawnRibbon = (p: Product) => p.categoryName === 'Стрічки' && !p.imageUrl

/** Shelf of wide cards: the drawn ribbons lie on one cutting mat, under one ruler */
export function RibbonRack({ children }: { children: ReactNode }) {
  return (
    <div className="ribbon-rack">
      <div className="ribbon-rack__ruler mat"><MatRuler to={100} /></div>
      <ul>{children}</ul>
    </div>
  )
}

/** Wide card for the whole row. The ribbon always takes 60% of its length */
export function RibbonCard({ product, heading: Heading = 'h2' }: { product: Product; heading?: 'h2' | 'h3' }) {
  return (
    <li className="ribbon-card">
      <Link to={`/catalog/${product.id}`}>
        <span className="ribbon-card__mat">
          <span className="ribbon-card__ribbon"><ProductRibbon product={product} /></span>
        </span>
        <span className="ribbon-card__info">
          <span className="ribbon-card__text">
            <ProductBadges product={product} />
            <Heading>{product.name}</Heading>
            <span className="ribbon-card__desc">{product.description}</span>
          </span>
          <span className="ribbon-card__buy">
            <span className="product-price">від {product.price} грн</span>
            <span className="product-choose">Обрати</span>
          </span>
        </span>
      </Link>
    </li>
  )
}

/** Rows of usual cards. In a row of three or two they are wider, so there is no empty place */
export function ProductTiles({ rows, heading: Heading = 'h2' }: { rows: Product[][]; heading?: 'h2' | 'h3' }) {
  return (
    <ul className="product-tiles">
      {rows.flatMap(row => row.map(product => (
        <li key={product.id} className={`product-tile product-tile--${row.length}${product.categoryName === 'Стрічки' ? ' product-tile--ribbon' : ''}`}>
          <Link to={`/catalog/${product.id}`}>
            <span className="product-tile__picture">
              <ProductPicture product={product} />
              <ProductBadges product={product} />
            </span>
            <span className="product-tile__body">
              <Heading>{product.name}</Heading>
              <span className="product-tile__desc">{product.description}</span>
              <span className="product-tile__buy">
                <span className="product-price">від {product.price} грн</span>
                <span className="product-choose">Обрати</span>
              </span>
            </span>
          </Link>
        </li>
      )))}
    </ul>
  )
}
