import { api } from './client'
import type { PagedResponse, ProductFacet, ProductResponse } from './types'

export const productPath = (id: number) => `/api/v1/products/${id}`
export const relatedPath = (id: number) => `/api/v1/products/${id}/related`
/** With words of a customer: only the products found by them */
export const facetsPath = (search: string) => '/api/v1/products/facets' + (search && `?${new URLSearchParams({ search })}`)
/** The most popular product of every category */
export const bestProductsPath = '/api/v1/products?onePerCategory=true'

/** A list by its address in the API, see catalogPath */
export function getProducts(path: string): Promise<PagedResponse<ProductResponse>> {
  return api.get<PagedResponse<ProductResponse>>(path)
}

export function getProduct(id: number): Promise<ProductResponse> {
  return api.get<ProductResponse>(productPath(id))
}

/** Up to four products like this one */
export function getRelated(id: number): Promise<ProductResponse[]> {
  return api.get<ProductResponse[]>(relatedPath(id))
}

/** How many products there are of every kind, for the filters */
export function getFacets(path: string): Promise<ProductFacet[]> {
  return api.get<ProductFacet[]>(path)
}
