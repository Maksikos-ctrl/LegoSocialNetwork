# BrickHouse: магазин наборов LEGO

Полноценный интернет-магазин LEGO-наборов: каталог с фильтрами, карточки наборов, отзывы, избранное, корзина, оформление заказа с промокодами и личный кабинет с историей заказов. Фронтенд с анимациями на Motion, бэкенд на Spring Boot.

## Стек

| Часть | Технологии |
|---|---|
| Бэкенд (`backend/`) | Java 21, Spring Boot 4.2, Spring Security 7 + JWT, Spring Data JPA (Hibernate 7), PostgreSQL, springdoc OpenAPI, виртуальные потоки |
| Фронтенд (`frontend/`) | React 19, TypeScript 7, Vite 8, Tailwind CSS 4, Motion (framer-motion), TanStack Query, Zustand, React Router 7 |
| Инфраструктура | Docker Compose (Postgres + API + nginx), GitHub Actions |

## Быстрый старт

### Всё в Docker

```bash
docker compose up --build
```

- Сайт: http://localhost:3000
- API и Swagger: http://localhost:8088/api/v1/swagger-ui.html

### Локальная разработка без Docker

```bash
# бэкенд на H2 в памяти, ничего ставить не нужно
cd backend
./mvnw spring-boot:run -Dspring-boot.run.profiles=local

# фронтенд (в другом терминале), проксирует /api на :8088
cd frontend
npm install
npm run dev        # http://localhost:5173
```

Чтобы работать с Postgres, поднимите только базу: `docker compose up postgres` и запустите бэкенд без профиля `local`.

## Что внутри

**Каталог.** 50 настоящих наборов из 14 серий (Star Wars, Technic, Icons, Harry Potter, Marvel, Ideas и др.) с реальными номерами, количеством деталей и годом выпуска. Картинки берутся с CDN Rebrickable. Цены ориентированы на рекомендованные розничные в евро, часть наборов со скидкой. Данные лежат в `backend/src/main/resources/data/catalog.json` и загружаются в пустую базу при старте.

**Импорт из Rebrickable.** Чтобы подтянуть ещё наборы из [Rebrickable API](https://rebrickable.com/api/), получите бесплатный ключ и запустите с `REBRICKABLE_API_KEY=... REBRICKABLE_IMPORT=true`. По умолчанию импортируются серии из `app.rebrickable.theme-ids`. Также есть эндпоинт для админа `POST /admin/import/rebrickable/{themeId}`. У Rebrickable нет цен, поэтому цена считается от количества деталей.

**Покупка.** Корзина хранится в браузере, сервер пересчитывает её (`POST /cart/quote`): цены, остатки, промокод, доставка (4,99 €, бесплатно от 99 €). Заказ (`POST /orders`) проверяет остатки, списывает их и сохраняет снимок цен. Оплата демонстрационная: сохраняются только последние 4 цифры карты.

**Промокоды:** `BRICK10` (−10%), `WELCOME15` (−15%). Настраиваются в `application.yml`.

**Админ по умолчанию:** `admin@brickhouse.dev` / `admin12345` (переопределяется через `ADMIN_EMAIL` и `ADMIN_PASSWORD`). Админ может создавать, менять и удалять наборы через `/admin/sets`.

## API

Базовый путь `/api/v1`. Полная схема в Swagger UI.

| Метод | Путь | Доступ |
|---|---|---|
| POST | `/auth/register`, `/auth/login` | все |
| GET | `/auth/me` | пользователь |
| GET | `/themes`, `/sets`, `/sets/featured`, `/sets/facets`, `/sets/{slug}` | все |
| GET/POST | `/sets/{slug}/reviews` | чтение все, запись пользователь |
| POST | `/cart/quote` | все |
| GET/POST | `/orders`, `/orders/{number}` | пользователь |
| POST/PUT/DELETE | `/admin/sets/**`, `/admin/import/**` | админ |

`GET /sets` принимает `q`, `theme` (можно несколько), `minPrice`, `maxPrice`, `minPieces`, `maxPieces`, `age`, `onSale`, `inStock`, `sort` (`popular`, `newest`, `price-asc`, `price-desc`, `rating`, `pieces`, `name`), `page`, `size`.

## Переменные окружения

| Переменная | По умолчанию |
|---|---|
| `DB_URL`, `DB_USER`, `DB_PASSWORD` | `jdbc:postgresql://localhost:5432/brickhouse`, `brickhouse`, `brickhouse` |
| `JWT_SECRET` | dev-ключ (обязательно смените в проде, base64, 256 бит) |
| `CORS_ORIGINS` | `http://localhost:5173,...` |
| `REBRICKABLE_API_KEY`, `REBRICKABLE_IMPORT` | пусто, `false` |
| `VITE_API_URL` (фронтенд) | `/api/v1` |

## Тесты

```bash
cd backend && ./mvnw test      # интеграционные тесты API на H2
cd frontend && npm run build   # проверка типов и сборка
```

---

LEGO® является торговой маркой LEGO Group, которая не спонсирует и не одобряет этот проект.
