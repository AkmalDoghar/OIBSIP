# SENTINEL ID — Zero-Trust Identity & Authentication System

An enterprise-inspired, 3D-styled **Client-Side Authentication System** featuring a **3-step encrypted registration flow**, **salted SHA-256 hashing**, **brute-force rate limiting**, **security question recovery**, and a **protected command-center dashboard**—built with **HTML5**, **CSS3**, and **Vanilla JavaScript** for the **Oasis Infobyte (OIBSIP)** Web Development & Designing Internship (**Level 2 — Task 4**).

---

## ✨ Features

- **3-Step Guided Registration (`register.html`):**
  - **Step 1 — Identity:** Full Name & Username with real-time duplicate availability checks.
  - **Step 2 — Recovery:** Email uniqueness check + confidential Security Question & Answer (encrypted with the user's salt).
  - **Step 3 — Security:** Enforces **minimum 8 characters** and **at least 1 number** with a 4-rule strength meter (`8+ chars`, `1+ number`, `uppercase`, `symbol`) and password confirmation.
- **Zero Plain-Text Storage:** Every password and recovery answer is hashed using a **128-bit random salt + SHA-256** (`crypto.subtle.digest` with a pure-JS SHA-256 fallback).
- **Hardened Login Gateway (`index.html`):**
  - Supports **Username or Email** login, show/hide password toggles, and a **"Keep session active"** toggle (`localStorage` vs `sessionStorage`).
  - **Generic Error Handling:** Invalid credentials always show `"Invalid username/email or password."` without revealing which field failed.
  - **Brute-Force Lockout:** 5 consecutive failed attempts trigger a 30-second countdown lockout.
  - **Forgot Password Recovery:** Interactive modal verifies username/email and hashed security answer before rotating credentials with a fresh salt.
- **Protected Command Center (`dashboard.html`):**
  - Immediate `<head>` + `script.js` route guard redirects unauthenticated direct access straight to `index.html`.
  - **Live 30-Minute Session Timer:** Auto-expires on inactivity with an **Extend +30m** control.
  - **3 Workspace Tabs:**
    1. *Identity & Crypto:* Profile summary, copyable Session Token, stored salted SHA-256 hash preview, Session Controls, and Delete Account.
    2. *Update Password & Profile:* Edit display name and rotate password with fresh salt & SHA-256 re-hashing.
    3. *Security Audit Log:* Tracks registrations, logins, failed attempts, recoveries, updates, and logouts.
  - **Logout:** Clears active session storage and redirects cleanly to `index.html`.
- **Indigo-Violet 3D UI & Dual Themes:** Persistent **Dark / Light** theme switcher, 3D ambient grid background, 3D tilt stat cards, and full mobile responsiveness.

---

## 🛠️ Technologies Used

- **HTML5** — Multi-page semantic architecture (`index.html`, `register.html`, `dashboard.html`)
- **CSS3** — Dark/Light CSS Custom Properties, Flexbox, CSS Grid, 3D transforms, & responsive media queries
- **JavaScript (Vanilla)** — Web Crypto API (`SHA-256`), `localStorage` / `sessionStorage` session management, rate limiting, multi-step validation, & audit logging

---

## 📁 Project Structure

```text
WebDev-L2-AuthSystem/
├── index.html       # Hardened login + brute-force lockout + recovery modal
├── register.html    # 3-step registration wizard + live strength meter
├── dashboard.html   # Protected command center + session timer & tabs
├── style.css        # Indigo-Violet 3D enterprise security UI (Dark/Light)
├── script.js        # Salted SHA-256 engine, route guards, lockout & audit log
└── README.md        # Project documentation
```

---

## 🚀 How to Run Locally

1. Clone or download the `OIBSIP` repository.
2. Open `WebDev-L2-AuthSystem/index.html` directly in your browser, or run a local static server:
   ```bash
   npx serve WebDev-L2-AuthSystem
   ```
3. Complete the **3-Step Registration**, sign in on `index.html`, test direct access to `dashboard.html` without logging in, try 5 failed logins to see the 30s lockout, and test **Forgot Password** and **Rotate Password**.

---

## 🎓 Internship Information

- **Organization:** Oasis Infobyte (OIBSIP)
- **Domain:** Web Development & Designing
- **Level & Task:** Level 2 — Task 4 (Login Authentication System)
- **Creator:** Muhammad Akmal
