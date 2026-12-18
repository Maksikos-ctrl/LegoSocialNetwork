# BrickHouse: a LEGO set store

A complete online store for LEGO sets, with a community around it. It has a catalog with instant search, set comparison, reviews, a wishlist with price-drop alerts, Stripe checkout, loyalty points, collector profiles with build photos, MOC builds with parts lists, a marketplace for used sets, chat and live notifications, an AI gift finder and an admin panel. It speaks English, Slovak, Czech and Russian, has a dark theme and installs as a PWA, and there is a mobile app for iPhone and Android. The frontend is animated with Motion and the backend runs on Spring Boot.

[Screenshots](#screenshots) · [Stack](#stack) · [Quick start](#quick-start) · [What's inside](#whats-inside) · [API](#api) · [Environment variables](#environment-variables) · [Tests](#tests) · [Deploy](docs/DEPLOY.md) · [Mobile app](mobile/README.md)

## Screenshots

### Website

| Home | Catalog (Russian, dark theme) |
|---|---|
| ![Home page](docs/screenshots/web-home.png) | ![Catalog in Russian with the dark theme](docs/screenshots/web-catalog-ru-dark.png) |
| **Set page** | **Themes (Slovak)** |
| ![Set page](docs/screenshots/web-set.png) | ![Themes page in Slovak](docs/screenshots/web-themes-sk.png) |
| **MOC builds (dark theme)** | **MOC page with its parts list** |
| ![MOC builds in the dark theme](docs/screenshots/web-mocs-dark.png) | ![MOC page](docs/screenshots/web-moc.png) |
| **Marketplace** | **Gift finder (Czech)** |
| ![Marketplace](docs/screenshots/web-market.png) | ![Gift finder in Czech](docs/screenshots/web-gift-cs.png) |
| **Admin: dashboard** | **Admin: orders (dark theme)** |
| ![Admin dashboard](docs/screenshots/web-admin.png) | ![Admin orders in the dark theme](docs/screenshots/web-admin-orders-dark.png) |

<details>
<summary>Home page in Russian with the dark theme</summary>

![Home page in Russian with the dark theme](docs/screenshots/web-home-ru-dark.png)

</details>

### Mobile app

| Shop | Set | Cart | Shop (Russian, dark) | Account (dark) | Community (Slovak) |
|---|---|---|---|---|---|
| <img src="docs/screenshots/mobile-shop.png" width="160" alt="Shop tab"> | <img src="docs/screenshots/mobile-set.png" width="160" alt="Set screen"> | <img src="docs/screenshots/mobile-cart.png" width="160" alt="Cart"> | <img src="docs/screenshots/mobile-shop-ru-dark.png" width="160" alt="Shop in Russian with the dark theme"> | <img src="docs/screenshots/mobile-account-dark.png" width="160" alt="Account in the dark theme"> | <img src="docs/screenshots/mobile-community-sk.png" width="160" alt="Community in Slovak"> |

The screenshots come from a local run with the demo data (`DEMO_COMMUNITY=true`). The mobile ones are the app's web build (`npm run web`) at phone size.

## Stack

| Part | Technologies |
|---|---|
| Backend (`backend/`) | Java 21, Spring Boot 4.2, Spring Security 7 + JWT, Spring Data JPA (Hibernate 7), PostgreSQL, springdoc OpenAPI, virtual threads |
| Frontend (`frontend/`) | React 19, TypeScript 7, Vite 8, Tailwind CSS 4, Motion (framer-motion), TanStack Query, Zustand, React Router 7 |
| Mobile app (`mobile/`) | Expo SDK 58, React Native 0.88, Expo Router, TanStack Query, Zustand, expo-secure-store |
| Infrastructure | Docker Compose (Postgres + API + nginx + MailDev), Caddy with automatic HTTPS in production, GitHub Actions (CI and deploy) |

## Quick start

### Everything in Docker

```bash
docker compose up --build
```

- Site: http://localhost:3000
- API and Swagger: http://localhost:8088/api/v1/swagger-ui.html
- Emails the shop sends (MailDev): http://localhost:1080

### Local development without Docker

```bash
# backend on in-memory H2, nothing to install
cd backend
./mvnw spring-boot:run -Dspring-boot.run.profiles=local

# frontend (in another terminal), proxies /api to :8088
cd frontend
npm install
npm run dev        # http://localhost:5173
```

To work against Postgres, start just the database with `docker compose up postgres` and run the backend without the `local` profile.

### Mobile app

```bash
cd mobile
npm install
npm start          # Expo: iOS simulator, Android emulator or Expo Go on your phone
```

The app uses the same API and accounts as the website. In development it finds the backend on the computer that runs `npm start` (port 8088); set `EXPO_PUBLIC_API_URL` to use another server. See [mobile/README.md](mobile/README.md).

### Production

`docker-compose.prod.yml` runs the shop behind Caddy with automatic HTTPS, and the `Deploy` workflow ships every green `master` to the server. Setup takes about 15 minutes: see [docs/DEPLOY.md](docs/DEPLOY.md).

## What's inside

**Catalog.** 50 real sets across 14 themes (Star Wars, Technic, Icons, Harry Potter, Marvel, Ideas and more), with their real set numbers, piece counts and release years. Images come from the Rebrickable CDN. Prices are based on euro retail prices, and some sets are on sale. The data lives in `backend/src/main/resources/data/catalog.json` and is loaded into an empty database on startup.

**Rebrickable import.** To pull in more sets from the [Rebrickable API](https://rebrickable.com/api/), get a free key and start with `REBRICKABLE_API_KEY=... REBRICKABLE_IMPORT=true`. By default this imports the themes listed in `app.rebrickable.theme-ids`. Admins can also call `POST /admin/import/rebrickable/{themeId}`. Rebrickable has no prices, so a price is estimated from the piece count.

**Buying.** The cart is stored in the browser, and the server recalculates it (`POST /cart/quote`): prices, stock, promo code, loyalty points and delivery (courier €4.99 and free over €99, express €9.99, pickup free). Placing an order (`POST /orders`) checks stock, reserves it and stores a snapshot of the prices. Checkout can fill in a saved address and save a new one.

**Payments.** With `STRIPE_SECRET_KEY` set, checkout creates a [Stripe Checkout](https://docs.stripe.com/payments/checkout) session (line items, shipping and discounts as a one-off coupon) and redirects there. The order waits in `PENDING_PAYMENT`; it becomes `PAID` when the customer returns (`POST /orders/{n}/confirm` verifies the session) or when Stripe calls the webhook `POST /payments/stripe/webhook` (`checkout.session.completed`, `checkout.session.expired`). Unpaid orders are cancelled after two hours and their stock is released. Use test keys (`sk_test_...`); for local webhooks run `stripe listen --forward-to localhost:8088/api/v1/payments/stripe/webhook` and put the printed `whsec_...` into `STRIPE_WEBHOOK_SECRET`. Without a key the shop falls back to a built-in demo card form that stores only the last 4 digits.

**Orders.** Every order has a timeline (paid, packing, shipped with a tracking number, delivered). With `DEMO_ORDER_PROGRESS=true` (the default) orders move along it by themselves after 1, 3 and 10 minutes, so the demo feels alive. Orders can be cancelled until they are packed: stock and points are returned. "Buy again" puts an old order back into the cart.

**Emails.** Welcome, order confirmation, shipped, cancelled, price drop and back in stock. They are HTML, in the customer's language (chosen in the profile), and are sent after the transaction commits, off the request thread. With `MAIL_ENABLED=false` (the default outside Docker) they are only written to the log.

**Wishlist.** Guests keep it in the browser; after sign-in it is merged into the account. Each saved set has its own price-drop and back-in-stock email switches. Alerts fire when an admin lowers a price or restocks a set (`PUT /admin/sets/{id}`), or when a cancelled order brings a sold-out set back.

**Loyalty points.** 200 points on sign-up, 1 point per euro paid for goods, 50 per review. At checkout 100 points = €1 off (points never bring the goods total below €1). The account page shows the balance and full history.

**Community.** Every customer gets a public collector profile (`/u/{handle}`) with their collection, build photos, followers and likes. Bought sets land in the collection automatically, and any set can be marked with "I own this". Photos (JPEG, PNG, WebP up to 6 MB, checked by their content) are stored in `UPLOADS_DIR` and served from `/api/v1/files/...`. The community page has a feed for everyone or only people you follow, and a list of top collectors. Set pages show build photos of that set.

**Search and compare.** The search box suggests sets (by name, theme or set number), themes and collectors as you type, with keyboard navigation. Up to three sets can be compared side by side, with the best price, piece count, price per piece and rating highlighted.

**Dark mode and PWA.** The theme follows the system until you flip it in the header. The site has a web manifest, icons and a service worker: it can be installed on a phone or desktop, and the catalog and visited pages keep working offline.

**Languages.** The site is available in English (default), Slovak, Czech and Russian. On the first visit the language is picked from the browser settings, and visitors can switch it in the header. The choice is remembered. Prices and dates are formatted for the selected language. The frontend sends `Accept-Language`, and the API answers in that language: error and validation messages come from `messages_*.properties`, and set descriptions and theme taglines come from translations stored in the database. UI texts live in `frontend/src/i18n/` (`en.ts`, `sk.ts`, `cs.ts`, `ru.ts`). TypeScript checks that every language has every key. To add a language, add a dictionary, list it in `i18n/index.ts` and add a `messages_xx.properties` file.

**Admin panel** (`/admin`, admins only). A dashboard for 7, 30 or 90 days: revenue, orders, average order and new customers, each compared with the previous period; revenue and orders by day (hover or arrow keys for exact values, and a table view), revenue by theme, best sellers, orders by status, sets running low, open marketplace deals. Tabs for orders (search, filter by status, move an order along its timeline or cancel it with a refund), sets (search, edit, add, delete; lowering a price or restocking sends wishlist alerts) and customers (search, see spending, make admin, block; a blocked account cannot sign in).

**MOC builds** (`/mocs`). Collectors share their own models: a photo, a story, difficulty, building steps and a parts list. The list is pasted as plain lines (`3001 Red 4`) or a BrickLink / Rebrickable CSV and checked as you type, with known part names, 40+ LEGO colours and a price per part. Without a photo the card shows a mosaic in the build's colours. On a MOC page you enter how many of each part you already have, and "Buy missing parts" puts only the rest into the normal cart (part lines go through the same quote and checkout as sets). A MOC can name the set it was built from; set pages list those alternate builds.

**Marketplace** (`/market`). Collectors list used or sealed sets for sale, swap or both, with condition, price (a suggestion based on the shop price), what they would swap for, a photo and a city. A buyer sends a request (or a swap offer), the seller accepts (the listing is reserved and other requests are declined) or declines, the buyer marks the set as received (it moves into their collection) and rates the seller from 1 to 5. Seller pages show the average rating, completed deals and reviews. Set pages show how many used offers there are and from what price.

**Chat, comments and live notifications.** Private messages between collectors (`/messages`, or "Message" on a profile or listing). Comments on build photos, MOCs and listings. Notifications for new followers, likes, comments, deal requests and their outcome, and reviews. Notifications and messages arrive instantly over one server-sent events stream (`GET /notifications/stream`), and the header shows unread counts.

**Gift finder** (`/gift`). Age, budget, interests in free text (any of the four languages) and an occasion. The server shortlists sets that are in stock, fit the budget and age, and match the interests; with `ANTHROPIC_API_KEY` set, Claude (`claude-opus-5-5` by default) picks up to four and writes a short reason for each, in the visitor's language. Its answer is checked against the shortlist. Without a key, or if the call fails, a built-in ranking answers instead, so the page always works. Requests are limited per visitor per minute.

**SEO and speed.** Every page sets its title, description, canonical link, `hreflang` alternates (`?lang=sk|cs|ru`), Open Graph tags and, where it fits, JSON-LD (`Product` with price, stock and rating on set pages, `WebSite` with search on the home page). `npm run build` prerenders the public pages to static HTML that the browser hydrates. With `PRERENDER_API_URL` pointing at a running API during the build, the pages get real data and every set and MOC page is prerendered too. The API generates `/sitemap.xml` and `/robots.txt` from the live catalog (nginx serves them at the site root). Only English ships with the first download; other languages load when chosen. Lighthouse on a local production build (mobile): performance 96–100, accessibility 100, SEO 100.

**Demo community.** With `DEMO_COMMUNITY=true` (the default, off in tests) an empty database also gets three demo collectors with MOCs, listings, completed deals, comments and two months of orders, so the dashboard, marketplace and MOC pages have something to show.

**Extras.** The home page shows recently viewed sets, and set pages have a share button (native share sheet on phones, copy link elsewhere).

**Promo codes:** `BRICK10` (10% off) and `WELCOME15` (15% off). Configure them in `application.yml`.

**Default admin:** `admin@brickhouse.dev` / `admin12345` (override with `ADMIN_EMAIL` and `ADMIN_PASSWORD`). Sign in and open `/admin` (also linked from the account page).

## API

Base path `/api/v1`. The full schema is in Swagger UI.

| Method | Path | Access |
|---|---|---|
| POST | `/auth/register`, `/auth/login` | everyone |
| GET | `/auth/me` | signed-in user |
| GET | `/themes`, `/sets`, `/sets/featured`, `/sets/facets`, `/sets/{slug}` | everyone |
| GET/POST | `/sets/{slug}/reviews` | read: everyone, write: signed-in user |
| POST | `/cart/quote` | everyone |
| GET/POST | `/orders`, `/orders/{number}` | signed-in user |
| POST | `/orders/{number}/cancel`, `/orders/{number}/pay`, `/orders/{number}/confirm` | signed-in user |
| GET | `/shop/config`, `/search/suggest?q=`, `/sets/by-ids?ids=` | everyone |
| POST | `/payments/stripe/webhook` | Stripe (signed) |
| GET/PUT | `/me/profile`, `/me/password`, `/me/points` | signed-in user |
| GET/POST/PUT/DELETE | `/me/addresses/**` | signed-in user |
| GET/PUT/DELETE/POST | `/me/wishlist/**` (`/merge` for the guest list) | signed-in user |
| GET/PUT/DELETE | `/me/collection/**` | signed-in user |
| GET | `/collectors/top`, `/collectors/{handle}`, `/collectors/{handle}/collection`, `/community/feed`, `/files/{name}` | everyone |
| POST/DELETE | `/collectors/{handle}/follow`, `/posts` (multipart), `/posts/{id}`, `/posts/{id}/like` | signed-in user |
| GET/POST | `/comments/{post\|moc\|listing}/{id}`; DELETE `/comments/{id}` | read: everyone, write: signed-in user |
| GET/POST | `/notifications`, `/notifications/read`, `/notifications/stream` (SSE) | signed-in user |
| GET/POST | `/chat/conversations`, `/chat/unread`, `/chat/with/{handle}`, `/chat/conversations/{id}`, `/chat/conversations/{id}/messages` | signed-in user |
| GET | `/mocs`, `/mocs/{slug}`, `/mocs/colors`, `/sets/{id}/mocs`; POST `/mocs/parts/preview` | everyone |
| POST/DELETE | `/mocs` (multipart), `/mocs/{slug}`, `/mocs/{slug}/like` | signed-in user |
| GET | `/market/listings`, `/market/listings/{id}`, `/market/offers/{setId}`, `/market/sellers/{handle}` | everyone |
| GET/POST/PATCH | `/market/me`, `/market/listings` (multipart), `/market/listings/{id}`, `/market/listings/{id}/deals`, `/market/deals/{id}/{accept\|decline\|cancel\|complete\|review}` | signed-in user |
| POST/GET | `/ai/gift`, `/ai/status` | everyone (rate limited) |
| GET | `/seo/sitemap.xml`, `/seo/robots.txt` | everyone |
| GET/PUT/PATCH | `/admin/stats`, `/admin/orders`, `/admin/orders/{number}/status`, `/admin/users`, `/admin/users/{id}`, `/admin/sets/{id}` | admin |
| POST/PUT/DELETE | `/admin/sets/**`, `/admin/import/**` | admin |

`GET /sets` accepts `q`, `theme` (repeatable), `minPrice`, `maxPrice`, `minPieces`, `maxPieces`, `age`, `onSale`, `inStock`, `sort` (`popular`, `newest`, `price-asc`, `price-desc`, `rating`, `pieces`, `name`), `page` and `size`.

## Environment variables

| Variable | Default |
|---|---|
| `DB_URL`, `DB_USER`, `DB_PASSWORD` | `jdbc:postgresql://localhost:5432/brickhouse`, `brickhouse`, `brickhouse` |
| `JWT_SECRET` | a dev key (change it in production: base64, 256 bits) |
| `CORS_ORIGINS` | `http://localhost:5173,...` |
| `REBRICKABLE_API_KEY`, `REBRICKABLE_IMPORT` | empty, `false` |
| `FRONTEND_URL` | `http://localhost:5173` (links in emails, Stripe return pages) |
| `STRIPE_SECRET_KEY`, `STRIPE_PUBLISHABLE_KEY`, `STRIPE_WEBHOOK_SECRET` | empty: demo card payment |
| `MAIL_ENABLED`, `MAIL_FROM` | `false`, `BrickHouse <shop@brickhouse.dev>` |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD` | `localhost`, `1025`, empty, empty |
| `SMTP_AUTH`, `SMTP_STARTTLS` | `false`, `false` (set both `true` for a real SMTP server on port 587) |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | `admin@brickhouse.dev`, `admin12345` (change in production) |
| `UPLOADS_DIR` | `./uploads` (build photos) |
| `DEMO_ORDER_PROGRESS` | `true` (orders move along the timeline by themselves) |
| `ANTHROPIC_API_KEY` | empty: the gift finder uses its built-in ranking |
| `AI_MODEL`, `AI_EFFORT` | `claude-opus-5-5`, `low` |
| `DEMO_COMMUNITY` | `true` (demo collectors, MOCs, listings and order history in an empty database) |
| `VITE_API_URL` (frontend) | `/api/v1` |
| `VITE_SITE_URL` (frontend build) | the page's own address (canonical links, Open Graph) |
| `PRERENDER_API_URL` (frontend build) | empty: prerender page shells only |

## Tests

```bash
cd backend && ./mvnw test      # API integration tests on H2
cd frontend && npm run build   # type check, build and prerender
cd frontend && PRERENDER_API_URL=http://localhost:8088 npm run build   # prerender with real data
cd mobile && npm run typecheck # mobile app type check
```

---

LEGO® is a trademark of the LEGO Group, which does not sponsor or endorse this project.
