import { api } from './client'

export const pageContentPath = (slug: string) => `/api/v1/page-content/${slug}`

export async function getPageContent<T>(slug: string): Promise<T> {
  return api.get<T>(pageContentPath(slug))
}
