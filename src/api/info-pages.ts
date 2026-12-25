import { api } from './client'

export interface InfoPageData {
  id: number
  slug: string
  title: string
  content: string
  order: number
  updatedAt: string
}

export const infoPagePath = (slug: string) => `/api/v1/info/${slug}`

export const getInfoPage = (slug: string) =>
  api.get<InfoPageData>(infoPagePath(slug))
