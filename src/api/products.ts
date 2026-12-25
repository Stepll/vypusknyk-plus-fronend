import { api } from './client'
import { PagedResponse, ProductResponse } from './types'

export const productsPath = '/api/v1/products?pageSize=100'
export const productPath = (id: number) => `/api/v1/products/${id}`

export function getProducts(): Promise<PagedResponse<ProductResponse>> {
  return api.get<PagedResponse<ProductResponse>>(productsPath)
}

export function getProduct(id: number): Promise<ProductResponse> {
  return api.get<ProductResponse>(productPath(id))
}
