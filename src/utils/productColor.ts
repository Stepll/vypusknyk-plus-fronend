import type { RibbonColor } from '../types/product'

const COLOR_BY_NAME: [RegExp, RibbonColor][] = [
  [/синьо-жовт/i, 'blue-yellow'],
  [/корал/i, 'coral'],
  [/червон/i, 'red'],
  [/фіолет/i, 'purple'],
  [/золот/i, 'gold'],
  [/зелен/i, 'green'],
  [/чорн/i, 'black'],
  [/біл/i, 'white'],
]

/** Colour of a product. Many products have none in the database, then the name tells it */
export function productColor(p: { name: string; color?: string | null }): RibbonColor | undefined {
  return (p.color as RibbonColor | null | undefined) ?? COLOR_BY_NAME.find(([re]) => re.test(p.name))?.[1]
}
