export interface ClassGroup {
  className: string
  names: string
}

export interface NamesData {
  school: string
  groups: ClassGroup[]
}

/** Names of the list, one per line, without empty lines */
export const splitNames = (list: string): string[] =>
  list.split('\n').map(s => s.trim()).filter(Boolean)

export const countNames = (groups: ClassGroup[]): number =>
  groups.reduce((total, g) => total + splitNames(g.names).length, 0)
