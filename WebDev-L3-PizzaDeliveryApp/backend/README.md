# Ovenly Pizza - Backend API

Base URL: `http://localhost:5000/api`. All responses look like `{ "success": true|false, "message": "...", "data": ... }`.
Protected routes need the header `Authorization: Bearer <token>`.

## Run
```
cd backend
npm install
cp .env.example .env     # then fill in your values
npm run seed             # requires ADMIN_EMAIL / ADMIN_PASSWORD; creates inventory and ready-made pizzas too
npm run db:indexes       # ensure the customer-order lookup index exists (run during a quiet period)
npm run dev              # or: npm start
```

## Endpoints

### Auth
| Method | Path | Body | Notes |
|---|---|---|---|
| POST | /auth/register | `{"name":"Asha","email":"asha@example.com","password":"Pizza1234"}` | Sends verification email. Role is always `user`. |
| POST | /auth/verify-email | `{"token":"<from email link>"}` | |
| POST | /auth/login | `{"email":"asha@example.com","password":"Pizza1234"}` | Blocked until email is verified. Returns `token`. |
| POST | /auth/forgot-password | `{"email":"asha@example.com"}` | Same reply whether or not the account exists. |
| POST | /auth/reset-password | `{"token":"<from email>","password":"NewPass123"}` | |
| GET | /auth/me | - | Needs token. |
| POST | /admin/login | `{"email":"<ADMIN_EMAIL>","password":"<ADMIN_PASSWORD>"}` | Admin accounts only; seeded with explicit environment values. |

### Pizzas (token required)
| Method | Path | Notes |
|---|---|---|
| GET | /pizzas/options | Builder options: bases, sauces, cheeses, vegetables (with price, inStock). |
| GET | /pizzas | Ready-made varieties with price and availability. |

### Orders
| Method | Path | Body | Notes |
|---|---|---|---|
| POST | /orders | `{"baseId":"..","sauceId":"..","cheeseId":"..","vegetableIds":["..",".."]}` | Creates an unpaid order; price is computed on the server. |
| GET | /orders/my | - | Logged-in user's paid orders (the dashboard polls this). |
| GET | /orders/:id | - | Own order only. |
| GET | /orders/admin/all | - | Admin. All paid orders. |
| PATCH | /orders/:id/status | `{"status":"In Kitchen"}` | Admin. One of `Order Received`, `In Kitchen`, `Sent to Delivery`. |

### Payment (Razorpay test mode)
| Method | Path | Body | Notes |
|---|---|---|---|
| POST | /payment/create-order | `{"orderId":"<order _id>"}` | Returns `keyId`, `razorpayOrderId`, `amount`, `currency`. |
| POST | /payment/verify | `{"orderId":"..","razorpay_order_id":"..","razorpay_payment_id":"..","razorpay_signature":".."}` | Checks the HMAC signature; only then marks the order Paid and decrements stock (once). |

### Inventory (admin)
| Method | Path | Body | Notes |
|---|---|---|---|
| GET | /inventory | - | All items with quantity, threshold, price. |
| PATCH | /inventory/:id | `{"quantity":120,"threshold":25,"price":130}` | Any subset of the three fields. |
| POST | /inventory/check-alerts | - | Runs the low-stock email job now. |

## Automation
`jobs/stockAlert.js` runs every hour (`0 * * * *`) under node-cron during local server startup. Vercel serverless instances do not keep that process scheduler running; production uses the root Vercel Schedule to POST `/api/cron/stock-alert`. Configure a random `CRON_SECRET` (at least 16 characters); Vercel sends it as `Authorization: Bearer ...`, and the endpoint rejects missing or invalid secrets. If any item has `quantity < threshold`, one email listing all low items goes to `ADMIN_ALERT_EMAIL` (or `EMAIL_USER`, or the admin's account email). The admin-only `/inventory/check-alerts` action remains available for manual runs.

## Vercel runtime and uploads

`app.js` exports the Express app for Vercel; database connections are opened lazily and reused when the function instance stays warm. `server.js` is the local development bootstrap, where `app.listen()` and node-cron are started.

Customer order history is paginated (10 per page, max 50) and public catalog endpoints use short CDN cache lifetimes. After deploying the order index change, run `npm run db:indexes` once from this directory with the production `MONGO_URI` available; schedule index creation for a low-traffic period on large databases.

Admin image uploads preserve the existing `/api/admin/upload` flow and accept PNG, JPG, and WEBP files under 3 MB. In local development, uploads still use `backend/uploads`. In a deployed environment, `CLOUDINARY_URL` is required and successful uploads return the Cloudinary HTTPS URL. The local uploads directory is ephemeral on Vercel.

The current five production pizza records use frontend `/images/...` assets, so no migration is needed for them. If future records contain legacy `/uploads/...` paths, restore their source files under `backend/uploads`, configure `MONGO_URI` and `CLOUDINARY_URL`, and run `npm run migrate:uploads` from this directory. The script uploads the files and updates matching pizza records; it fails explicitly if a source file is missing.

For Vercel, configure `MONGO_URI`, `JWT_SECRET`, `CLIENT_URL`, `EMAIL_USER`, `EMAIL_PASS`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `CLOUDINARY_URL`, and `CRON_SECRET` in the appropriate deployment environments. Keep `ADMIN_EMAIL`, `ADMIN_PASSWORD`, and `ADMIN_NAME` limited to a trusted one-time seed environment. Fake sandbox payments are disabled on Vercel and in production.
