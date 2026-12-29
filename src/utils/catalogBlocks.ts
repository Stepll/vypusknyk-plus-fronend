/** Wide cards go one under another, tiles go in rows that are always full */
export type CatalogBlock<T> =
  | { kind: 'wide'; items: T[] }
  | { kind: 'tiles'; rows: T[][] }

/** Fewer cards of one kind in a row look like a mistake, not like a shelf */
const MIN_RUN = 3
const MAX_IN_ROW = 4

interface Run<T> { wide: boolean; items: T[] }

function toRuns<T>(items: T[], isWide: (item: T) => boolean): Run<T>[] {
  const runs: Run<T>[] = []
  for (const item of items) {
    const wide = isWide(item)
    const last = runs[runs.length - 1]
    if (last?.wide === wide) last.items.push(item)
    else runs.push({ wide, items: [item] })
  }
  return runs
}

/**
 * Moves the cards of a short run to the nearest run of the same kind, past as few cards as possible.
 * Then the runs around the empty place meet and become one.
 */
function joinShortRuns<T>(runs: Run<T>[]): Run<T>[] {
  const i = runs.findIndex((run, k) =>
    run.items.length < MIN_RUN && (k >= 2 || k + 2 < runs.length))
  if (i === -1) return runs

  const before = runs[i - 2] ? runs[i - 1].items.length : Infinity
  const after = runs[i + 2] ? runs[i + 1].items.length : Infinity
  const items = runs[i].items
  const next = runs.map(run => ({ ...run }))
  if (before <= after) next[i - 2].items = [...next[i - 2].items, ...items]
  else next[i + 2].items = [...items, ...next[i + 2].items]
  next.splice(i, 1)

  const joined = next.reduce<Run<T>[]>((done, run) => {
    const last = done[done.length - 1]
    if (last?.wide === run.wide) last.items = [...last.items, ...run.items]
    else done.push(run)
    return done
  }, [])
  return joinShortRuns(joined)
}

/** 7 tiles are 4 + 3 and 5 are 3 + 2, so the last row has no empty place */
function toRows<T>(items: T[]): T[][] {
  const count = Math.ceil(items.length / MAX_IN_ROW)
  const rows: T[][] = []
  let start = 0
  for (let row = 0; row < count; row++) {
    const size = Math.ceil((items.length - start) / (count - row))
    rows.push(items.slice(start, start + size))
    start += size
  }
  return rows
}

/** Puts the cards on the page close to their order in the list, but without empty places and lonely wide cards */
export function catalogBlocks<T>(items: T[], isWide: (item: T) => boolean): CatalogBlock<T>[] {
  return joinShortRuns(toRuns(items, isWide)).map(run => run.wide
    ? { kind: 'wide', items: run.items }
    : { kind: 'tiles', rows: toRows(run.items) })
}
