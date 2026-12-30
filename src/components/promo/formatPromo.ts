export function formatDiscount(type: 'Percentage' | 'FixedAmount', value: number) {
  return type === 'Percentage' ? `−${value}%` : `−${value} грн`
}

/** Day and month: a promotion is never far away */
export function formatDay(iso: string) {
  return new Date(iso).toLocaleDateString('uk-UA', { day: 'numeric', month: 'long' })
}
