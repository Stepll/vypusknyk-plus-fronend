import { api } from './client'
import type { ProductCategoryResponse } from './types'

export const categoriesPath = '/api/v1/product-categories'

export function getProductCategories(): Promise<ProductCategoryResponse[]> {
  return api.get<ProductCategoryResponse[]>(categoriesPath)
}
