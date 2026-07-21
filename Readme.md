# StockFlow

**Track. Manage. Grow.**

A full-stack inventory management system — track products, stock movements, sales, purchase orders, and suppliers, with a real dashboard, reports, and role-based access for Admins and Staff.

## About This Project

Small businesses often end up managing inventory across a messy mix of
spreadsheets, sticky notes, and memory — which works fine until stock counts
drift, nobody remembers who sold what, or a supplier order gets forgotten
entirely. StockFlow was built to replace that mess with a single, focused
system: search for a product, record what moved in or out, and always know
exactly what's on the shelf and what needs reordering.

## Features

- **Auth** — Admin & Staff roles, JWT-based login, rate-limited against brute force
- **Dashboard** — live KPIs and charts (revenue trend, stock levels, low-stock alerts)
- **Product Management** — CRUD, image uploads, favorites, per-product stock history, CSV bulk import, bulk deactivate
- **Categories & Suppliers** — add/edit/delete, per-supplier detail page (all their orders + stock received)
- **Stock In / Stock Out** — search-based product selection (no barcode hardware needed)
- **Sales Tracking** — auto-calculated totals, live inventory deduction
- **Purchase Orders** — multi-item orders, edit while pending, one-click "Receive" (auto-updates stock)
- **Reports** — date-filtered sales reports, export to PDF and Excel
- **Activity Log** — full audit trail of who created/edited/deleted what (admin-only), exportable
- **User Management** — admin-only account creation, enable/disable staff

## Tech Stack

| Layer | Tech |
|---|---|
| Frontend | React + Vite, Tailwind CSS, React Router, Recharts |
| Backend | Node.js + Express |
| Database | PostgreSQL (via [Neon](https://neon.tech)) + Prisma ORM |
| Auth | JWT + bcrypt |
| File uploads | Multer (local disk storage) |
| Exports | jsPDF + jsPDF-autotable, ExcelJS |
| Testing | Jest + Supertest (starter suite) |

## Project Structure

```
stockflow/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma      # database models
│   │   ├── seed.js            # creates the first admin account
│   │   └── seed-products.js   # optional sample data
│   ├── src/
│   │   ├── app.js             # Express app (exported for tests)
│   │   ├── server.js          # starts the server
│   │   ├── lib/prisma.js      # Prisma client singleton
│   │   ├── middleware/        # auth guard, activity logger
│   │   └── routes/            # one file per resource
│   ├── tests/                 # Jest + Supertest
│   ├── uploads/                # product images & profile photos land here
│   └── .env.example
├── frontend/
│   ├── public/branding/       # logo/wordmark assets
│   └── src/
│       ├── api/client.js      # all backend calls live here
│       ├── components/        # Layout, ProductSearch, Avatar, etc.
│       ├── context/           # Auth, Theme, Toast providers
│       └── pages/             # one file per screen
└── BACKUP.md                  # database backup guidance
```

## Getting Started

### Prerequisites
- Node.js 18+
- A PostgreSQL database — the free tier at [neon.tech](https://neon.tech) works well and takes a couple of minutes to set up
- (Optional, for tests) PostgreSQL client tools if you want to use `pg_dump`

### 1. Backend setup

```bash
cd backend
npm install
cp .env.example .env
```

Edit `.env` and fill in:
```
DATABASE_URL="your-neon-connection-string"
JWT_SECRET="any-long-random-string"
PORT=4000
FRONTEND_URL="http://localhost:5173"
```

Create the database tables:
```bash
npx prisma migrate dev --name init
```

Create your first admin login:
```bash
node prisma/seed.js
```
This prints an email/password — use it to log in, then change the password from the Profile/Change Password page.

(Optional) Add sample products/categories/suppliers to try things out:
```bash
node prisma/seed-products.js
```

Start the API:
```bash
npm run dev
```
Runs on `http://localhost:4000`. Check `http://localhost:4000/api/health` — should return `{"status":"ok"}`.

### 2. Frontend setup

In a **separate terminal**:
```bash
cd frontend
npm install
npm run dev
```
Runs on `http://localhost:5173`. Open that URL in your browser and log in with the admin account from the seed step.

**Both servers need to be running at the same time** for the app to work.

### 3. Run tests (backend)

```bash
cd backend
npm test
```
This is a starter suite (health check, login validation, CORS) — not full coverage. Requires `.env` to already be configured since the app boots a real Prisma client.

## Environment Variables

### Backend (`backend/.env`)
| Variable | Description |
|---|---|
| `DATABASE_URL` | Your Postgres connection string |
| `JWT_SECRET` | Any long random string, used to sign login tokens |
| `PORT` | Defaults to 4000 |
| `FRONTEND_URL` | The frontend's origin — the API only accepts requests from this URL |

### Frontend
| Variable | Description |
|---|---|
| `VITE_API_URL` | Optional. Defaults to `http://localhost:4000/api` |

## Deployment Notes

This project currently runs locally only. If you deploy it:
- Update `FRONTEND_URL` in the backend's environment to your real deployed frontend URL
- Update `VITE_API_URL` in the frontend to your real deployed backend URL
- `backend/uploads/` (product images, profile photos) is local disk storage — it won't survive most hosting platforms' redeploys. Move to S3, Cloudinary, or similar before relying on this in production.
- See `BACKUP.md` for database backup guidance (Neon's point-in-time recovery + manual `pg_dump`)

## Known Limitations

- No automated tests beyond the starter suite
- No refresh tokens — sessions expire after 8 hours and require a fresh login
- Single stock location per product (no multi-warehouse support)
- No customer records — sales log product/quantity/user only

## Default Login (after seeding)

```
Email: admin@stockflow.com
Password: admin123
```
Change this immediately after first login.