# Ovenly Pizza - Backend API

Base URL: `http://localhost:5000/api`. All responses look like `{ "success": true|false, "message": "...", "data": ... }`.
Protected routes need the header `Authorization: Bearer <token>`.

## Run
```
cd backend
npm install
cp .env.example .env     # then fill in your values
npm run seed             # creates admin, inventory, ready-made pizzas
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
| POST | /admin/login | `{"email":"admin@ovenly.test","password":"Admin@12345"}` | Admin accounts only. |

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
`jobs/stockAlert.js` runs every hour (`0 * * * *`) with node-cron. If any item has `quantity < threshold`, one email listing all low items goes to `ADMIN_ALERT_EMAIL` (or `EMAIL_USER`, or the admin's account email).
