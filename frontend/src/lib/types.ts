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

export type User = {
  id: number
  email: string
  firstName: string
  lastName: string | null
  role: 'USER' | 'ADMIN'
  handle: string
  bio: string | null
  avatarColor: string | null
  lang: string
  points: number
}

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
  pointsBalance: number
  pointsUsed: number
  pointsDiscount: number
  pointsToEarn: number
}

export type OrderStatus = 'PENDING_PAYMENT' | 'PAID' | 'ASSEMBLING' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED'

export type OrderItem = {
  setId: number | null
  slug: string
  setNumber: string
  name: string
  imageUrl: string | null
  unitPrice: number
  quantity: number
}

export type Order = {
  number: string
  status: OrderStatus
  createdAt: string
  items: OrderItem[]
  subtotal: number
  discount: number
  shipping: number
  total: number
  promoCode: string | null
  fullName: string
  phone: string
  city: string
  street: string
  postalCode: string
  country: string
  deliveryMethod: string
  paymentMethod: 'card' | 'stripe' | null
  paymentLast4: string | null
  trackingNumber: string | null
  pointsUsed: number
  pointsDiscount: number
  pointsEarned: number
  timeline: { status: OrderStatus; at: string }[]
  cancellable: boolean
}

export type CheckoutResult = { order: Order; paymentUrl: string | null }

export type ShopConfig = {
  currency: string
  stripeEnabled: boolean
  shippingCost: number
  expressCost: number
  freeShippingThreshold: number
  loyalty: { perEuro: number; pointValue: number; welcomeBonus: number; reviewBonus: number }
}

export type Address = {
  id: number
  label: string
  fullName: string
  phone: string
  country: string
  city: string
  street: string
  postalCode: string
  preferred: boolean
}

export type PointsReason = 'WELCOME' | 'PURCHASE' | 'REVIEW' | 'REDEEM' | 'REFUND'

export type Points = {
  balance: number
  balanceValue: number
  perEuro: number
  pointValue: number
  reviewBonus: number
  history: { amount: number; reason: PointsReason; reference: string | null; createdAt: string }[]
}

export type WishlistEntry = {
  set: SetCard
  priceWhenAdded: number | null
  notifyPrice: boolean
  notifyStock: boolean
  addedAt: string
}

export type Collector = { handle: string; name: string; avatarColor: string | null }

export type CollectorProfile = {
  collector: Collector
  bio: string | null
  joinedAt: string
  followers: number
  following: number
  sets: number
  pieces: number
  posts: number
  likes: number
  followedByMe: boolean
  me: boolean
}

export type TopCollector = { collector: Collector; sets: number; followers: number }

export type Post = {
  id: number
  author: Collector
  set: { id: number; slug: string; setNumber: string; name: string; imageUrl: string | null } | null
  caption: string | null
  image: string
  likeCount: number
  likedByMe: boolean
  mine: boolean
  createdAt: string
}

export type Suggestions = {
  query: string
  sets: { id: number; slug: string; setNumber: string; name: string; imageUrl: string | null; price: number; oldPrice: number | null; theme: ThemeRef }[]
  themes: ThemeRef[]
  collectors: Collector[]
}
