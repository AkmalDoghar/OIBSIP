# Ovenly - Pizza Delivery Full-Stack App

Oasis Infobyte SIP, Web Development Level 3. A MERN pizza ordering, live tracking, and inventory management platform with separate Customer and Admin consoles, Dual-Mode Gourmet theme (Dark + Light), Razorpay test mode checkout, and automated low-stock email alerts.

## Features
**Customer Side**
- Bento Dashboard on `/` seamlessly adapting for both Guests and Logged-in Members
- Registration with email verification, JWT login, and forgot/reset password flow
- Our Menu grouped by category with search, custom price support, and instant Add-to-Cart toast
- 4-step Custom Pizza Builder: base (5) → sauce (5) → cheese (4) → vegetables (multi-select)
- Cart & Order Summary with live coupon code validation (`WELCOME20`, `OVEN15`, `FEAST30`)
- Razorpay Checkout integration (supports official `rzp_test_...` keys + built-in Razorpay Test Mode Simulator with Success / Failure triggers)
- Real-time order status tracker (`Order Received → In Kitchen → Sent to Delivery`) on Dashboard, My Orders, and Track Order
- Contact Support inbox submission (`POST /api/contact`) & verified customer reviews (`POST /api/reviews`)

**Admin Console** (type `admin` in the top search bar or open `/admin/login`)
- Separate Admin JWT authentication (`role: 'admin'`)
- Executive Dashboard synced with MongoDB (`ovenly_pizza`): live Revenue, Paid Orders, 7-Day Sales SVG Chart, Order Status Donut Chart, Top Selling Pizzas, and Low-Stock Watchlist
- Order & Payment Monitor: view Paid / Pending / Failed status badges, update delivery stages, and archive completed orders to **Order History** (with Restore & Permanent Delete)
- Menu Studio & Category Directory: upload pizza photos (`/uploads`), paste image URLs, set custom selling prices, edit existing pizzas in a sticky modal, and browse full category-wise tables
- Inventory Dashboard with manual updates (`quantity`, `threshold`, `price`), automatic atomic stock decrement on payment, and hourly low-stock email alerts (`node-cron`)
- Delivery Dispatch, Customer Directory, Coupons Manager, Analytics, Store Settings, and Customer Inbox + Reviews moderation

## Tech Stack
- **Frontend:** React 18 (Vite), React Router v6, Axios, custom responsive CSS (Dual-Mode Dark/Light)
- **Backend:** Node.js, Express.js, MongoDB + Mongoose (`ovenly_pizza`), JWT, bcryptjs, Nodemailer, node-cron, Razorpay

## Folder Structure
```text
WebDev-L3-PizzaDeliveryApp/
├── package.json          # Root one-command launcher (`npm run dev`)
├── start-dev.js
├── README.md
├── screenshots/
├── backend/              # config, models, controllers, routes, middleware, jobs, scripts, tests, uploads
└── frontend/             # src/{components,pages,pages/Admin,context,services}
```

## Quick Local Setup
You need Node 18+ and a MongoDB Atlas (or local MongoDB) connection string.

1. **Install dependencies**
   ```bash
   cd backend && npm install
   cd ../frontend && npm install
   ```
2. **Configure environment (`backend/.env`)**
   ```bash
   cp backend/.env.example backend/.env
   ```
   Fill in `MONGO_URI`, `JWT_SECRET`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` inside `backend/.env`. (Leave `RAZORPAY_KEY_ID` as the placeholder to use the built-in Razorpay Test Mode Simulator locally, or paste your real `rzp_test_...` keys.)
3. **Seed database (`ovenly_pizza`)**
   ```bash
   npm run seed
   ```
4. **Run Frontend + Backend together** (from `WebDev-L3-PizzaDeliveryApp/`)
   ```bash
   npm run dev
   ```
   - Frontend: `http://localhost:5173`
   - Backend API: `http://localhost:5000`

## Testing
```bash
cd backend
npm test
```

```bash
cd frontend
npm run build
```

## Notes
- `.env.example` contains placeholders only; never commit `backend/.env`.
- Prices are calculated/verified on the server from MongoDB inventory/catalog records, never trusted from the browser.
- Payment confirmation verifies HMAC-SHA256 signatures before marking an order `Paid` and decrementing inventory atomically.
