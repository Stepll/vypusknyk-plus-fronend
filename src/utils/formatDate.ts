/** For example: 20 грудня 2026 */
export const formatDate = (date: string | Date) =>
  new Date(date).toLocaleDateString('uk-UA', { day: 'numeric', month: 'long', year: 'numeric' }).replace(' р.', '')
