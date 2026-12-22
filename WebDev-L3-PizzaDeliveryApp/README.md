# Ovenly - Pizza Delivery Full-Stack App

Oasis Infobyte SIP, Web Development Level 3. A MERN pizza ordering and inventory platform with separate customer and admin sides, Razorpay test payments, live order status and automated low-stock emails.

## Features
**Customer**
- Registration with email verification, JWT login, forgot/reset password by email link
- Dashboard with ready-made pizzas and your orders
- 4-step custom pizza builder: base (5) > sauce (5) > cheese > vegetables (multi-select)
- Order summary, then Razorpay checkout (test mode)
- Live order status (Order Received > In Kitchen > Sent to Delivery), refreshed every 5 seconds

**Admin**
- Separate login at `/admin/login` (admins cannot be created through sign-up)
- Inventory dashboard with low-stock highlighting and manual updates of quantity, alert threshold and price
- Stock drops automatically after each paid order
- Hourly low-stock email alerts (node-cron locally; Vercel Schedule in production)
- Order management panel to change each order's status

## Tech stack
React (Vite), React Router, Axios, plain CSS / Node.js, Express / MongoDB + Mongoose / JWT, bcryptjs / Nodemailer, node-cron / Razorpay (test mode)

## Folder structure
```
WebDev-L3-PizzaDeliveryApp/
├── README.md
├── screenshots/
├── backend/   config, models, controllers, routes, middleware, jobs, scripts, utils, app.js, server.js
└── frontend/  src/{components,pages,pages/Admin,context,services}
```

## Setup
You need Node 18+, a MongoDB Atlas (free) connection string, Razorpay test keys, and optionally a Gmail App Password.

**Backend**
```
cd backend
npm install
cp .env.example .env      # fill in the values below
npm run seed              # requires ADMIN_EMAIL / ADMIN_PASSWORD; seeds inventory + pizzas too
npm run dev
```
**Frontend**
```
cd frontend
npm install
cp .env.example .env      # VITE_API_URL=/api
npm run dev               # http://localhost:5173
```

## Environment variables (backend/.env)
| Variable | Purpose |
|---|---|
| MONGO_URI | MongoDB connection string |
| JWT_SECRET | Long random string for signing tokens |
| CLIENT_URL | Frontend URL (CORS + email links), default http://localhost:5173 |
| EMAIL_USER / EMAIL_PASS | Gmail address and App Password. Empty values are allowed only for local development, where links are printed to the backend console |
| ADMIN_ALERT_EMAIL | Receiver of low-stock alerts (defaults to EMAIL_USER) |
| RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET | Razorpay API keys for the intended test/live mode |
| STOCK_THRESHOLD | Default alert threshold used by the seed |
| ADMIN_NAME / ADMIN_EMAIL / ADMIN_PASSWORD | Used only by `npm run seed` |
| CLOUDINARY_URL | Persistent storage for pizza uploads in deployed environments |
| CRON_SECRET | Secret used to authorize the scheduled stock-alert endpoint |

Never commit `.env`. Only `.env.example` is tracked.

## Admin account
`npm run seed` requires `ADMIN_EMAIL` and `ADMIN_PASSWORD` to be set explicitly. Use a unique strong password, seed only through a trusted environment, and log in at `/admin/login`.

## Testing Razorpay
Use test keys. At checkout choose Card and enter `4111 1111 1111 1111`, any future expiry, any CVV, any name. If an OTP page appears, pick **Success**. UPI test ID `success@razorpay` also works. Choosing failure leaves the order unpaid and the stock untouched.

## Testing the full flow
1. Register, open the verification link from email (or the local backend console), verify, log in.
2. Build a pizza, review the summary, pay with a test card.
3. In another browser/window log in as admin and open Orders; change the status.
4. On the customer dashboard the status updates within 5 seconds.
5. In Inventory the used items have dropped by 1. Set an item's threshold above its quantity and click "Send low-stock email now" (the hourly job does the same).

## Screenshots
Add images to `screenshots/` and link them here.

## Notes
- Prices are computed on the server from inventory prices, never trusted from the browser.
- Payment is confirmed only after the Razorpay signature is verified on the server.

## Vercel deployment

The root `vercel.json` declares two services: `backend` (Express) and `frontend` (Vite). The shared domain routes `/api/*` to the backend and all other paths to the frontend. Existing pizza images use `/images/...` assets served by the frontend. Local disk is not persistent on Vercel, so admin uploads require Cloudinary.

The frontend service's rewrite in the root `vercel.json` sends direct page requests to `index.html`, so React Router paths such as `/admin/login` and `/order` work when opened or refreshed directly.

Before deploying:

1. Rotate any credentials that were ever committed in an environment example. Keep secrets out of Git and enter them only in Vercel's environment settings.
2. Configure MongoDB Atlas with a least-privilege application user and suitable network access, then set `MONGO_URI` and a strong `JWT_SECRET` in Vercel.
3. Set `CLIENT_URL` to the deployed frontend origin. Configure `EMAIL_USER`, `EMAIL_PASS`, and optionally `ADMIN_ALERT_EMAIL`; deployed email links are not logged as a fallback.
4. Configure `CLOUDINARY_URL` for future admin uploads. The current five pizza records use `/images/...` assets, so they need no image migration. If the database later contains `/uploads/...` image values, restore their source files and use `npm run migrate:uploads` from `backend` before routing those legacy URLs.
5. Set valid Razorpay credentials for the desired mode using `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET`. Fake sandbox payments are local-development-only.
6. Set a random `CRON_SECRET` of at least 16 characters for the protected hourly stock alert. The schedule may run with Vercel's configured timing window; verify its execution in the Vercel dashboard.
7. Seed the admin with explicit `ADMIN_EMAIL` and `ADMIN_PASSWORD` in a trusted, one-time environment. Do not expose seed-only values to the frontend.
8. Test preview and production environment variables, authentication/email links, uploads, menu images, payment verification, admin workflows, and stock-alert execution before switching live traffic.
9. After deployment, add the production domain to Google Search Console and submit `/sitemap.xml`. For local pizza-delivery searches, create and verify a Google Business Profile using the real business address or service area, phone, and opening hours.

No deployment or GitHub push is performed by this project setup.
