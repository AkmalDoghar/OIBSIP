# Nikola Tesla — The Mind That Lit the World

A vibrant, interactive 3D tribute website dedicated to **Nikola Tesla** (1856–1943), built with **HTML5**, **CSS3**, and **Vanilla JavaScript** for the **Oasis Infobyte (OIBSIP)** Web Development & Designing Internship (**Level 2 — Task 2**).

> *"One visionary, alternating current, and the blueprint of our modern electric age."*

---

## 📖 Project Overview

**The Mind That Lit the World** is a bright, colorful, multi-page editorial tribute experience honoring Nikola Tesla’s life, breakthroughs, and legacy. Built strictly without frontend frameworks, it combines high-contrast typography (`Playfair Display` + `Plus Jakarta Sans`), five distinct light page palettes, 3D hover/scroll animations, and an interactive card detail modal.

---

## ✨ Features

- **5 Distinct Light Editorial Pages:**
  - **01. Cover (`#FFFDF7`):** Warm ivory hero with floating pastel accents, gradient headline, and a 3D mouse-tilt studio portrait.
  - **02. Biography (`#EEF6FF`):** Soft sky-blue page featuring a **scroll-driven 3D center-to-side image slide** paired with four original biography cards.
  - **03. Inventions (`#FFF7ED`):** Warm sunset-peach showcase of four 3D hover-tilt invention cards (*Alternating Current*, *The Tesla Coil*, *AC Induction Motor*, *Wireless Energy & Wardenclyffe*).
  - **04. Timeline (`#ECFDF5`):** Fresh mint chronology covering seven key milestones (`1856`–`1943`).
  - **05. Legacy & Quote (`#F5F3FF`):** Soft lavender closing page with the verified 1927 *Politika* quotation, legacy editorial, and credits footer.
- **Interactive Card Detail Modal:** Clicking any Biography, Invention, or Timeline card opens a 3D detail modal with a fixed top image and a scrollable text body.
- **Sticky Navigation & Floating Page Pager:** Top navigation bar with active page highlighting, colorful scroll progress bar, floating `01 / 05` Prev/Next page switcher, and a slide-in mobile drawer (closes on outside click or `Escape`).
- **Responsive Mobile Layout:** Optimized for `1440px`, `1024px`, `768px`, `375px`, and `320px` viewports, including a 2-column card grid on mobile and `prefers-reduced-motion` support.

---

## 🛠️ Technologies Used

- **HTML5** — Semantic landmarks, accessible modal (`role="dialog"`), and clean structure
- **CSS3** — CSS Custom Properties, Flexbox, CSS Grid, 3D transforms, animations, and responsive media queries
- **Vanilla JavaScript** — Scroll-linked 3D transforms, 3D card tilt, page tracking, mobile drawer outside-click handling, and interactive detail modal

---

## 📁 Project Structure

```text
WebDev-L2-TributePage/
├── index.html
├── style.css
├── script.js
├── README.md
└── assets/
    └── images/
        ├── tesla-portrait-1890.jpg
        ├── ac-generator-1893.jpg
        ├── tesla-coil-1899.jpg
        ├── induction-motor.jpg
        └── wardenclyffe-1904.jpg
```

---

## 🚀 How to Run Locally

1. Clone or download the `OIBSIP` repository.
2. Open `WebDev-L2-TributePage/index.html` directly in your browser, or serve the folder locally:
   ```bash
   npx serve WebDev-L2-TributePage
   ```

---

## 🖼️ Image Credits & Historical References

All photographs are in the **Public Domain** via **Wikimedia Commons**:

- **Hero Portrait (`tesla-portrait-1890.jpg`):** Nikola Tesla, c. 1890, by Napoleon Sarony (`File:Tesla_circa_1890.jpeg`).
- **AC System (`ac-generator-1893.jpg`):** Tesla polyphase AC 500-hp generator at the 1893 World's Columbian Exposition (`File:Tesla_polyphase_AC_500hp_generator_at_1893_exposition.jpg`).
- **Tesla Coil (`tesla-coil-1899.jpg`):** Nikola Tesla with his magnifying transmitter in Colorado Springs, 1899, by Dickenson V. Alley / Wellcome Collection (`File:Nikola_Tesla,_with_his_equipment_Wellcome_M0014782.jpg`).
- **Induction Motor (`induction-motor.jpg`):** Historical diagram/apparatus of Tesla's induction motor (`File:Tesla's_induction_motor.jpg`).
- **Wireless Energy (`wardenclyffe-1904.jpg`):** Wardenclyffe Tower (Tesla Broadcast Tower), c. 1904 (`File:Tesla_Broadcast_Tower_1904.jpeg`).

**Quote Reference:** Interview with Dragislav L. Petković, *"A Visit to Nikola Tesla"*, *Politika* (April 1927).

---

## 📸 Screenshots

- **Desktop (1440px):** *Add desktop screenshot here after local capture.*
- **Mobile (375px):** *Add mobile screenshot here after local capture.*

---

## 🎓 Internship Information

- **Organization:** Oasis Infobyte (OIBSIP)
- **Domain:** Web Development & Designing
- **Level & Task:** Level 2 — Task 2 (Tribute Page)
- **Creator:** Muhammad Akmal
