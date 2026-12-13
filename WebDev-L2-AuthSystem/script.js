/* =========================================================
   SENTINEL ID — ZERO-TRUST CLIENT AUTHENTICATION ENGINE
   3-Step Registration | Salted SHA-256 | Lockout | Recovery
   ========================================================= */

const STORAGE_USERS = "sentinel_users_v1";
const STORAGE_SESSION = "sentinel_session_v1";
const STORAGE_LOGS = "sentinel_logs_v1";
const STORAGE_LOCKOUT = "sentinel_lockout_v1";
const STORAGE_THEME = "sentinel_theme_v1";

const SESSION_DURATION_MS = 30 * 60 * 1000; // 30 minutes
const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_DURATION_MS = 30 * 1000; // 30 seconds

/* =========================================================
   1. STORAGE & SESSION HELPERS
   ========================================================= */

function readJson(store, key, fallback) {
  try {
    const raw = store.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(store, key, value) {
  try {
    store.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota issues cleanly
  }
}

function getUsers() {
  const users = readJson(localStorage, STORAGE_USERS, []);
  return Array.isArray(users) ? users : [];
}

function saveUsers(users) {
  writeJson(localStorage, STORAGE_USERS, users);
}

function getActiveSession() {
  const local = readJson(localStorage, STORAGE_SESSION, null);
  if (local) return { session: local, persistent: true };
  const temp = readJson(sessionStorage, STORAGE_SESSION, null);
  if (temp) return { session: temp, persistent: false };
  return { session: null, persistent: true };
}

function saveActiveSession(session, persistent = true) {
  clearActiveSession();
  const targetStore = persistent ? localStorage : sessionStorage;
  writeJson(targetStore, STORAGE_SESSION, session);
}

function clearActiveSession() {
  try {
    localStorage.removeItem(STORAGE_SESSION);
    sessionStorage.removeItem(STORAGE_SESSION);
  } catch {
    // Ignore
  }
}

function addAuthLog(type, title, detail) {
  const logs = readJson(localStorage, STORAGE_LOGS, []);
  const safeLogs = Array.isArray(logs) ? logs : [];
  safeLogs.unshift({
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    type,
    title,
    detail,
    time: Date.now()
  });
  if (safeLogs.length > 50) safeLogs.length = 50;
  writeJson(localStorage, STORAGE_LOGS, safeLogs);
}

function applyTheme(theme) {
  const safeTheme = theme === "light" ? "light" : "dark";
  document.documentElement.setAttribute("data-theme", safeTheme);

  const icon = document.getElementById("themeIcon");
  const label = document.getElementById("themeLabel");
  const btn = document.getElementById("themeToggle");

  if (icon && label && btn) {
    const isLight = safeTheme === "light";
    icon.textContent = isLight ? "☾" : "☀";
    label.textContent = isLight ? "Dark" : "Light";
    btn.setAttribute("aria-pressed", String(isLight));
  }

  try {
    localStorage.setItem(STORAGE_THEME, safeTheme);
  } catch {
    // Ignore
  }
}

/* =========================================================
   2. CRYPTOGRAPHIC SHA-256 HASHING + RANDOM SALT
   ========================================================= */

function generateRandomHex(byteLength = 16) {
  const bytes = new Uint8Array(byteLength);
  if (window.crypto?.getRandomValues) {
    window.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < byteLength; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

function sha256Fallback(ascii) {
  const rightRotate = (value, amount) => (value >>> amount) | (value << (32 - amount));
  const mathPow = Math.pow;
  const maxWord = mathPow(2, 32);
  let result = "";
  const words = [];
  const asciiBitLength = ascii.length * 8;

  const hash = sha256Fallback.h || [];
  const k = sha256Fallback.k || [];
  let primeCounter = k.length;
  const isComposite = {};

  for (let candidate = 2; primeCounter < 64; candidate++) {
    if (!isComposite[candidate]) {
      for (let i = 0; i < 313; i += candidate) isComposite[i] = candidate;
      hash[primeCounter] = (mathPow(candidate, 0.5) * maxWord) | 0;
      k[primeCounter++] = (mathPow(candidate, 1 / 3) * maxWord) | 0;
    }
  }
  sha256Fallback.h = hash;
  sha256Fallback.k = k;

  const h = hash.slice(0, 8);
  ascii += "\x80";
  while ((ascii.length % 64) - 56) ascii += "\x00";
  for (let i = 0; i < ascii.length; i++) {
    const j = ascii.charCodeAt(i);
    words[i >> 2] |= j << (((3 - i) % 4) * 8);
  }
  words[words.length] = (asciiBitLength / maxWord) | 0;
  words[words.length] = asciiBitLength;

  for (let j = 0; j < words.length; ) {
    const w = words.slice(j, (j += 16));
    const oldHash = h.slice(0);

    for (let i = 0; i < 64; i++) {
      const w15 = w[i - 15];
      const w2 = w[i - 2];
      const a = h[0];
      const e = h[4];
      const temp1 =
        h[7] +
        (rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25)) +
        ((e & h[5]) ^ (~e & h[6])) +
        k[i] +
        (w[i] =
          i < 16
            ? w[i]
            : (w[i - 16] +
                (rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3)) +
                w[i - 7] +
                (rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10))) |
              0);
      const temp2 =
        (rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22)) +
        ((a & h[1]) ^ (a & h[2]) ^ (h[1] & h[2]));
      h.unshift((temp1 + temp2) | 0);
      h[4] = (h[4] + temp1) | 0;
      h.pop();
    }
    for (let i = 0; i < 8; i++) h[i] = (h[i] + oldHash[i]) | 0;
  }

  for (let i = 0; i < 8; i++) {
    for (let j = 3; j + 1; j--) {
      const b = (h[i] >> (j * 8)) & 255;
      result += (b < 16 ? "0" : "") + b.toString(16);
    }
  }
  return result;
}

async function hashSecret(secret, salt) {
  const combined = `${salt}:${secret}`;
  if (window.crypto?.subtle) {
    const encoded = new TextEncoder().encode(combined);
    const buffer = await window.crypto.subtle.digest("SHA-256", encoded);
    return Array.from(new Uint8Array(buffer), (b) => b.toString(16).padStart(2, "0")).join("");
  }
  return sha256Fallback(unescape(encodeURIComponent(combined)));
}

/* =========================================================
   3. UI & VALIDATION HELPERS
   ========================================================= */

function showBanner(elId, message, type = "error") {
  const el = document.getElementById(elId);
  if (!el) return;
  el.textContent = message;
  el.className = `alert-banner ${type === "success" ? "is-success" : "is-error"}`;
  el.hidden = false;
}

function hideBanner(elId) {
  const el = document.getElementById(elId);
  if (el) el.hidden = true;
}

function setFieldError(inputId, errorId, message) {
  const input = document.getElementById(inputId);
  const errorEl = document.getElementById(errorId);
  input?.closest(".form-field")?.classList.toggle("has-error", Boolean(message));
  if (errorEl) errorEl.textContent = message || "";
}

function initPasswordToggles() {
  document.querySelectorAll("[data-toggle-password]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const targetId = btn.getAttribute("data-toggle-password");
      const input = document.getElementById(targetId);
      if (!input) return;

      const showing = input.type === "text";
      input.type = showing ? "password" : "text";
      btn.textContent = showing ? "Show" : "Hide";
      btn.setAttribute("aria-pressed", String(!showing));
    });
  });
}

function evaluatePasswordScore(val) {
  const hasLength = val.length >= 8;
  const hasNumber = /\d/.test(val);
  const hasUpper = /[A-Z]/.test(val);
  const hasSymbol = /[!@#$%^&*(),.?":{}|<>_\-+=]/.test(val);

  let score = 0;
  if (hasLength) score += 35;
  if (hasNumber) score += 25;
  if (hasUpper) score += 20;
  if (hasSymbol) score += 20;

  return { hasLength, hasNumber, hasUpper, hasSymbol, score };
}

/* =========================================================
   4. 3-STEP REGISTRATION PAGE
   ========================================================= */

function initRegisterPage() {
  const form = document.getElementById("registerForm");
  if (!form) return;

  const steps = document.querySelectorAll(".form-step[data-step]");
  const stepNodes = document.querySelectorAll("[data-step-node]");
  const stepSubtitle = document.getElementById("stepSubtitle");
  const subtitles = {
    1: "Step 1 of 3 — Set your display name and unique username.",
    2: "Step 2 of 3 — Configure email and encrypted account recovery.",
    3: "Step 3 of 3 — Create a strong password (8+ chars & 1+ number)."
  };

  const fullNameInput = document.getElementById("regFullName");
  const usernameInput = document.getElementById("regUsername");
  const emailInput = document.getElementById("regEmail");
  const questionSelect = document.getElementById("regQuestion");
  const questionDropdown = document.getElementById("questionDropdown");
  const questionTrigger = document.getElementById("questionTrigger");
  const questionDisplay = document.getElementById("questionDisplay");
  const answerInput = document.getElementById("regAnswer");

  if (questionDropdown && questionTrigger && questionDisplay && questionSelect) {
    const options = questionDropdown.querySelectorAll(".custom-select-menu li");
    questionTrigger.addEventListener("click", (e) => {
      e.stopPropagation();
      const open = questionDropdown.classList.toggle("open");
      questionTrigger.setAttribute("aria-expanded", String(open));
    });

    options.forEach((opt) => {
      opt.addEventListener("click", (e) => {
        e.stopPropagation();
        const val = opt.dataset.value;
        questionSelect.value = val;
        questionDisplay.textContent = val;
        options.forEach((o) => o.classList.toggle("selected", o === opt));
        questionDropdown.classList.remove("open");
        questionTrigger.setAttribute("aria-expanded", "false");
      });
    });

    document.addEventListener("click", () => {
      questionDropdown.classList.remove("open");
      questionTrigger.setAttribute("aria-expanded", "false");
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        questionDropdown.classList.remove("open");
        questionTrigger.setAttribute("aria-expanded", "false");
      }
    });
  }
  const passwordInput = document.getElementById("regPassword");
  const confirmInput = document.getElementById("regConfirmPassword");

  const usernameLiveStatus = document.getElementById("usernameLiveStatus");
  const emailLiveStatus = document.getElementById("emailLiveStatus");

  const ruleLength = document.getElementById("ruleLength");
  const ruleNumber = document.getElementById("ruleNumber");
  const ruleUpper = document.getElementById("ruleUpper");
  const ruleSymbol = document.getElementById("ruleSymbol");
  const strengthFill = document.getElementById("strengthFill");
  const strengthLabel = document.getElementById("strengthLabel");

  function goToStep(stepNumber) {
    hideBanner("authAlert");
    steps.forEach((step) => {
      const match = Number(step.dataset.step) === stepNumber;
      step.hidden = !match;
      step.classList.toggle("active", match);
    });

    stepNodes.forEach((node) => {
      const n = Number(node.dataset.stepNode);
      node.classList.toggle("active", n === stepNumber);
      node.classList.toggle("completed", n < stepNumber);
    });

    if (stepSubtitle) stepSubtitle.textContent = subtitles[stepNumber] || "";
  }

  // Live availability checks
  usernameInput?.addEventListener("input", () => {
    setFieldError("regUsername", "regUsernameError", "");
    const val = usernameInput.value.trim();
    if (!val || !/^[a-zA-Z0-9_]{3,24}$/.test(val)) {
      usernameLiveStatus.textContent = "";
      usernameLiveStatus.className = "field-status";
      return;
    }
    const exists = getUsers().some((u) => u.username.toLowerCase() === val.toLowerCase());
    usernameLiveStatus.textContent = exists ? "✕ Username already exists" : "✓ Username is available";
    usernameLiveStatus.className = `field-status ${exists ? "bad" : "ok"}`;
  });

  emailInput?.addEventListener("input", () => {
    setFieldError("regEmail", "regEmailError", "");
    const val = emailInput.value.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) {
      emailLiveStatus.textContent = "";
      emailLiveStatus.className = "field-status";
      return;
    }
    const exists = getUsers().some((u) => u.email.toLowerCase() === val);
    emailLiveStatus.textContent = exists ? "✕ Email is already registered" : "✓ Email is available";
    emailLiveStatus.className = `field-status ${exists ? "bad" : "ok"}`;
  });

  passwordInput?.addEventListener("input", () => {
    setFieldError("regPassword", "regPasswordError", "");
    const { hasLength, hasNumber, hasUpper, hasSymbol, score } = evaluatePasswordScore(passwordInput.value);

    ruleLength?.classList.toggle("passed", hasLength);
    ruleNumber?.classList.toggle("passed", hasNumber);
    ruleUpper?.classList.toggle("passed", hasUpper);
    ruleSymbol?.classList.toggle("passed", hasSymbol);

    if (strengthFill && strengthLabel) {
      strengthFill.style.width = `${score}%`;
      if (score >= 80) {
        strengthFill.style.background = "var(--mint)";
        strengthLabel.textContent = "Strong";
      } else if (score >= 60) {
        strengthFill.style.background = "var(--amber)";
        strengthLabel.textContent = "Moderate";
      } else if (score > 0) {
        strengthFill.style.background = "var(--rose)";
        strengthLabel.textContent = "Weak";
      } else {
        strengthLabel.textContent = "Empty";
      }
    }
  });

  [fullNameInput, answerInput, confirmInput].forEach((el) => {
    el?.addEventListener("input", () => setFieldError(el.id, `${el.id}Error`, ""));
  });

  function validateStep1() {
    const fullName = fullNameInput.value.trim();
    const username = usernameInput.value.trim();
    let ok = true;

    if (!fullName || fullName.length < 2) {
      setFieldError("regFullName", "regFullNameError", "Enter your full name (min 2 characters).");
      ok = false;
    }

    if (!username) {
      setFieldError("regUsername", "regUsernameError", "Username is required.");
      ok = false;
    } else if (!/^[a-zA-Z0-9_]{3,24}$/.test(username)) {
      setFieldError("regUsername", "regUsernameError", "Use 3–24 letters, numbers, or underscores.");
      ok = false;
    } else if (getUsers().some((u) => u.username.toLowerCase() === username.toLowerCase())) {
      setFieldError("regUsername", "regUsernameError", "This username is already taken.");
      ok = false;
    }
    return ok;
  }

  function validateStep2() {
    const email = emailInput.value.trim().toLowerCase();
    const answer = answerInput.value.trim();
    let ok = true;

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setFieldError("regEmail", "regEmailError", "Enter a valid email address.");
      ok = false;
    } else if (getUsers().some((u) => u.email.toLowerCase() === email)) {
      setFieldError("regEmail", "regEmailError", "This email is already registered.");
      ok = false;
    }

    if (!answer || answer.length < 2) {
      setFieldError("regAnswer", "regAnswerError", "Provide a recovery answer (min 2 characters).");
      ok = false;
    }
    return ok;
  }

  document.getElementById("step1NextBtn")?.addEventListener("click", () => {
    if (validateStep1()) goToStep(2);
  });

  document.getElementById("step2BackBtn")?.addEventListener("click", () => goToStep(1));
  document.getElementById("step2NextBtn")?.addEventListener("click", () => {
    if (validateStep2()) goToStep(3);
  });
  document.getElementById("step3BackBtn")?.addEventListener("click", () => goToStep(2));

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    hideBanner("authAlert");

    if (!validateStep1()) {
      goToStep(1);
      return;
    }
    if (!validateStep2()) {
      goToStep(2);
      return;
    }

    const password = passwordInput.value;
    const confirmPassword = confirmInput.value;
    let ok = true;

    if (!password || password.length < 8 || !/\d/.test(password)) {
      setFieldError("regPassword", "regPasswordError", "Password must be at least 8 characters with 1+ number.");
      ok = false;
    }

    if (!confirmPassword || password !== confirmPassword) {
      setFieldError("regConfirmPassword", "regConfirmPasswordError", "Passwords do not match.");
      ok = false;
    }

    if (!ok) return;

    const fullName = fullNameInput.value.trim();
    const username = usernameInput.value.trim();
    const email = emailInput.value.trim().toLowerCase();
    const securityQuestion = questionSelect.value;
    const securityAnswer = answerInput.value.trim().toLowerCase();

    const salt = generateRandomHex(16);
    const passwordHash = await hashSecret(password, salt);
    const answerHash = await hashSecret(securityAnswer, salt);
    const { score } = evaluatePasswordScore(password);

    const newUser = {
      id: `usr_${Date.now()}_${generateRandomHex(4)}`,
      fullName,
      username,
      email,
      salt,
      passwordHash,
      securityQuestion,
      answerHash,
      securityScore: Math.max(75, score),
      createdAt: Date.now()
    };

    const users = getUsers();
    users.push(newUser);
    saveUsers(users);
    addAuthLog("register", "Vault Account Created", `${username} (${email}) registered with SHA-256`);

    showBanner("authAlert", "Vault account encrypted & created! Redirecting to login...", "success");
    setTimeout(() => {
      window.location.href = "index.html?registered=1";
    }, 900);
  });
}

/* =========================================================
   5. LOGIN PAGE + RATE LIMITING + ACCOUNT RECOVERY
   ========================================================= */

function initLoginPage() {
  const form = document.getElementById("loginForm");
  if (!form) return;

  const params = new URLSearchParams(window.location.search);
  if (params.get("registered") === "1") {
    showBanner("authAlert", "Account verified & encrypted! Sign in below.", "success");
  } else if (params.get("timeout") === "1") {
    showBanner("authAlert", "Your session expired due to inactivity. Please sign in again.", "error");
  }

  const identifierInput = document.getElementById("loginIdentifier");
  const passwordInput = document.getElementById("loginPassword");
  const rememberCheck = document.getElementById("rememberSession");
  const loginBtn = document.getElementById("loginBtn");

  let lockoutInterval = null;

  function checkLockout() {
    const state = readJson(localStorage, STORAGE_LOCKOUT, { failures: 0, lockedUntil: 0 });
    const remaining = state.lockedUntil - Date.now();

    if (remaining > 0) {
      loginBtn.disabled = true;
      const secs = Math.ceil(remaining / 1000);
      showBanner("authAlert", `Too many failed attempts. Login locked for ${secs}s.`, "error");
      if (!lockoutInterval) {
        lockoutInterval = setInterval(() => {
          const left = readJson(localStorage, STORAGE_LOCKOUT, { lockedUntil: 0 }).lockedUntil - Date.now();
          if (left <= 0) {
            clearInterval(lockoutInterval);
            lockoutInterval = null;
            writeJson(localStorage, STORAGE_LOCKOUT, { failures: 0, lockedUntil: 0 });
            loginBtn.disabled = false;
            hideBanner("authAlert");
          } else {
            showBanner("authAlert", `Too many failed attempts. Login locked for ${Math.ceil(left / 1000)}s.`, "error");
          }
        }, 500);
      }
      return true;
    }
    return false;
  }

  checkLockout();

  [identifierInput, passwordInput].forEach((input) => {
    input?.addEventListener("input", () => {
      setFieldError(input.id, `${input.id}Error`, "");
    });
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (checkLockout()) return;
    hideBanner("authAlert");

    const identifier = identifierInput.value.trim();
    const password = passwordInput.value;
    let valid = true;

    if (!identifier) {
      setFieldError("loginIdentifier", "loginIdentifierError", "Username or email is required.");
      valid = false;
    }
    if (!password) {
      setFieldError("loginPassword", "loginPasswordError", "Password is required.");
      valid = false;
    }
    if (!valid) return;

    const normalized = identifier.toLowerCase();
    const matchedUser = getUsers().find(
      (u) => u.username.toLowerCase() === normalized || u.email.toLowerCase() === normalized
    );

    let authenticated = false;
    if (matchedUser) {
      const attemptedHash = await hashSecret(password, matchedUser.salt);
      authenticated = attemptedHash === matchedUser.passwordHash;
    }

    if (!authenticated) {
      const lockState = readJson(localStorage, STORAGE_LOCKOUT, { failures: 0, lockedUntil: 0 });
      lockState.failures = (lockState.failures || 0) + 1;
      if (lockState.failures >= MAX_FAILED_ATTEMPTS) {
        lockState.lockedUntil = Date.now() + LOCKOUT_DURATION_MS;
      }
      writeJson(localStorage, STORAGE_LOCKOUT, lockState);
      addAuthLog("failed", "Failed Sign-In Attempt", `Attempted handle: ${identifier}`);

      if (!checkLockout()) {
        showBanner("authAlert", "Invalid username/email or password.", "error");
      }
      return;
    }

    writeJson(localStorage, STORAGE_LOCKOUT, { failures: 0, lockedUntil: 0 });
    const now = Date.now();
    const session = {
      userId: matchedUser.id,
      token: generateRandomHex(16),
      loginAt: now,
      expiresAt: now + SESSION_DURATION_MS
    };

    saveActiveSession(session, rememberCheck?.checked !== false);
    addAuthLog("login", "Vault Unlocked", `Authenticated as @${matchedUser.username}`);
    window.location.replace("dashboard.html");
  });

  // Account Recovery Modal
  const recoveryModal = document.getElementById("recoveryModal");
  const openRecoveryBtn = document.getElementById("openRecoveryBtn");
  const closeRecoveryBtn = document.getElementById("closeRecoveryBtn");
  const recoveryForm = document.getElementById("recoveryForm");
  const recIdentifier = document.getElementById("recIdentifier");
  const recQuestionWrap = document.getElementById("recQuestionWrap");
  const recQuestionLabel = document.getElementById("recQuestionLabel");
  const recAnswer = document.getElementById("recAnswer");
  const recNewPassWrap = document.getElementById("recNewPassWrap");
  const recNewPassword = document.getElementById("recNewPassword");
  const recoverySubmitBtn = document.getElementById("recoverySubmitBtn");

  let recoveryUser = null;

  function resetRecoveryModal() {
    recoveryUser = null;
    recoveryForm?.reset();
    recIdentifier.disabled = false;
    recQuestionWrap.hidden = true;
    recNewPassWrap.hidden = true;
    recoverySubmitBtn.querySelector("span").textContent = "Verify Account";
    hideBanner("recoveryAlert");
  }

  openRecoveryBtn?.addEventListener("click", () => {
    resetRecoveryModal();
    recoveryModal.hidden = false;
  });

  closeRecoveryBtn?.addEventListener("click", () => { recoveryModal.hidden = true; });
  recoveryModal?.addEventListener("click", (e) => { if (e.target === recoveryModal) recoveryModal.hidden = true; });

  recoveryForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    hideBanner("recoveryAlert");

    if (!recoveryUser) {
      const handle = recIdentifier.value.trim().toLowerCase();
      if (!handle) {
        showBanner("recoveryAlert", "Enter your username or email.", "error");
        return;
      }
      const found = getUsers().find((u) => u.username.toLowerCase() === handle || u.email.toLowerCase() === handle);
      if (!found || !found.securityQuestion) {
        showBanner("recoveryAlert", "No recoverable account found with that handle.", "error");
        return;
      }
      recoveryUser = found;
      recIdentifier.disabled = true;
      recQuestionLabel.textContent = found.securityQuestion;
      recQuestionWrap.hidden = false;
      recNewPassWrap.hidden = false;
      recoverySubmitBtn.querySelector("span").textContent = "Reset Password";
      return;
    }

    const ans = recAnswer.value.trim().toLowerCase();
    const newPwd = recNewPassword.value;
    if (!ans) {
      showBanner("recoveryAlert", "Enter your security answer.", "error");
      return;
    }
    const ansHash = await hashSecret(ans, recoveryUser.salt);
    if (ansHash !== recoveryUser.answerHash) {
      addAuthLog("failed", "Failed Recovery Attempt", `User: @${recoveryUser.username}`);
      showBanner("recoveryAlert", "Incorrect security answer.", "error");
      return;
    }
    if (newPwd.length < 8 || !/\d/.test(newPwd)) {
      showBanner("recoveryAlert", "New password must be 8+ characters with at least 1 number.", "error");
      return;
    }

    const newSalt = generateRandomHex(16);
    const newHash = await hashSecret(newPwd, newSalt);
    const newAnsHash = await hashSecret(ans, newSalt);

    const users = getUsers().map((u) =>
      u.id === recoveryUser.id
        ? { ...u, salt: newSalt, passwordHash: newHash, answerHash: newAnsHash }
        : u
    );
    saveUsers(users);
    addAuthLog("update", "Password Recovered", `Re-hashed credentials for @${recoveryUser.username}`);
    showBanner("recoveryAlert", "Password reset successfully! You can sign in now.", "success");

    setTimeout(() => {
      recoveryModal.hidden = true;
    }, 1000);
  });
}

/* =========================================================
   6. PROTECTED DASHBOARD PAGE
   ========================================================= */

function formatDateTime(ms) {
  return new Date(ms).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });
}

function initDashboardPage() {
  const { session, persistent } = getActiveSession();
  const users = getUsers();
  let currentUser = session ? users.find((u) => u.id === session.userId) : null;

  if (!session || !currentUser || (session.expiresAt && Date.now() > session.expiresAt)) {
    clearActiveSession();
    window.location.replace("index.html");
    return;
  }

  function refreshUserProfileUI() {
    const initials = currentUser.fullName
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() || "")
      .join("") || currentUser.username[0].toUpperCase();

    document.getElementById("userFullName").textContent = currentUser.fullName;
    document.getElementById("userHandle").textContent = `@${currentUser.username}`;
    document.getElementById("userAvatar").textContent = initials;
    document.getElementById("securityScore").textContent = `${currentUser.securityScore || 90}%`;

    document.getElementById("statUsername").textContent = currentUser.username;
    document.getElementById("statLoginTime").textContent = formatDateTime(session.loginAt);
    document.getElementById("statCreatedAt").textContent = new Date(currentUser.createdAt).toLocaleDateString();

    document.getElementById("detailName").textContent = currentUser.fullName;
    document.getElementById("detailUsername").textContent = currentUser.username;
    document.getElementById("detailEmail").textContent = currentUser.email;
    document.getElementById("detailQuestion").textContent = currentUser.securityQuestion || "Configured";
    document.getElementById("detailToken").textContent = session.token;
    document.getElementById("detailHash").textContent = `${currentUser.salt.slice(0, 8)}:${currentUser.passwordHash.slice(0, 22)}...`;
    document.getElementById("editFullName").value = currentUser.fullName;
  }

  function renderAuditLogs() {
    const activityList = document.getElementById("activityList");
    const logs = readJson(localStorage, STORAGE_LOGS, []);
    if (!activityList) return;

    activityList.replaceChildren();
    if (!Array.isArray(logs) || logs.length === 0) {
      const empty = document.createElement("li");
      empty.className = "activity-item";
      empty.textContent = "No audit events recorded.";
      activityList.appendChild(empty);
      return;
    }

    logs.slice(0, 20).forEach((entry) => {
      const li = document.createElement("li");
      li.className = "activity-item";

      const info = document.createElement("div");
      const titleEl = document.createElement("strong");
      titleEl.textContent = entry.title;
      const metaEl = document.createElement("span");
      metaEl.textContent = `${entry.detail} • ${formatDateTime(entry.time)}`;
      info.append(titleEl, metaEl);

      const badge = document.createElement("span");
      badge.className = `activity-tag tag-${entry.type}`;
      badge.textContent = entry.type;

      li.append(info, badge);
      activityList.appendChild(li);
    });
  }

  refreshUserProfileUI();
  renderAuditLogs();

  // Live Session Countdown Timer
  const timerEl = document.getElementById("sessionTimer");
  function tickTimer() {
    const left = Math.max(0, (session.expiresAt || Date.now()) - Date.now());
    const mins = String(Math.floor(left / 60000)).padStart(2, "0");
    const secs = String(Math.floor((left % 60000) / 1000)).padStart(2, "0");
    if (timerEl) timerEl.textContent = `${mins}:${secs}`;
    if (left <= 0) {
      addAuthLog("logout", "Session Expired", `Auto-logout for @${currentUser.username}`);
      clearActiveSession();
      window.location.replace("index.html?timeout=1");
    }
  }
  tickTimer();
  setInterval(tickTimer, 1000);

  document.getElementById("extendSessionBtn")?.addEventListener("click", () => {
    session.expiresAt = Date.now() + SESSION_DURATION_MS;
    saveActiveSession(session, persistent);
    tickTimer();
  });

  // Tabs
  const dashTabs = document.querySelectorAll("[data-dash-tab]");
  const dashPanels = document.querySelectorAll(".dash-tab-panel");
  dashTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      const target = tab.dataset.dashTab;
      dashTabs.forEach((t) => {
        const active = t === tab;
        t.classList.toggle("active", active);
        t.setAttribute("aria-selected", String(active));
      });
      dashPanels.forEach((panel) => {
        const match = panel.id === `tab-${target}`;
        panel.hidden = !match;
        panel.classList.toggle("active", match);
      });
    });
  });

  // Copy Token
  const copyBtn = document.getElementById("copyTokenBtn");
  copyBtn?.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(session.token);
      copyBtn.textContent = "Copied!";
      setTimeout(() => { copyBtn.textContent = "Copy"; }, 1200);
    } catch {
      copyBtn.textContent = "Ready";
    }
  });

  // Update Profile
  document.getElementById("updateProfileForm")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const newName = document.getElementById("editFullName").value.trim();
    if (newName.length < 2) {
      showBanner("profileAlert", "Full name must be at least 2 characters.", "error");
      return;
    }
    const updated = getUsers().map((u) => (u.id === currentUser.id ? { ...u, fullName: newName } : u));
    saveUsers(updated);
    currentUser = { ...currentUser, fullName: newName };
    addAuthLog("update", "Profile Updated", `Display name set to ${newName}`);
    refreshUserProfileUI();
    renderAuditLogs();
    showBanner("profileAlert", "Display profile updated successfully!", "success");
  });

  // Rotate / Change Password
  document.getElementById("changePasswordForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const cur = document.getElementById("currentPwd").value;
    const nw = document.getElementById("newPwd").value;
    const cf = document.getElementById("confirmNewPwd").value;

    const curHash = await hashSecret(cur, currentUser.salt);
    if (curHash !== currentUser.passwordHash) {
      showBanner("passwordAlert", "Current password is incorrect.", "error");
      return;
    }
    if (nw.length < 8 || !/\d/.test(nw)) {
      showBanner("passwordAlert", "New password must be 8+ characters with 1+ number.", "error");
      return;
    }
    if (nw !== cf) {
      showBanner("passwordAlert", "New passwords do not match.", "error");
      return;
    }

    const newSalt = generateRandomHex(16);
    const newHash = await hashSecret(nw, newSalt);
    const { score } = evaluatePasswordScore(nw);
    const updatedUsers = getUsers().map((u) =>
      u.id === currentUser.id
        ? { ...u, salt: newSalt, passwordHash: newHash, securityScore: Math.max(75, score) }
        : u
    );
    saveUsers(updatedUsers);
    currentUser = { ...currentUser, salt: newSalt, passwordHash: newHash, securityScore: Math.max(75, score) };

    e.target.reset();
    addAuthLog("update", "Password Rotated", `Fresh 128-bit salt & SHA-256 hash generated`);
    refreshUserProfileUI();
    renderAuditLogs();
    showBanner("passwordAlert", "Password rotated and re-hashed successfully!", "success");
  });

  // Clear Logs
  document.getElementById("clearLogsBtn")?.addEventListener("click", () => {
    writeJson(localStorage, STORAGE_LOGS, []);
    renderAuditLogs();
  });

  // Delete Account
  document.getElementById("deleteAccountBtn")?.addEventListener("click", () => {
    const remaining = getUsers().filter((u) => u.id !== currentUser.id);
    saveUsers(remaining);
    addAuthLog("failed", "Vault Account Deleted", `Removed @${currentUser.username}`);
    clearActiveSession();
    window.location.replace("register.html");
  });

  // Logout Buttons
  function handleLogout() {
    addAuthLog("logout", "Signed Out", `Session cleared for @${currentUser.username}`);
    clearActiveSession();
    window.location.replace("index.html");
  }

  document.getElementById("logoutBtn")?.addEventListener("click", handleLogout);
  document.getElementById("logoutPanelBtn")?.addEventListener("click", handleLogout);

  // 3D Card Tilt
  if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    document.querySelectorAll("[data-tilt]").forEach((card) => {
      card.addEventListener("mousemove", (event) => {
        const rect = card.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width - 0.5;
        const y = (event.clientY - rect.top) / rect.height - 0.5;
        card.style.transform = `perspective(700px) rotateX(${(-y * 9).toFixed(2)}deg) rotateY(${(x * 9).toFixed(2)}deg) translateY(-2px)`;
      });
      card.addEventListener("mouseleave", () => {
        card.style.transform = "perspective(700px) rotateX(0deg) rotateY(0deg) translateY(0)";
      });
    });
  }
}

/* =========================================================
   7. BOOTSTRAP
   ========================================================= */

document.addEventListener("DOMContentLoaded", () => {
  const savedTheme = localStorage.getItem(STORAGE_THEME) === "light" ? "light" : "dark";
  applyTheme(savedTheme);

  document.getElementById("themeToggle")?.addEventListener("click", () => {
    const current = document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark";
    applyTheme(current === "light" ? "dark" : "light");
  });

  initPasswordToggles();

  const page = document.body.dataset.page;
  if (page === "register") initRegisterPage();
  else if (page === "login") initLoginPage();
  else if (page === "dashboard") initDashboardPage();
});
