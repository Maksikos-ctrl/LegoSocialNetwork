import { localeOf, useLang } from '../i18n'

const locale = () => localeOf(useLang.getState().lang)

export const formatPrice = (v: number) =>
  new Intl.NumberFormat(locale(), { style: 'currency', currency: 'EUR' }).format(v)

export const formatNumber = (v: number) => new Intl.NumberFormat(locale()).format(v)

export const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString(locale(), { day: 'numeric', month: 'long', year: 'numeric' })
