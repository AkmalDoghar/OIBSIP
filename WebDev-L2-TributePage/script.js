/* =========================================================
   NIKOLA TESLA — 3D SCROLL-SLIDE, TILT & PAGE NAVIGATION
   ========================================================= */

document.addEventListener("DOMContentLoaded", () => {
  const scrollProgress = document.getElementById("scrollProgress");
  const navToggle = document.getElementById("navToggle");
  const navMenu = document.getElementById("navMenu");
  const navLinks = document.querySelectorAll(".nav-link");
  const pages = Array.from(document.querySelectorAll(".page[data-page]"));

  const prevPageBtn = document.getElementById("prevPageBtn");
  const nextPageBtn = document.getElementById("nextPageBtn");
  const pagerCounter = document.getElementById("pagerCounter");

  const stageSection = document.getElementById("page-2");
  const stageCard = document.querySelector(".stage-card-3d");
  const tiltCards = document.querySelectorAll("[data-tilt]");
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  let currentPageIndex = 0;

  /* ---------- MOBILE NAVIGATION ---------- */

  if (navToggle && navMenu) {
    navToggle.addEventListener("click", () => {
      const isOpen = navMenu.classList.toggle("open");
      navToggle.setAttribute("aria-expanded", String(isOpen));
    });

    navLinks.forEach((link) => {
      link.addEventListener("click", () => {
        navMenu.classList.remove("open");
        navToggle.setAttribute("aria-expanded", "false");
      });
    });

    document.addEventListener("click", (event) => {
      if (
        navMenu.classList.contains("open") &&
        !navMenu.contains(event.target) &&
        !navToggle.contains(event.target)
      ) {
        navMenu.classList.remove("open");
        navToggle.setAttribute("aria-expanded", "false");
      }
    });
  }

  /* ---------- PAGE PAGER (PREV / NEXT) ---------- */

  function goToPage(index) {
    const clamped = Math.max(0, Math.min(pages.length - 1, index));
    pages[clamped]?.scrollIntoView({ behavior: prefersReducedMotion.matches ? "auto" : "smooth" });
  }

  if (prevPageBtn && nextPageBtn) {
    prevPageBtn.addEventListener("click", () => goToPage(currentPageIndex - 1));
    nextPageBtn.addEventListener("click", () => goToPage(currentPageIndex + 1));
  }

  /* ---------- SCROLL: PROGRESS, ACTIVE PAGE & 3D IMAGE SLIDE ---------- */

  function handleScroll() {
    const scrollY = window.scrollY;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;

    if (scrollProgress && docHeight > 0) {
      const pct = Math.min(100, Math.max(0, (scrollY / docHeight) * 100));
      scrollProgress.style.width = `${pct}%`;
    }

    // Track active page
    pages.forEach((page, idx) => {
      const top = page.offsetTop - 160;
      if (scrollY >= top) {
        currentPageIndex = idx;
      }
    });

    const activeId = pages[currentPageIndex]?.id || "page-1";
    navLinks.forEach((link) => {
      link.classList.toggle("active", link.getAttribute("href") === `#${activeId}`);
    });

    if (pagerCounter) {
      pagerCounter.textContent = `0${currentPageIndex + 1} / 0${pages.length}`;
    }

    // 3D Center-to-Side Scroll Slide in Page 2 (Desktop/Tablet)
    if (stageSection && stageCard && !prefersReducedMotion.matches && window.innerWidth > 768) {
      const rect = stageSection.getBoundingClientRect();
      const viewH = window.innerHeight;
      // Progress from 0 (entering) to 1 (settled in view)
      const raw = (viewH - rect.top) / (viewH * 0.75);
      const t = Math.min(1, Math.max(0, raw));

      // Starts shifted toward center (+36%) and slides smoothly into left column (0%)
      const translateX = (1 - t) * 38;
      const rotateY = (1 - t) * -14 + 4;
      const scale = 1.06 - t * 0.06;

      stageCard.style.transform = `translateX(${translateX.toFixed(2)}%) rotateY(${rotateY.toFixed(2)}deg) scale(${scale.toFixed(3)})`;
    } else if (stageCard) {
      stageCard.style.transform = "none";
    }
  }

  window.addEventListener("scroll", handleScroll, { passive: true });
  window.addEventListener("resize", handleScroll, { passive: true });
  handleScroll();

  /* ---------- 3D MOUSE TILT ON PORTRAIT & INVENTION CARDS ---------- */

  if (!prefersReducedMotion.matches) {
    tiltCards.forEach((card) => {
      card.addEventListener("mousemove", (event) => {
        const rect = card.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width - 0.5;
        const y = (event.clientY - rect.top) / rect.height - 0.5;

        const rotateY = x * 12;
        const rotateX = -y * 10;

        card.style.transform = `perspective(1000px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) translateY(-4px)`;
      });

      card.addEventListener("mouseleave", () => {
        card.style.transform = "perspective(1000px) rotateX(0deg) rotateY(0deg) translateY(0)";
      });
    });
  }

  /* ---------- INTERACTIVE CARD DETAIL MODAL ---------- */

  const detailModal = document.getElementById("detailModal");
  const modalCloseBtn = document.getElementById("modalCloseBtn");
  const modalMedia = document.getElementById("modalMedia");
  const modalImage = document.getElementById("modalImage");
  const modalBadge = document.getElementById("modalBadge");
  const modalTitle = document.getElementById("modalTitle");
  const modalDesc = document.getElementById("modalDesc");
  const modalExtra = document.getElementById("modalExtra");

  function openCardModal({ badge, title, desc, extra, imgSrc, imgAlt }) {
    if (!detailModal) return;

    modalBadge.textContent = badge || "DETAILS";
    modalTitle.textContent = title || "";
    modalDesc.textContent = desc || "";

    if (extra) {
      modalExtra.textContent = extra;
      modalExtra.hidden = false;
    } else {
      modalExtra.hidden = true;
    }

    if (imgSrc) {
      modalImage.src = imgSrc;
      modalImage.alt = imgAlt || title || "";
      modalMedia.hidden = false;
    } else {
      modalMedia.hidden = true;
    }

    detailModal.hidden = false;
    document.body.style.overflow = "hidden";
  }

  function closeCardModal() {
    if (!detailModal || detailModal.hidden) return;
    detailModal.hidden = true;
    document.body.style.overflow = "";
  }

  function wireClickableCards(selector, extractData) {
    document.querySelectorAll(selector).forEach((card) => {
      card.setAttribute("tabindex", "0");
      card.setAttribute("role", "button");

      const trigger = () => openCardModal(extractData(card));

      card.addEventListener("click", trigger);
      card.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          trigger();
        }
      });
    });
  }

  wireClickableCards(".bio-card", (card) => ({
    badge: "BIOGRAPHY",
    title: card.querySelector("h3")?.textContent,
    desc: card.querySelector("p")?.textContent
  }));

  wireClickableCards(".inv-card-3d", (card) => ({
    badge: card.querySelector(".inv-badge")?.textContent || "INVENTION",
    title: card.querySelector("h3")?.textContent,
    desc: card.querySelector(".inv-body p:not(.inv-impact)")?.textContent,
    extra: card.querySelector(".inv-impact")?.textContent,
    imgSrc: card.querySelector("img")?.getAttribute("src"),
    imgAlt: card.querySelector("img")?.getAttribute("alt")
  }));

  wireClickableCards(".tl-item", (card) => ({
    badge: card.querySelector(".tl-year")?.textContent || "MILESTONE",
    title: card.querySelector("h3")?.textContent,
    desc: card.querySelector("p")?.textContent
  }));

  if (modalCloseBtn) {
    modalCloseBtn.addEventListener("click", closeCardModal);
  }

  if (detailModal) {
    detailModal.addEventListener("click", (event) => {
      if (event.target === detailModal) {
        closeCardModal();
      }
    });
  }

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      closeCardModal();
    }
  });
});
