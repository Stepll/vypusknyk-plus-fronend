import { api } from './client'
import type { RibbonEmblemResponse } from './types'

/** With hidden ones for ribbons made earlier: their emblem may be no longer offered */
export function getRibbonEmblems(withHidden = false): Promise<RibbonEmblemResponse[]> {
  return api.get<RibbonEmblemResponse[]>(`/api/v1/ribbon-emblems${withHidden ? '?withHidden=true' : ''}`)
}
