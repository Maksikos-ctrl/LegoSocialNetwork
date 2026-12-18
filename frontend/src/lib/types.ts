export type ThemeRef = { slug: string; name: string; color: string }

export type Theme = ThemeRef & { id: number; tagline: string; setCount: number }

export type SetCard = {
  id: number
  setNumber: string
  slug: string
  name: string
  theme: ThemeRef
  releaseYear: number
  pieces: number
  minifigs: number
  ageMin: number
  price: number
  oldPrice: number | null
  discountPercent: number
  stock: number
  imageUrl: string | null
  featured: boolean
  exclusive: boolean
  isNew: boolean
  rating: number
  reviewCount: number
}

export type SetDetails = { set: SetCard; description: string; related: SetCard[] }

export type Page<T> = {
  content: T[]
  page: number
  size: number
  totalElements: number
  totalPages: number
  first: boolean
  last: boolean
}

export type Facets = { minPrice: number; maxPrice: number; maxPieces: number; themes: Theme[] }

export type Review = { id: number; author: string; rating: number; title: string; body: string; createdAt: string }

export type User = { id: number; email: string; firstName: string; lastName: string | null; role: 'USER' | 'ADMIN' }

export type AuthResponse = { token: string; user: User }

export type QuoteLine = {
  setId: number; slug: string; name: string; imageUrl: string | null
  unitPrice: number; quantity: number; available: number; lineTotal: number
}

export type Quote = {
  items: QuoteLine[]
  subtotal: number
  discount: number
  shipping: number
  total: number
  promoCode: string | null
  promoPercent: number | null
  freeShippingThreshold: number
  currency: string
}

export type OrderStatus = 'PAID' | 'ASSEMBLING' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED'

export type Order = {
  number: string
  status: OrderStatus
  createdAt: string
  items: { slug: string; setNumber: string; name: string; imageUrl: string | null; unitPrice: number; quantity: number }[]
  subtotal: number
  discount: number
  shipping: number
  total: number
  promoCode: string | null
  fullName: string
  city: string
  street: string
  postalCode: string
  country: string
  deliveryMethod: string
  paymentLast4: string
}
