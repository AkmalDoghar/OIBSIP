# NEBULA X — 3D Scientific Calculator

A futuristic, 3D-animated **Scientific & Basic Calculator** built with **HTML5**, **CSS3**, and **Vanilla JavaScript** for the **Oasis Infobyte (OIBSIP)** Web Development & Designing Internship (**Level 2 — Task 1**).

---

## ✨ Features

- **3D Cosmic Glassmorphism UI:** Frosted-glass calculator chassis over an animated 3D infinity grid and orbital rings, with subtle mouse-tracking 3D tilt and tactile 3D key-press depth.
- **3D Mode Switch (`Basic ↔ Scientific`):** Smooth 3D `rotateX` unfold/collapse transition between compact Basic mode and full Scientific mode.
- **Basic & Chained Arithmetic:** Supports `+`, `−`, `×`, `÷`, `%`, decimals, and sequential operator chaining (e.g. `5 + 3 × 2`) with proper operator precedence.
- **Scientific Functions:** `sin`, `cos`, `tan` (with **DEG / RAD** angle mode toggle), `log`, `ln`, `√`, `x²`, `xʸ`, constants `π` and `e`, and parentheses `()`.
- **Safe Custom Parser (No `eval()`):** Powered by a custom tokenizer and recursive-descent `ExpressionParser` with clean error handling (including division-by-zero protection).
- **Full-Screen Calculation History:** Glassmorphic history modal where you can click any past entry to reload its result, delete individual entries, or clear all history.
- **Full Keyboard Support:** Type directly using `0–9`, `.`, `+`, `-`, `*`, `/`, `^`, `(`, `)`, `%`, `Enter` / `=`, `Backspace`, and `Escape` with matching 3D key-press feedback.
- **Responsive & Zero-Scroll Fit:** Engineered with CSS Grid (`4-column` main keypad and `6-column` scientific grid) to fit cleanly within the viewport.

---

## 🛠️ Tech Stack

- **HTML5** — Semantic structure and accessible `data-*` attributes (no inline `onclick` handlers)
- **CSS3** — CSS Grid, Flexbox, CSS 3D transforms, keyframe animations, and glassmorphism
- **JavaScript (Vanilla)** — DOM event delegation, custom expression tokenizer & parser, keyboard bindings, and state management

---

## 📁 Project Structure

```text
WebDev-L2-Calculator/
├── index.html   # Calculator markup & controls
├── style.css    # 3D cosmic theme, grid layout, & animations
├── script.js    # Custom math parser, history modal, & interactions
└── README.md    # Project documentation
```

---

## 🚀 How to Run

1. Clone or download the repository.
2. Open `index.html` directly in any modern browser, or serve the folder with a local server:
   ```bash
   npx serve .
   ```
3. Switch between **Scientific** and **Basic** modes, toggle **DEG / RAD**, and explore **History**!

