# رف · RAFF

An Angular storefront (Arabic/English, RTL, dark/light) with a Node + Express + MongoDB
backend and a protected admin area.

- Storefront: `http://localhost:4200`
- Admin: `http://localhost:4200/admin` (sign in at `/admin/login`)
- API: `http://localhost:3000/api`

---

## 1. Run it — exact commands, in this order

You need Node 18+ and MongoDB (local install, or a free Atlas cluster).

### Step 1 — the backend (the API and the database)

```bash
cd server
npm install
cp .env.example .env      # Windows PowerShell: copy .env.example .env
npm run seed
npm run dev
```

`npm run seed` creates the admin account, the 30 products and four sample orders.
`npm run dev` starts the API on port 3000 and restarts it when you edit a file.

Check it: open `http://localhost:3000/api/health` → `{"status":"success","database":"connected"}`

If MongoDB is not installed locally, create a free cluster on
[Atlas](https://www.mongodb.com/cloud/atlas), copy its connection string into
`MONGODB_URI` inside `server/.env`, and run `npm run seed` again.

### Step 2 — the Angular app (a second terminal)

```bash
cd ..              # back to the folder that has package.json and src/
npm install
npm start
```

Open `http://localhost:4200` for the shop, `http://localhost:4200/admin/login` for the admin.

**The admin login** comes from `server/.env`:

```
email:    admin@raff.local
password: Admin@12345
```

Change both before you show the project to anyone (`ADMIN_SEED_EMAIL`, `ADMIN_SEED_PASSWORD`,
then `npm run seed:fresh`).

### Which folder first

`cd server` → backend. Then `cd ..` → the Angular app. Two terminals, both running.

---

## 2. What the admin area does

| Page | URL | What it does |
| --- | --- | --- |
| Sign in | `/admin/login` | Email + password → JWT token kept in localStorage |
| Dashboard | `/admin` | Live counts: products, orders, pending orders, revenue, low/out of stock, latest orders and latest admin actions |
| Products | `/admin/products` | List, search, add, edit, delete |
| Orders | `/admin/orders` | Filter by status, change the status of an order |
| Activity log | `/admin/activity-log` | Every admin action: who, what, on which record, what changed, IP, time |

All pages except the sign in are behind `adminGuard`, and the API refuses any request
without a valid token.

### The activity log writes itself

You do not insert anything into the database by hand. Every admin route is wrapped in
`server/src/middleware/activity-logger.js`. When the handler succeeds, the middleware writes
one row into the `activitylogs` collection with:

- `actor` — the admin id, name and email
- `action` — `login` · `create` · `update` · `delete` · `status-change`
- `entity` + `entityId` + `label` — which record it touched
- `changes` — the fields that changed, old value → new value
- `ip`, `userAgent`, `createdAt`

Open it in a MongoDB viewer (Compass, Atlas) and the rows are there.

---

## 3. Project structure

```
raff-store/
├─ src/                     Angular app
│  └─ app/
│     ├─ pages/admin/       admin login, shell, dashboard, products, orders, activity log
│     ├─ services/          admin-api-service, admin-auth-service + the storefront services
│     ├─ guard/             auth-guard (shop) · admin-guard (admin)
│     ├─ models/            iproduct, iorder, iuser, iadmin
│     └─ i18n/              en.json · ar.json (admin keys included)
└─ server/                  Node + Express + MongoDB API
   ├─ src/
   │  ├─ models/            Admin · Product · Order · ActivityLog
   │  ├─ middleware/        auth · activity-logger · error-handler · login-throttle
   │  ├─ routes/            admin-auth, admin-products, admin-orders, admin-activity, admin-stats, public
   │  ├─ config/            env.js · db.js
   │  ├─ utils/             serializers, slugify, ApiError, asyncHandler
   │  ├─ app.js             express app
   │  └─ server.js          entry point
   ├─ seed/seed.js          admin + 30 products + sample orders
   └─ .env.example          copy to .env
```

## 4. API endpoints

Public (the storefront uses these):

```
GET    /api/products?search=&category=&price[gte]=&price[lte]=&sort=&page=&limit=
GET    /api/products/:slug
POST   /api/orders
```

Admin (need `Authorization: Bearer <token>`):

```
POST   /api/admin/auth/login          GET /api/admin/auth/me
GET    /api/admin/stats
GET    /api/admin/products            POST /api/admin/products
GET    /api/admin/products/:id        PATCH /api/admin/products/:id
DELETE /api/admin/products/:id        (soft delete)
GET    /api/admin/orders              GET /api/admin/orders/:id
PATCH  /api/admin/orders/:id/status
GET    /api/admin/activity-log?action=&entity=&search=&page=
```

## 5. Switching the storefront from mock data to the real API

`src/environments/environment.ts`:

```ts
export const USE_MOCK = false;
```

With the API running on port 3000, the shop then reads the same products the admin edits.
Leave it `true` if you want to demo the shop without starting the backend.

## 6. Troubleshooting

- **`MongooseServerSelectionError`** — MongoDB is not running. Start the service
  (`net start MongoDB` on Windows, `brew services start mongodb-community` on macOS,
  `sudo systemctl start mongod` on Linux) or fix `MONGODB_URI`.
- **The admin page says "Unable to reach the store"** — the API is not running, or it is on a
  port other than 3000. Start it with `cd server && npm run dev`.
- **CORS error in the browser console** — add your Angular address to `CORS_ORIGIN` in `server/.env`.
- **Wrong password after changing `.env`** — the admin already exists, so the seed keeps the old
  password. Run `npm run seed:fresh` to recreate it.
