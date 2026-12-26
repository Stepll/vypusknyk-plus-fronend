import type { OrderStatusResponse } from '../api/types'

export function statusColor(statuses: OrderStatusResponse[], name: string): string {
  return statuses.find(s => s.name === name)?.color ?? '#9ca3af'
}

/** Steps of the progress line. Statuses with the same order, like "delivered" and "returned", are one step. */
export function statusSteps(statuses: OrderStatusResponse[], name: string): OrderStatusResponse[] {
  const current = statuses.find(s => s.name === name)
  return statuses
    .filter(s => s.sortOrder === current?.sortOrder
      ? s === current
      : statuses.find(x => x.sortOrder === s.sortOrder) === s)
    .sort((a, b) => a.sortOrder - b.sortOrder)
}

export const isFinalStatus = (statuses: OrderStatusResponse[], name: string) =>
  statuses.some(s => s.name === name && s.isFinal)
