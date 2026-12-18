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
  unitPrice: number; quantity: number; available: number; lineTotal: number; partId: number | null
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
  slug: string | null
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
  commentCount: number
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

// ---- notifications, chat, comments ----------------------------------------

export type NotificationType =
  | 'FOLLOW' | 'LIKE' | 'COMMENT' | 'MOC_LIKE' | 'DEAL_REQUEST' | 'DEAL_ACCEPTED' | 'DEAL_DECLINED'
  | 'DEAL_COMPLETED' | 'DEAL_CANCELLED' | 'REVIEW'

export type AppNotification = {
  id: number; type: NotificationType; actor: Collector | null; subject: string | null; link: string | null
  read: boolean; createdAt: string
}

export type Inbox = { items: AppNotification[]; unread: number }

export type Conversation = {
  id: number; with: Collector; online: boolean; lastText: string | null; lastMine: boolean
  lastMessageAt: string; unread: number
}

export type ChatMessage = { id: number; conversationId: number; sender: string; mine: boolean; text: string; sentAt: string }

export type ChatThread = { id: number; with: Collector; online: boolean; messages: ChatMessage[]; more: boolean }

export type CommentTarget = 'post' | 'moc' | 'listing'

export type CommentItem = { id: number; author: Collector; text: string; mine: boolean; createdAt: string }

// ---- MOCs -----------------------------------------------------------------

export type BaseSetRef = { id: number; slug: string; setNumber: string; name: string; imageUrl: string | null }

export type MocCard = {
  id: number; slug: string; title: string; image: string | null; author: Collector; baseSet: BaseSetRef | null
  difficulty: 'easy' | 'medium' | 'hard'; pieces: number; lots: number; partsPrice: number; likeCount: number
  likedByMe: boolean; comments: number; palette: string[]; createdAt: string
}

export type MocPart = {
  id: number | null; partNumber: string; name: string; color: string; colorHex: string; quantity: number; unitPrice: number
}

export type MocDetails = { moc: MocCard; description: string | null; steps: string[]; parts: MocPart[]; mine: boolean }

export type ParsedParts = { parts: MocPart[]; pieces: number; total: number }

// ---- marketplace ----------------------------------------------------------

export type ListingCondition = 'SEALED' | 'COMPLETE' | 'INCOMPLETE'
export type ListingKind = 'SALE' | 'TRADE' | 'SALE_OR_TRADE'
export type ListingStatus = 'ACTIVE' | 'RESERVED' | 'SOLD' | 'WITHDRAWN'

export type SellerStats = { rating: number; reviews: number; sales: number }

export type Listing = {
  id: number; set: SetCard; seller: Collector; sellerStats: SellerStats; condition: ListingCondition; kind: ListingKind
  price: number | null; retailPrice: number; wants: string | null; description: string | null; location: string | null
  image: string | null; status: ListingStatus; mine: boolean; comments: number; createdAt: string
}

export type DealStatus = 'REQUESTED' | 'ACCEPTED' | 'DECLINED' | 'COMPLETED' | 'CANCELLED'

export type Deal = {
  id: number; listingId: number; setName: string; setSlug: string; imageUrl: string | null; buyer: Collector
  seller: Collector; iAmSeller: boolean; type: 'BUY' | 'TRADE'; price: number | null; message: string | null
  status: DealStatus; rating: number | null; review: string | null; createdAt: string
}

export type SellerProfile = {
  seller: Collector; stats: SellerStats; listings: Listing[]
  reviews: { buyer: Collector; rating: number; review: string | null; setName: string; at: string }[]
}

export type MyMarket = { listings: Listing[]; deals: Deal[] }

// ---- gift helper ----------------------------------------------------------

export type GiftAnswer = { picks: { set: SetCard; reason: string }[]; summary: string; ai: boolean }

// ---- admin ----------------------------------------------------------------

export type Kpi = { value: number; change: number | null }

export type AdminStats = {
  days: number; revenue: Kpi; orders: Kpi; averageOrder: Kpi; newCustomers: Kpi
  series: { date: string; revenue: number; orders: number }[]
  topSets: { name: string | null; slug: string | null; imageUrl: string | null; quantity: number; revenue: number }[]
  themes: { theme: string; color: string; revenue: number }[]
  byStatus: Record<OrderStatus, number>
  lowStock: SetCard[]; pendingDeals: number; totalUsers: number
}

export type AdminOrderRow = {
  number: string; customer: string; email: string; status: OrderStatus; items: number; total: number
  paymentMethod: string | null; createdAt: string
}

export type AdminUserRow = {
  id: number; email: string; name: string; handle: string; role: 'USER' | 'ADMIN'; points: number; blocked: boolean
  orders: number; spent: number; createdAt: string
}

export type SetEdit = {
  id: number | null; setNumber: string; slug?: string; name: string; themeSlug: string; releaseYear: number; pieces: number
  minifigs: number; ageMin: number; price: number; oldPrice: number | null; stock: number; imageUrl: string | null
  description: string | null; featured: boolean; exclusive: boolean; soldCount?: number
}
