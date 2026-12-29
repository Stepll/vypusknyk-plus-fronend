import type { ProductResponse } from '../api/types'

/** The same list as ProductColors.cs on the server */
export type RibbonColor =
  | 'coral' | 'blue-yellow' | 'blue' | 'light-blue' | 'white' | 'ivory' | 'gold' | 'silver' | 'beige'
  | 'red' | 'burgundy' | 'pink' | 'purple' | 'green' | 'black'
export type SortOption = 'popular' | 'price-asc' | 'price-desc' | 'name-asc'

export type Product = ProductResponse
