const money = new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'EUR' })
const number = new Intl.NumberFormat('ru-RU')

export const formatPrice = (v: number) => money.format(v)
export const formatNumber = (v: number) => number.format(v)

export function plural(n: number, one: string, few: string, many: string) {
  const mod10 = n % 10
  const mod100 = n % 100
  if (mod10 === 1 && mod100 !== 11) return one
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return few
  return many
}

export const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' })
