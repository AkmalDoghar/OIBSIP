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
- Hourly node-cron job emails the admin when any item is below its threshold
- Order management panel to change each order's status

## Tech stack
React (Vite), React Router, Axios, plain CSS / Node.js, Express / MongoDB + Mongoose / JWT, bcryptjs / Nodemailer, node-cron / Razorpay (test mode)

## Folder structure
```
WebDev-L3-PizzaDeliveryApp/
├── README.md
├── screenshots/
├── backend/   config, models, controllers, routes, middleware, jobs, scripts, utils, server.js
└── frontend/  src/{components,pages,pages/Admin,context,services}
```

## Setup
You need Node 18+, a MongoDB Atlas (free) connection string, Razorpay test keys, and optionally a Gmail App Password.

**Backend**
```
cd backend
npm install
cp .env.example .env      # fill in the values below
npm run seed              # admin account + inventory + pizzas (safe to re-run)
npm run dev
```
**Frontend**
```
cd frontend
npm install
cp .env.example .env      # VITE_API_URL=http://localhost:5000/api
npm run dev               # http://localhost:5173
```

## Environment variables (backend/.env)
| Variable | Purpose |
|---|---|
| MONGO_URI | MongoDB connection string |
| JWT_SECRET | Long random string for signing tokens |
| CLIENT_URL | Frontend URL (CORS + email links), default http://localhost:5173 |
| EMAIL_USER / EMAIL_PASS | Gmail address and App Password. If empty, emails are printed in the backend console, so you can copy the verify/reset links from there |
| ADMIN_ALERT_EMAIL | Receiver of low-stock alerts (defaults to EMAIL_USER) |
| RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET | Test keys from the Razorpay dashboard (Test Mode) |
| STOCK_THRESHOLD | Default alert threshold used by the seed |
| ADMIN_NAME / ADMIN_EMAIL / ADMIN_PASSWORD | Used only by `npm run seed` |

Never commit `.env`. Only `.env.example` is tracked.

## Admin account
`npm run seed` creates the admin from `ADMIN_EMAIL` / `ADMIN_PASSWORD` (defaults `admin@ovenly.test` / `Admin@12345`). Change the password in `.env` before seeding anywhere public. Log in at `/admin/login`.

## Testing Razorpay
Use test keys. At checkout choose Card and enter `4111 1111 1111 1111`, any future expiry, any CVV, any name. If an OTP page appears, pick **Success**. UPI test ID `success@razorpay` also works. Choosing failure leaves the order unpaid and the stock untouched.

## Testing the full flow
1. Register, copy the verification link from the email (or the backend console), verify, log in.
2. Build a pizza, review the summary, pay with a test card.
3. In another browser/window log in as admin and open Orders; change the status.
4. On the customer dashboard the status updates within 5 seconds.
5. In Inventory the used items have dropped by 1. Set an item's threshold above its quantity and click "Send low-stock email now" (the hourly job does the same).

## Screenshots
Add images to `screenshots/` and link them here.

## Notes
- Prices are computed on the server from inventory prices, never trusted from the browser.
- Payment is confirmed only after the Razorpay signature is verified on the server.
