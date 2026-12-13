# TASKFLOW 3D — Modern To-Do Web App

A modern, responsive **To-Do Dashboard** with 3D tactile animations, custom-designed dropdowns and calendar picker, inline editing, activity history, priority levels, due dates, live search & filters, Dark/Light mode, and `localStorage` persistence—built with **HTML5**, **CSS3**, and **Vanilla JavaScript** for the **Oasis Infobyte (OIBSIP)** Web Development & Designing Internship (**Level 2 — Task 3**).

---

## ✨ Features

- **Pending & Completed Lists:** Dedicated **Pending Tasks** and **Completed Tasks** panels with live `"X pending"` and `"Y completed"` count badges above each list and internal scrollbars.
- **Multi-Line Capsule Input & Smart Add Button:** Fixed-height scrollable `<textarea>` where `Enter` adds a new line, with the **+ Add Task** button integrated inside and automatically disabled when empty.
- **Custom 3D Dropdowns & Mini Calendar:** Custom-styled Priority, Category, List View, and Sort dropdowns plus an interactive 3D mini calendar date picker (*Today* / *Clear*).
- **Add, Inline Edit, Complete & Delete:**
  - Create tasks with **Priority** (`High`, `Medium`, `Low`), **Due Date** (*Due Today* / *Overdue* indicators), and **Category** (`Work`, `Study`, `Personal`, `Dev`).
  - Toggle **Mark Complete** to move tasks cleanly between Pending and Completed lists.
  - **Inline Edit** modifies task text directly inside the card (`Enter` / Save to apply, `Escape` / Cancel to discard).
  - **Delete** removes tasks permanently with a smooth 3D exit animation, plus a **Clear** button for completed tasks.
- **Activity History Modal:** Tracks task additions, completions, reopenings, edits, deletions, and clears with timestamps in `localStorage`, with individual entry removal and *Clear All*.
- **Search, Filter & Sort:** Real-time keyword search, priority filter pills (`All`, `High`, `Medium`, `Low`), list visibility filter, and sorting (`Newest First`, `Priority`, `Due Date`).
- **3D Dashboard & Dual Themes:** Live completion progress bar, 3D hover-tilt stat cards, 3D animated background grid, and persistent **Graphite Coral (Dark)** / **Warm Alabaster (Light)** themes.

---

## 🛠️ Technologies Used

- **HTML5** — Semantic dashboard layout and accessible controls
- **CSS3** — CSS Custom Properties (Dark/Light themes), Flexbox, CSS Grid, 3D transforms & keyframe animations
- **JavaScript (Vanilla)** — State management, custom dropdown & calendar engines, DOM manipulation, inline editing, activity history, and `localStorage` persistence

---

## 📁 Project Structure

```text
WebDev-L2-TodoApp/
├── index.html   # Dashboard structure, custom controls & history modal
├── style.css    # Graphite Coral / Warm Alabaster themes, 3D animations & responsive layout
├── script.js    # Task & history engine, custom pickers, filters & localStorage
└── README.md    # Project documentation
```

---

## 🚀 How to Run Locally

1. Clone or download the `OIBSIP` repository.
2. Open `WebDev-L2-TodoApp/index.html` directly in your browser, or run a local static server:
   ```bash
   npx serve WebDev-L2-TodoApp
   ```

---

## 🎓 Internship Information

- **Organization:** Oasis Infobyte (OIBSIP)
- **Domain:** Web Development & Designing
- **Level & Task:** Level 2 — Task 3 (To-Do Web App)
- **Creator:** Muhammad Akmal
