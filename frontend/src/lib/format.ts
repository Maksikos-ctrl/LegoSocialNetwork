const money = new Intl.NumberFormat('en-IE', { style: 'currency', currency: 'EUR' })
const number = new Intl.NumberFormat('en-US')

export const formatPrice = (v: number) => money.format(v)
export const formatNumber = (v: number) => number.format(v)

export const plural = (n: number, one: string, many: string) => (n === 1 ? one : many)

export const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
