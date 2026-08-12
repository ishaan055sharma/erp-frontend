# Mini ERP + CRM Operations Portal — Submission

A small ERP/CRM system for a wholesale/distribution company, covering authentication with roles,
customer CRM, product/inventory management, and a sales challan flow with stock validation.

## Live Links
- **Frontend:** https://erp-frontend-psi-six.vercel.app
- **Backend API:** https://erp-backend-2jyu.onrender.com
- **GitHub (backend):** https://github.com/ishaan055sharma/erp-backend
- **GitHub (frontend):** https://github.com/ishaan055sharma/erp-frontend

## Test Login Credentials
All accounts use the password: `Password123!`

| Role      | Email               |
|-----------|---------------------|
| Admin     | admin@erp.test       |
| Sales     | sales@erp.test       |
| Warehouse | warehouse@erp.test   |
| Accounts  | accounts@erp.test    |

## Architecture

**Backend:** Node.js + TypeScript + Express, using Prisma as the ORM against a PostgreSQL database
hosted on Supabase. Routes are organized by module (auth, customers, products, challans), each with
a controller, a Zod-based validator, and role-based middleware. Authentication uses JWTs — the token
is issued on login and required on every other endpoint.

**Business logic worth noting:**
- **Stock integrity:** all stock changes (direct stock movements, and challan confirm/cancel) run
  inside a Prisma database transaction, so the `Product.currentStock` field and the `StockMovement`
  audit log can never fall out of sync, and a challan can never leave the database in a half-updated
  state if something fails partway through.
- **Stock can't go negative:** both the direct stock-movement endpoint and the challan confirm step
  check available stock before writing anything, and reject with a clear error if the requested
  quantity exceeds what's available.
- **Product snapshots on challans:** each challan line item stores the product's name, SKU, and unit
  price *at the time the challan was created*, not just a reference to the product ID. This means a
  challan's history stays accurate even if a product is later renamed, repriced, or deleted.

**Frontend:** React + TypeScript + Vite, plain CSS (no UI framework), React Router for navigation,
and a small Axios wrapper that attaches the JWT to every request and redirects to `/login` on a 401.

**Deployment:** backend on Render (Node web service), frontend on Vercel (static Vite build), database
on Supabase (managed PostgreSQL). Both services redeploy automatically on every push to their
respective GitHub repo's `main` branch.

## Local Setup

See `erp-backend/README.md` and `erp-frontend/README.md` for step-by-step local setup instructions
for each half of the project. In short:

1. Backend: `npm install`, set up `.env` (DATABASE_URL, DIRECT_URL, JWT_SECRET), run migrations,
   seed test data, `npm run dev` (runs on port 4000).
2. Frontend: `npm install`, set up `.env` (VITE_API_URL pointing at the backend), `npm run dev`
   (runs on port 5173).

## API Documentation

A Postman collection (`ERP-CRM-Postman-Collection.json`, in the `erp-backend` folder) covers every
endpoint: auth, customers (with follow-ups), products (with stock movements), and sales challans
(create/confirm/cancel). Import it into Postman, set the `baseUrl` collection variable to either
`http://localhost:4000` or the live Render URL, and run "Login (Admin)" first — it automatically
saves the token for every other request in the collection.

## Known Limitations / Not Implemented

- No automated test suite (unit/integration tests) — testing was done manually and via the Postman
  collection.
- No pagination on the follow-up notes or stock movement log within a customer/product detail page
  (they load in full, capped at recent entries server-side).
- No invoice generation or PDF export (listed as a bonus feature in the assignment, not core).
- No file/image upload for products.
- Render's free tier spins down after inactivity, so the very first request after idle time can take
  10-30 seconds to respond while the server wakes up.
- Password reset / "forgot password" flow is not implemented — only Admin-created accounts and login
  exist.
- Editing a customer's linked challans, or deleting customers/products entirely, is not exposed in
  the UI (challans are treated as an immutable record once created, by design).

## Assumptions Made

- "Warehouse" role can confirm challans (to reflect their role picking/shipping goods) but not create
  or cancel them — cancellation is left to Sales/Admin since it's a customer-facing decision.
- GST number is optional and unvalidated (no format/checksum check) since the assignment marks it
  optional and doesn't specify Indian GSTIN validation rules.
- "Add follow-up notes" is implemented as its own timestamped history log (separate from the
  customer's general `notes` field) since the assignment lists both a `Notes` field and a distinct
  "add follow-up notes" feature.
