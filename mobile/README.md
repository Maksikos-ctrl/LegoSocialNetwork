# BrickHouse mobile app

The BrickHouse store for iPhone and Android, built with [Expo](https://expo.dev) (SDK 58, React Native 0.88) and Expo Router. It talks to the same Spring Boot API as the website, so the same account, cart rules, orders, points, wishlist and collector profile work in both places.

## What's in the app

| Tab / screen | What it does |
|---|---|
| **Shop** | Featured sets, instant search (sets by name, theme or number, plus matching collectors), theme chips, sort, "on sale" and "in stock" filters, infinite scroll, quick add to cart and wishlist |
| **Set page** | Photo, price and stock, pieces / minifigs / age / year, description in the chosen language, quantity and add to cart, share sheet, "I own this", build photos of the set, reviews (read and write, +50 points), related sets |
| **Community** | Feed of build photos (everyone or people you follow), top collectors, likes, delete your own photos, new post from the gallery or camera (optionally linked to a set) |
| **Collector page** | Profile, stats, follow / unfollow, collection and photos |
| **Wishlist** | Works for guests on the device; after sign-in it is merged into the account. Price-drop badge and per-set email alerts (price drop, back in stock) |
| **Cart** | Server-side quote (`POST /cart/quote`), stock check, promo codes (`BRICK10`, `WELCOME15`), free-delivery hint, points you will earn |
| **Checkout** | Saved addresses, delivery method (courier, express, pickup), pay with points, save address, demo card payment or Stripe Checkout in the in-app browser |
| **Order** | Live timeline (paid, packing, shipped with tracking, delivered), totals, pay a pending order, cancel, buy again |
| **Account** | Sign in / create account, points balance and history, orders, edit profile (name, username, bio, avatar colour), change password, sign out |
| **Settings** | Language (English, Slovenčina, Čeština, Русский; first launch follows the phone) and appearance (like the phone, light, dark) |

The JWT from `/auth/login` is stored in the iOS Keychain / Android Keystore through `expo-secure-store`. The cart, wishlist, language and theme are kept on the device with AsyncStorage. Every request sends `Accept-Language`, so server texts (set descriptions, errors) come back in the chosen language.

## Run it

1. Start the backend (from the repository root), for example without Docker:

   ```bash
   cd backend
   ./mvnw spring-boot:run -Dspring-boot.run.profiles=local
   ```

   or everything with `docker compose up --build`. The API listens on port 8088.

2. Start the app:

   ```bash
   cd mobile
   npm install
   npm start          # then press i (iOS simulator), a (Android emulator) or scan the QR code with Expo Go
   ```

   `npm run web` opens it in the browser at http://localhost:8081 (that origin is already allowed by the backend's CORS settings).

### Which API the app uses

- By default, in development the app calls the computer that runs `npm start`, on port 8088: `http://<your computer's IP>:8088/api/v1`. A real phone on the same Wi-Fi therefore reaches your local backend without any settings.
- To use another server, set `EXPO_PUBLIC_API_URL`, for example:

  ```bash
  EXPO_PUBLIC_API_URL=https://api.example.com/api/v1 npm start
  ```

  or put it in `mobile/.env.local`.

### Payments

Without `STRIPE_SECRET_KEY` on the backend, checkout uses the demo card form (any 12–19 digits). With Stripe configured, the app opens Stripe Checkout in the in-app browser after the order is placed; the order screen refreshes itself every 15 seconds and turns to "Paid" once Stripe's webhook reaches the backend.

## Checks

```bash
npm run typecheck                                   # TypeScript; also checks that every language has every key
npx expo export --platform android --platform ios   # bundles the app for both platforms
```

The same checks run in GitHub Actions (`mobile` job).

## Build for the stores

Use [EAS Build](https://docs.expo.dev/build/introduction/):

```bash
npx eas-cli@latest build --platform all
```

The bundle id / package name is `dev.brickhouse.app` (change it in `app.json`). For a release build point `EXPO_PUBLIC_API_URL` at an HTTPS backend.

## Layout

```
mobile/
  app.json               Expo config (name, icons, plugins, permissions)
  src/app/               screens (Expo Router: every file is a route)
    (tabs)/              Shop, Community, Wishlist, Cart, Account
    set/[slug].tsx       set page
    order/[number].tsx   order page
    collector/[handle].tsx
    checkout.tsx, auth.tsx, new-post.tsx, points.tsx, profile.tsx, settings.tsx
  src/components/        UI kit, set tile, post card, totals, toaster
  src/i18n/              en, sk, cs, ru dictionaries
  src/lib/               API client, types (shared with the website), formatting, queries
  src/store/             auth (secure store), cart, wishlist, settings, toasts
  src/theme.ts           light and dark palettes
```
