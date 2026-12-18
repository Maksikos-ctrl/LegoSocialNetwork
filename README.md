# BrickHouse: a LEGO set store

A complete online store for LEGO sets. It has a catalog with instant search, set comparison, reviews, a wishlist with price-drop alerts, Stripe checkout, loyalty points, a collector community with build photos, dark mode, and it installs as a PWA. The frontend is animated with Motion and the backend runs on Spring Boot.

## Stack

| Part | Technologies |
|---|---|
| Backend (`backend/`) | Java 21, Spring Boot 4.2, Spring Security 7 + JWT, Spring Data JPA (Hibernate 7), PostgreSQL, springdoc OpenAPI, virtual threads |
| Frontend (`frontend/`) | React 19, TypeScript 7, Vite 8, Tailwind CSS 4, Motion (framer-motion), TanStack Query, Zustand, React Router 7 |
| Mobile app (`mobile/`) | Expo SDK 58, React Native 0.88, Expo Router, TanStack Query, Zustand, expo-secure-store |
| Infrastructure | Docker Compose (Postgres + API + nginx), GitHub Actions |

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

**Extras.** The home page shows recently viewed sets, and set pages have a share button (native share sheet on phones, copy link elsewhere).

**Promo codes:** `BRICK10` (10% off) and `WELCOME15` (15% off). Configure them in `application.yml`.

**Default admin:** `admin@brickhouse.dev` / `admin12345` (override with `ADMIN_EMAIL` and `ADMIN_PASSWORD`). Admins can create, update and delete sets through `/admin/sets`.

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
| `UPLOADS_DIR` | `./uploads` (build photos) |
| `DEMO_ORDER_PROGRESS` | `true` (orders move along the timeline by themselves) |
| `VITE_API_URL` (frontend) | `/api/v1` |

## Tests

```bash
cd backend && ./mvnw test      # API integration tests on H2
cd frontend && npm run build   # type check and build
cd mobile && npm run typecheck # mobile app type check
```

---

LEGO® is a trademark of the LEGO Group, which does not sponsor or endorse this project.
