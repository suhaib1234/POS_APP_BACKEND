# Spice Route POS — Backend API

Production-ready NestJS + MongoDB backend for the **Spice Route** restaurant POS app. APIs and response shapes match the frontend design in `POS App Design (2)`.

## Stack

| Layer | Technology |
|-------|------------|
| Runtime | Node.js 20+ |
| Framework | NestJS 11 |
| Database | MongoDB (Mongoose 9) |
| Auth | JWT + bcrypt (admin login + staff PIN) |
| Validation | class-validator |
| Security | Helmet, CORS, global JWT guard |

## Quick start

### 1. Prerequisites

- Node.js 20+
- MongoDB running locally (or a cloud URI)

### 2. Install & configure

```bash
npm install
cp .env.example .env
```

Edit `.env` if needed:

```env
MONGODB_URI=mongodb://127.0.0.1:27017/pos_app
PORT=3000
JWT_SECRET=change-this-to-a-long-random-secret-in-production
JWT_EXPIRES_IN=12h
CORS_ORIGIN=http://localhost:5173
```

### 3. Start the server

```bash
# Development (hot reload)
npm run start:dev

# Production
npm run build
npm run start:prod
```

Server runs at **http://localhost:3000**

### 4. Seed demo data (Spice Route)

With the server running:

```bash
curl -X POST http://localhost:3000/api/v1/seed
```

Re-seed from scratch:

```bash
curl -X POST "http://localhost:3000/api/v1/seed?force=true"
```

**Demo credentials**

| Purpose | Value |
|---------|--------|
| Admin email | `manager@spiceroute.in` |
| Admin password | `SpiceRoute@2026` |
| Restaurant slug | `spice-route` |
| Staff PINs | `1234`, `2345`, `3456`, `4567`, `5678` (staff 1–5) |

---

## API overview

Base URL: `/api/v1`

All protected routes require:

```http
Authorization: Bearer <accessToken>
```

### Response format

**Success**

```json
{
  "success": true,
  "data": { ... },
  "meta": { "timestamp": "2026-08-22T..." }
}
```

**Error**

```json
{
  "success": false,
  "error": { "statusCode": 400, "message": "..." },
  "meta": { "timestamp": "..." }
}
```

List endpoints return arrays in `data`. Shapes match frontend `types.ts` (e.g. `Staff.id` is numeric `staffNumber`, orders use `ORD-042` style ids).

---

## Authentication flow (matches UI)

1. **Login screen** → `POST /auth/login`
2. **PIN screen** → `GET /auth/staff` (with admin token) or `GET /auth/staff/public` (before login, header `x-restaurant-slug: spice-route`)
3. **Clock in/out** → `POST /auth/pin` with `{ "staffId": 3, "pin": "3456" }`
4. Use returned `accessToken` on all other requests

### Auth endpoints

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/auth/login` | Public | Admin email/password → JWT |
| POST | `/auth/pin` | JWT | Verify staff PIN, toggle clock in/out |
| GET | `/auth/staff` | JWT | Staff list for PIN screen (no PINs) |
| GET | `/auth/staff/public` | Public | Staff list by restaurant slug |

---

## Database collections

Multi-tenant: every document is scoped by `restaurantId`.

| Collection | Purpose | Key indexes |
|------------|---------|-------------|
| `restaurants` | Tenant + settings (GST, hours, modes) | `slug` (unique) |
| `users` | Admin/owner login | `email` (unique), `restaurantId` |
| `staff` | Staff profiles + hashed PIN | `(restaurantId, staffNumber)` unique |
| `menu_items` | Menu catalog | `(restaurantId, itemNumber)` unique, text search |
| `orders` | Orders with embedded cart lines | `(restaurantId, status, createdAt)`, `(restaurantId, orderCode)` unique |
| `promotions` | Promo codes | `(restaurantId, code)` unique |
| `floor_tables` | Table layout & status | `(restaurantId, section, number)` unique |
| `inventory_items` | Stock | `(restaurantId, itemNumber)` unique |
| `printers` | Receipt/KOT printers | `(restaurantId, name)` unique |
| `cash_sessions` | Daily cash drawer + transactions | `(restaurantId, date)` unique |
| `attendance_records` | Staff attendance | `(restaurantId, staffNumber, date)` unique |
| `counters` | Atomic invoice/staff/menu IDs | `(restaurantId, key)` unique |

### Performance choices

- **Lean queries** on all read paths (no Mongoose document hydration overhead)
- **Embedded order line items** — price/name snapshotted at order time (no joins at checkout)
- **Atomic counters** for invoice numbers (`findOneAndUpdate` + `$inc`)
- **Compound indexes** aligned to dashboard/report query patterns
- **Connection pool** tuned (`minPoolSize: 5`, `maxPoolSize: 20`)
- **gzip compression** + **Helmet** for production HTTP hardening

---

## Module API reference

### Restaurant & settings

| Method | Path | Description |
|--------|------|-------------|
| GET | `/restaurants/me` | Restaurant + settings (matches `RestaurantSettings`) |
| PATCH | `/restaurants/me/settings` | Update name, GST, hours, modes, etc. |
| POST | `/restaurants` | Register new restaurant (public) |

### Menu

| Method | Path | Description |
|--------|------|-------------|
| GET | `/menu/items?category=&search=` | Menu items (matches `MenuItem[]`) |
| GET | `/menu/categories` | Categories including `"All"` |
| POST | `/menu/items` | Create item |
| PATCH | `/menu/items/:itemNumber` | Update item |
| DELETE | `/menu/items/:itemNumber` | Soft-delete (unavailable) |

### Orders

| Method | Path | Description |
|--------|------|-------------|
| GET | `/orders` | Active orders (pending/preparing/ready) |
| GET | `/orders/completed?date=YYYY-MM-DD` | Completed orders for reports |
| GET | `/orders/:orderCode` | Single order |
| POST | `/orders` | Create order (server calculates tax/discount) |
| PATCH | `/orders/:orderCode/status` | Update kitchen status |
| POST | `/orders/:orderCode/payment` | Mark paid (cash/upi) |
| POST | `/orders/:orderCode/complete` | Complete & free table |

**Create order body**

```json
{
  "tableNo": "T-3",
  "customer": { "name": "Arjun Mehta", "phone": "98110 11223" },
  "promotionCode": "HAPPY20",
  "cart": [
    { "itemId": 2, "qty": 2 },
    { "itemId": 7, "qty": 1 }
  ]
}
```

Response matches frontend `Order` type (`id`, `invoiceNo`, `cart`, `minutesAgo`, etc.).

### Promotions

| Method | Path | Description |
|--------|------|-------------|
| GET | `/promotions` | All promotions |
| POST | `/promotions/validate` | Validate code + compute discount |
| POST | `/promotions` | Create promotion |
| PATCH | `/promotions/:id` | Update promotion |

Discount logic mirrors frontend `calcPromo` (percent, fixed, buy-X-get-Y).

### Tables

| Method | Path | Description |
|--------|------|-------------|
| GET | `/tables?section=` | Floor plan (matches `FloorTable[]`) |
| POST | `/tables` | Add table |
| PATCH | `/tables/:id` | Update status/position/guest |
| DELETE | `/tables/:id` | Remove table |

### Staff

| Method | Path | Description |
|--------|------|-------------|
| GET | `/staff` | Staff list |
| POST | `/staff` | Add staff |
| PATCH | `/staff/:staffNumber` | Update staff / PIN |
| DELETE | `/staff/:staffNumber` | Deactivate |
| GET | `/staff/attendance` | Today's attendance |

### Inventory

| Method | Path | Description |
|--------|------|-------------|
| GET | `/inventory` | Stock list |
| POST/PATCH/DELETE | `/inventory/...` | CRUD |

### Printers

| Method | Path | Description |
|--------|------|-------------|
| GET | `/printers` | Printer configs |
| POST/PATCH/DELETE | `/printers/...` | CRUD |

### Cash drawer

| Method | Path | Description |
|--------|------|-------------|
| GET | `/cash/session/current` | Today's session |
| POST | `/cash/session/open` | Open drawer |
| POST | `/cash/session/close` | Close drawer |
| POST | `/cash/transactions` | Cash in/out |

Cash sales from paid orders are recorded automatically.

### Reports (Reports module tabs)

| Method | Path | Tab |
|--------|------|-----|
| GET | `/reports/summary?date=` | KPIs |
| GET | `/reports/orders?date=` | Order report |
| GET | `/reports/items?date=` | Item sales ranking |
| GET | `/reports/promotions` | Promotion usage |
| GET | `/reports/cash?date=` | Cash report |
| GET | `/reports/eod?date=` | Full end-of-day bundle |

### Health

| Method | Path | Description |
|--------|------|-------------|
| GET | `/health` | Liveness check |

---

## Project structure

```
src/
├── auth/           # Login, PIN, JWT
├── restaurants/    # Tenant + settings
├── staff/          # Staff + attendance
├── menu/           # Menu items & categories
├── orders/         # Order lifecycle + payments
├── promotions/     # Promo codes & validation
├── tables/         # Floor tables
├── inventory/      # Stock
├── printers/       # Printer config
├── cash/           # Cash sessions
├── reports/        # Analytics
├── seed/           # Demo data seeder
└── common/         # Guards, filters, mappers, counters
```

---

## Frontend integration

The React design app (`POS App Design (2)`) is wired to this API.

### Run both apps

```bash
# Terminal 1 — API
cd POS_APP_BACKEND
npm run start:dev

# Seed once
curl -X POST http://localhost:3000/api/v1/seed

# Terminal 2 — UI (port 8443)
cd "../POS App Design (2)"
npm run dev
```

Open **http://localhost:8443** — Vite proxies `/api` → `http://localhost:3000`.

### Frontend API layer

| File | Purpose |
|------|---------|
| `src/api/client.ts` | JWT token + fetch wrapper |
| `src/api/pos-api.ts` | Typed endpoints for all modules |

Login pre-fills demo credentials. All screens (orders, menu, tables, inventory, printers, reports, settings) load and save via the API.

### Redis cache (optional)

Set `REDIS_URL=redis://127.0.0.1:6379` for distributed cache. Without Redis, an in-memory cache is used automatically.

| Key pattern | TTL | Invalidated on |
|-------------|-----|----------------|
| `menu:{restaurantId}:*` | 120s | Menu CRUD |
| `orders:active:{restaurantId}` | 5s | Order create/update/pay/complete |

---

## Production checklist

- [ ] Set strong `JWT_SECRET` (32+ random bytes)
- [ ] Use MongoDB Atlas or managed MongoDB with TLS
- [ ] Restrict `CORS_ORIGIN` to your app domain
- [ ] Run behind HTTPS (nginx / load balancer)
- [ ] Disable or protect `POST /seed` in production
- [ ] Enable MongoDB backups and monitoring
- [ ] Set `NODE_ENV=production`

---

## Scripts

| Command | Description |
|---------|-------------|
| `npm run start:dev` | Dev server with watch |
| `npm run build` | Compile TypeScript |
| `npm run start:prod` | Run compiled app |
| `npm run lint` | ESLint |
| `npm run test` | Unit tests |

---

## License

UNLICENSED — private project.
