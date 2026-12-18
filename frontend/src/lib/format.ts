import { localeOf, useLang } from '../i18n'

const locale = () => localeOf(useLang.getState().lang)

export const formatPrice = (v: number, digits = 2) =>
  new Intl.NumberFormat(locale(), { style: 'currency', currency: 'EUR', minimumFractionDigits: digits, maximumFractionDigits: digits }).format(v)

export const formatNumber = (v: number) => new Intl.NumberFormat(locale()).format(v)

export const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString(locale(), { day: 'numeric', month: 'long', year: 'numeric' })

export const formatDateTime = (iso: string) =>
  new Date(iso).toLocaleString(locale(), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
