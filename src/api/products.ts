import { api } from './client'
import { PagedResponse, ProductResponse } from './types'

// 200 is the most the API gives at once. A bigger catalog will need pages
export const productsPath = '/api/v1/products?pageSize=200'
export const productPath = (id: number) => `/api/v1/products/${id}`

export function getProducts(): Promise<PagedResponse<ProductResponse>> {
  return api.get<PagedResponse<ProductResponse>>(productsPath)
}

export function getProduct(id: number): Promise<ProductResponse> {
  return api.get<ProductResponse>(productPath(id))
}
