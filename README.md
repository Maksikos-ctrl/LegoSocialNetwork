# BrickHouse: a LEGO set store

A complete online store for LEGO sets. It has a catalog with filters, set pages, reviews, a wishlist, a cart, checkout with promo codes, and an account page with order history. The frontend is animated with Motion and the backend runs on Spring Boot.

## Stack

| Part | Technologies |
|---|---|
| Backend (`backend/`) | Java 21, Spring Boot 4.2, Spring Security 7 + JWT, Spring Data JPA (Hibernate 7), PostgreSQL, springdoc OpenAPI, virtual threads |
| Frontend (`frontend/`) | React 19, TypeScript 7, Vite 8, Tailwind CSS 4, Motion (framer-motion), TanStack Query, Zustand, React Router 7 |
| Infrastructure | Docker Compose (Postgres + API + nginx), GitHub Actions |

## Quick start

### Everything in Docker

```bash
docker compose up --build
```

- Site: http://localhost:3000
- API and Swagger: http://localhost:8088/api/v1/swagger-ui.html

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

## What's inside

**Catalog.** 50 real sets across 14 themes (Star Wars, Technic, Icons, Harry Potter, Marvel, Ideas and more), with their real set numbers, piece counts and release years. Images come from the Rebrickable CDN. Prices are based on euro retail prices, and some sets are on sale. The data lives in `backend/src/main/resources/data/catalog.json` and is loaded into an empty database on startup.

**Rebrickable import.** To pull in more sets from the [Rebrickable API](https://rebrickable.com/api/), get a free key and start with `REBRICKABLE_API_KEY=... REBRICKABLE_IMPORT=true`. By default this imports the themes listed in `app.rebrickable.theme-ids`. Admins can also call `POST /admin/import/rebrickable/{themeId}`. Rebrickable has no prices, so a price is estimated from the piece count.

**Buying.** The cart is stored in the browser, and the server recalculates it (`POST /cart/quote`): prices, stock, promo code and delivery (€4.99, free over €99). Placing an order (`POST /orders`) checks stock, deducts it and stores a snapshot of the prices. Payment is a demo: only the last 4 digits of the card are stored.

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
| POST/PUT/DELETE | `/admin/sets/**`, `/admin/import/**` | admin |

`GET /sets` accepts `q`, `theme` (repeatable), `minPrice`, `maxPrice`, `minPieces`, `maxPieces`, `age`, `onSale`, `inStock`, `sort` (`popular`, `newest`, `price-asc`, `price-desc`, `rating`, `pieces`, `name`), `page` and `size`.

## Environment variables

| Variable | Default |
|---|---|
| `DB_URL`, `DB_USER`, `DB_PASSWORD` | `jdbc:postgresql://localhost:5432/brickhouse`, `brickhouse`, `brickhouse` |
| `JWT_SECRET` | a dev key (change it in production: base64, 256 bits) |
| `CORS_ORIGINS` | `http://localhost:5173,...` |
| `REBRICKABLE_API_KEY`, `REBRICKABLE_IMPORT` | empty, `false` |
| `VITE_API_URL` (frontend) | `/api/v1` |

## Tests

```bash
cd backend && ./mvnw test      # API integration tests on H2
cd frontend && npm run build   # type check and build
```

---

LEGO® is a trademark of the LEGO Group, which does not sponsor or endorse this project.
