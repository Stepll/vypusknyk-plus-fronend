/** Ukrainian plural: plural(2, ['стрічка', 'стрічки', 'стрічок']) → 'стрічки' */
export function plural(n: number, [one, few, many]: [string, string, string]): string {
  const tens = n % 100
  const ones = n % 10
  if (tens > 10 && tens < 20) return many
  if (ones === 1) return one
  return ones > 1 && ones < 5 ? few : many
}
