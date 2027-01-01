import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { Product } from '../../types/product'
import { fabricHex, fabricSample, productInscription } from '../../constants/fabric'
import { useVariantSlides } from '../../hooks/useVariantSlides'
import { plural } from '../../utils/plural'
import { MatRuler } from './CuttingMat'
import ProductPicture, { CroppedPhoto, inscriptionOf } from './ProductPicture'
import RibbonEditorPreview from './RibbonEditorPreview'
import './ProductCards.css'

export function ProductBadges({ product }: { product: Product }) {
  const out = product.availability === 'out_of_stock'
  if (!product.popular && !product.isNew && !out) return null
  return (
    <span className="product-badges">
      {out && <span className="product-badges__out">Немає в наявності</span>}
      {product.popular && <span>Популярне</span>}
      {product.isNew && <span>Нове</span>}
    </span>
  )
}

const SAMPLES = 8

/** The card stands for all variants of the product, they are chosen on its page */
function CardVariants({ product: { variantCount, variantColors = [] } }: { product: Product }) {
  if (!variantCount) return null
  return (
    <span className="card-variants">
      {variantColors.length > 1 && (
        <span className="card-variants__colors" aria-hidden="true">
          {variantColors.slice(0, SAMPLES).map(color => <i key={color} style={{ background: fabricSample(color) }} />)}
        </span>
      )}
      {variantCount} {plural(variantCount, ['варіант', 'варіанти', 'варіантів'])}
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

/** Wide cards are for drawn ribbons and for the photos that got this shape in the admin panel */
export const isWideCard = (p: Product) => isDrawnRibbon(p) || (!!p.previewWide && !!p.imageUrl)

/** Shelf of wide cards. Drawn ribbons lie on one cutting mat under a ruler, photos are not to scale */
export function RibbonRack({ ruler, children }: { ruler: boolean; children: ReactNode }) {
  return (
    <div className={`ribbon-rack${ruler ? ' ribbon-rack--ruler' : ''}`}>
      {ruler && <div className="ribbon-rack__ruler mat"><MatRuler to={100} /></div>}
      <ul>{children}</ul>
    </div>
  )
}

type Slides = ReturnType<typeof useVariantSlides>

/** The picture of the shown variant comes in softly over the one before it */
function CardPicture({ shown, before, draw }: Pick<Slides, 'shown' | 'before'> & { draw: (product: Product) => ReactNode }) {
  return (
    <span className="card-picture">
      {before && <span key={before.id} className="card-picture__before" aria-hidden="true">{draw(before)}</span>}
      <span key={shown.id} className={before && 'card-change'}>{draw(shown)}</span>
    </span>
  )
}

function CardText({ shown, before, longestName, heading: Heading, descClass }: Pick<Slides, 'shown' | 'before' | 'longestName'> & {
  heading: 'h2' | 'h3'
  descClass: string
}) {
  return (
    <span className="card-text" data-room={longestName}>
      <span key={shown.id} className={before && 'card-change'}>
        <Heading>{shown.name}</Heading>
        <span className={descClass}>{shown.description}</span>
      </span>
    </span>
  )
}

/** Wide card for the whole row. A drawn ribbon always takes 60% of its length */
export function RibbonCard({ product, heading = 'h2' }: { product: Product; heading?: 'h2' | 'h3' }) {
  const { shown, before, longestName, card } = useVariantSlides(product)
  return (
    <li className="ribbon-card" {...card}>
      <Link to={`/catalog/${shown.id}`}>
        {product.imageUrl ? (
          <span className="ribbon-card__photo">
            <CardPicture shown={shown} before={before} draw={p => <CroppedPhoto src={p.imageUrl!} alt="" crop={p.previewCrop} wide />} />
          </span>
        ) : (
          <span className="ribbon-card__mat">
            <span className="ribbon-card__ribbon"><ProductRibbon product={product} /></span>
          </span>
        )}
        <span className="ribbon-card__info">
          <span className="ribbon-card__text">
            <ProductBadges product={product} />
            <CardText shown={shown} before={before} longestName={longestName} heading={heading} descClass="ribbon-card__desc" />
            <CardVariants product={product} />
          </span>
          <span className="ribbon-card__buy">
            <span className="product-price">від {product.variantPriceFrom ?? product.price} грн</span>
            <span className="product-choose">{product.availability === 'out_of_stock' ? 'Дивитися' : 'Обрати'}</span>
          </span>
        </span>
      </Link>
    </li>
  )
}

function ProductTile({ product, inRow, heading }: { product: Product; inRow: number; heading: 'h2' | 'h3' }) {
  const { shown, before, longestName, card } = useVariantSlides(product)
  return (
    <li className={`product-tile product-tile--${inRow}${product.categoryName === 'Стрічки' ? ' product-tile--ribbon' : ''}`} {...card}>
      <Link to={`/catalog/${shown.id}`}>
        <span className="product-tile__picture">
          <CardPicture shown={shown} before={before} draw={p => <ProductPicture product={p} />} />
          <ProductBadges product={product} />
        </span>
        <span className="product-tile__body">
          <CardText shown={shown} before={before} longestName={longestName} heading={heading} descClass="product-tile__desc" />
          <CardVariants product={product} />
          <span className="product-tile__buy">
            <span className="product-price">від {product.variantPriceFrom ?? product.price} грн</span>
            <span className="product-choose">{product.availability === 'out_of_stock' ? 'Дивитися' : 'Обрати'}</span>
          </span>
        </span>
      </Link>
    </li>
  )
}

/** Rows of usual cards. In a row of three or two they are wider, so there is no empty place */
export function ProductTiles({ rows, heading = 'h2' }: { rows: Product[][]; heading?: 'h2' | 'h3' }) {
  return (
    <ul className="product-tiles">
      {rows.flatMap(row => row.map(product => <ProductTile key={product.id} product={product} inRow={row.length} heading={heading} />))}
    </ul>
  )
}
