import type { ProductResponse } from '../../api/types'
import { catalogBlocks } from '../../utils/catalogBlocks'
import { isDrawnRibbon, isWideCard, ProductTiles, RibbonCard, RibbonRack } from './ProductCards'
import './ProductBlocks.css'

/** Products of the catalogue: wide ribbons one under another, the rest in rows */
export default function ProductBlocks({ products }: { products: ProductResponse[] }) {
  return (
    <div className="catalog-blocks">
      {catalogBlocks(products, isWideCard).map((block, i) => block.kind === 'wide'
        ? <RibbonRack key={i} ruler={block.items.every(isDrawnRibbon)}>{block.items.map(p => <RibbonCard key={p.id} product={p} />)}</RibbonRack>
        : <ProductTiles key={i} rows={block.rows} />)}
    </div>
  )
}
