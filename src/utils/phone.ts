export function phoneDigits(formatted: string): string {
  return formatted.replace(/\D/g, '')
}

/** Shows any usual spelling (0671234567, 380671234567) as +380 67 123 45 67. */
export function formatPhone(raw: string): string {
  const digits = phoneDigits(raw)
    .replace(/^8?0/, '380')
    // The field starts with +380, so people often type or paste the prefix (or a leading 0) again
    .replace(/^380(?:380|0)/, '380')
    .slice(0, 12)
  const groups = [digits.slice(0, 3), digits.slice(3, 5), digits.slice(5, 8), digits.slice(8, 10), digits.slice(10)]
  return '+' + groups.filter(Boolean).join(' ')
}
