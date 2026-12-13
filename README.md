# OIBSIP — Oasis Infobyte Web Development & Designing Internship

A collection of four responsive, interactive frontend web applications built with **HTML5**, **CSS3**, and **Vanilla JavaScript** for the **Oasis Infobyte (OIBSIP)** Web Development & Designing Internship (**Level 2**).

---

## 📋 Completed Tasks Overview

| Task | Project Name | Directory | Key Highlights |
| :--- | :--- | :--- | :--- |
| **Level 2 — Task 1** | **NEBULA X** — 3D Scientific Calculator | [`WebDev-L2-Calculator`](./WebDev-L2-Calculator) | Custom recursive-descent parser (no `eval()`), 3D Basic ↔ Scientific mode switch, DEG/RAD, `Ans` memory, full-screen deletable history |
| **Level 2 — Task 2** | **The Mind That Lit The World** — Nikola Tesla Tribute | [`WebDev-L2-TributePage`](./WebDev-L2-TributePage) | 5 light editorial pages, scroll-driven 3D image slide, 3D card tilt, interactive detail modal, public-domain Wikimedia assets |
| **Level 2 — Task 3** | **TASKFLOW 3D** — Modern To-Do Web App | [`WebDev-L2-TodoApp`](./WebDev-L2-TodoApp) | Pending & Completed lists, inline editing, custom 3D dropdowns & mini calendar, activity history with restore, Dark/Light themes, `localStorage` |
| **Level 2 — Task 4** | **SENTINEL ID** — Login Authentication System | [`WebDev-L2-AuthSystem`](./WebDev-L2-AuthSystem) | 3-step registration, salted SHA-256 hashing, brute-force lockout, account recovery, protected dashboard with 30-min session timer |

---

## 🚀 Project Summaries

### 1. NEBULA X — 3D Scientific Calculator ([View README](./WebDev-L2-Calculator/README.md))
- **Tech Stack:** HTML5, CSS3 (CSS Grid, Flexbox, 3D Transforms), Vanilla JavaScript
- **Highlights:** 3D infinity grid & orbital background, frosted transparent glass UI, 3D `Basic ↔ Scientific` unfold toggle, trigonometric/logarithmic functions (`sin`, `cos`, `tan`, `log`, `ln`, `√`, `x²`, `xʸ`, `π`, `e`), `Ans` button, full keyboard support, and a full-screen deletable history modal.

### 2. Nikola Tesla — The Mind That Lit The World ([View README](./WebDev-L2-TributePage/README.md))
- **Tech Stack:** HTML5, CSS3 (Flexbox, CSS Grid, 3D Animations), Vanilla JavaScript
- **Highlights:** Vibrant multi-page light editorial layout across 5 distinct palettes, scroll-linked 3D image-to-side animation, 3D hover tilt cards, interactive detail modal with scrollable text, slide-in mobile drawer, and properly attributed public-domain photographs.

### 3. TASKFLOW 3D — Modern To-Do Web App ([View README](./WebDev-L2-TodoApp/README.md))
- **Tech Stack:** HTML5, CSS3 (Dark/Light Variables, 3D Keyframes), Vanilla JavaScript
- **Highlights:** Multi-line capsule `<textarea>` (`Enter` inserts newline) with smart disabled/enabled add button, custom 3D dropdowns & interactive mini calendar, inline task editing, live search/priority/status/sort controls, activity history modal with one-click deleted task restore, and `localStorage` persistence.

### 4. SENTINEL ID — Login Authentication System ([View README](./WebDev-L2-AuthSystem/README.md))
- **Tech Stack:** HTML5, CSS3 (Indigo-Violet 3D UI, Dark/Light Themes), Vanilla JavaScript (Web Crypto API)
- **Highlights:** 3-step registration with live username/email availability checks, custom recovery question dropdown, 128-bit random salt + SHA-256 hashing, 5-attempt brute-force lockout timer, forgot-password recovery modal, and a protected dashboard with a 30-minute session countdown, password rotation, and security audit log.

---

## 📁 Repository Structure

```text
OIBSIP/
├── README.md
├── WebDev-L2-Calculator/
│   ├── index.html
│   ├── style.css
│   ├── script.js
│   ├── README.md
│   └── screenshots/
├── WebDev-L2-TributePage/
│   ├── index.html
│   ├── style.css
│   ├── script.js
│   ├── README.md
│   ├── assets/images/
│   └── screenshots/
├── WebDev-L2-TodoApp/
│   ├── index.html
│   ├── style.css
│   ├── script.js
│   ├── README.md
│   └── screenshots/
└── WebDev-L2-AuthSystem/
    ├── index.html
    ├── register.html
    ├── dashboard.html
    ├── style.css
    ├── script.js
    ├── README.md
    └── screenshots/
```

---

## 🛠️ How to Run Any Project Locally

1. Clone the repository:
   ```bash
   git clone https://github.com/AkmalDoghar/OIBSIP.git
   cd OIBSIP
   ```
2. Open any task's `index.html` in your browser, or run a local static server:
   ```bash
   npx serve .
   ```

---

## 👨‍💻 Author & Internship Details

- **Developer:** Muhammad Akmal
- **Internship:** Oasis Infobyte (OIBSIP) — Web Development & Designing (Level 2)
- **GitHub Repository:** [AkmalDoghar/OIBSIP](https://github.com/AkmalDoghar/OIBSIP)
