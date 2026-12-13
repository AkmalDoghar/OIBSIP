/* =========================================================
   TASKFLOW 3D — TO-DO APPLICATION ENGINE
   Custom Dropdowns, Custom Calendar Picker, Inline Edit, localStorage
   ========================================================= */

const STORAGE_KEY_TASKS = "taskflow3d_tasks_v1";
const STORAGE_KEY_THEME = "taskflow3d_theme_v1";
const STORAGE_KEY_HISTORY = "taskflow3d_history_v1";

/* ---------- APPLICATION STATE ---------- */

let tasks = [];
let taskHistory = [];
let historyTabFilter = "all";
let editingTaskId = null;
let searchQuery = "";
let priorityFilter = "all";
let statusFilter = "all";
let sortOrder = "newest";

let selectedPriority = "medium";
let selectedCategory = "Work";
let selectedDueDate = "";

/* ---------- DOM ELEMENTS ---------- */

const htmlRoot = document.documentElement;
const themeToggle = document.getElementById("themeToggle");
const themeIcon = document.getElementById("themeIcon");
const themeLabel = document.getElementById("themeLabel");

const taskForm = document.getElementById("taskForm");
const taskInput = document.getElementById("taskInput");
const addTaskBtn = document.getElementById("addTaskBtn");

const searchInput = document.getElementById("searchInput");
const filterPills = document.querySelectorAll(".filter-pill");

const pendingPanel = document.getElementById("pendingPanel");
const completedPanel = document.getElementById("completedPanel");
const pendingList = document.getElementById("pendingList");
const completedList = document.getElementById("completedList");
const pendingEmpty = document.getElementById("pendingEmpty");
const completedEmpty = document.getElementById("completedEmpty");

const pendingCountLabel = document.getElementById("pendingCountLabel");
const completedCountLabel = document.getElementById("completedCountLabel");
const clearCompletedBtn = document.getElementById("clearCompletedBtn");

const statTotal = document.getElementById("statTotal");
const statPending = document.getElementById("statPending");
const statCompleted = document.getElementById("statCompleted");
const statHigh = document.getElementById("statHigh");
const completionPercent = document.getElementById("completionPercent");
const progressFill = document.getElementById("progressFill");

const historyToggle = document.getElementById("historyToggle");
const historyModal = document.getElementById("historyModal");
const historyList = document.getElementById("historyList");
const historyEmpty = document.getElementById("historyEmpty");
const clearHistoryBtn = document.getElementById("clearHistoryBtn");
const closeHistoryBtn = document.getElementById("closeHistoryBtn");
const historyTabs = document.querySelectorAll(".history-tab");

/* =========================================================
   1. PERSISTENCE (localStorage)
   ========================================================= */

function loadTasks() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_TASKS);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveTasks() {
  try {
    localStorage.setItem(STORAGE_KEY_TASKS, JSON.stringify(tasks));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

function loadHistory() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_HISTORY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveHistory() {
  try {
    localStorage.setItem(STORAGE_KEY_HISTORY, JSON.stringify(taskHistory));
  } catch {
    // Ignore storage errors
  }
}

function logHistory(type, text, snapshot = null) {
  taskHistory.unshift({
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    type,
    text,
    snapshot,
    restored: false,
    time: Date.now()
  });

  if (taskHistory.length > 100) {
    taskHistory.length = 100;
  }
  saveHistory();
}

function loadTheme() {
  try {
    return localStorage.getItem(STORAGE_KEY_THEME) === "light" ? "light" : "dark";
  } catch {
    return "dark";
  }
}

function applyTheme(theme) {
  htmlRoot.setAttribute("data-theme", theme);
  const isLight = theme === "light";

  if (themeIcon && themeLabel && themeToggle) {
    themeIcon.textContent = isLight ? "☾" : "☀";
    themeLabel.textContent = isLight ? "Dark" : "Light";
    themeToggle.setAttribute("aria-pressed", String(isLight));
    themeToggle.setAttribute("aria-label", isLight ? "Switch to dark theme" : "Switch to light theme");
  }

  try {
    localStorage.setItem(STORAGE_KEY_THEME, theme);
  } catch {
    // Ignore storage errors
  }
}

/* =========================================================
   2. CUSTOM DROPDOWN ENGINE
   ========================================================= */

function closeAllMenus(exceptEl = null) {
  document.querySelectorAll(".custom-select.open").forEach((sel) => {
    if (sel !== exceptEl) {
      sel.classList.remove("open");
      sel.querySelector(".custom-select-trigger")?.setAttribute("aria-expanded", "false");
    }
  });

  const datePicker = document.getElementById("customDatePicker");
  const datePopover = document.getElementById("datePopover");
  if (datePicker && datePopover && exceptEl !== datePicker) {
    datePicker.classList.remove("open");
    datePopover.hidden = true;
    document.getElementById("dateTrigger")?.setAttribute("aria-expanded", "false");
  }
}

function initCustomDropdown(dropdownId, onChange) {
  const root = document.getElementById(dropdownId);
  if (!root) return null;

  const trigger = root.querySelector(".custom-select-trigger");
  const valueSlot = root.querySelector(".select-value");
  const options = root.querySelectorAll(".custom-select-menu li");

  trigger.addEventListener("click", (event) => {
    event.stopPropagation();
    const isOpening = !root.classList.contains("open");
    closeAllMenus(isOpening ? root : null);
    root.classList.toggle("open", isOpening);
    trigger.setAttribute("aria-expanded", String(isOpening));
  });

  function setValue(val, notify = true) {
    let matchedOption = null;
    options.forEach((opt) => {
      const match = opt.dataset.value === val;
      opt.classList.toggle("selected", match);
      if (match) matchedOption = opt;
    });

    if (matchedOption) {
      root.dataset.value = val;
      valueSlot.replaceChildren();
      matchedOption.childNodes.forEach((node) => {
        valueSlot.appendChild(node.cloneNode(true));
      });
      if (notify && onChange) {
        onChange(val);
      }
    }
  }

  options.forEach((opt) => {
    opt.addEventListener("click", (event) => {
      event.stopPropagation();
      setValue(opt.dataset.value, true);
      closeAllMenus();
    });
  });

  return { setValue };
}

/* =========================================================
   3. CUSTOM 3D DATE PICKER
   ========================================================= */

const datePicker = document.getElementById("customDatePicker");
const dateTrigger = document.getElementById("dateTrigger");
const dateDisplayText = document.getElementById("dateDisplayText");
const datePopover = document.getElementById("datePopover");
const calMonthLabel = document.getElementById("calMonthLabel");
const calDaysGrid = document.getElementById("calDaysGrid");
const calPrevMonth = document.getElementById("calPrevMonth");
const calNextMonth = document.getElementById("calNextMonth");
const calTodayBtn = document.getElementById("calTodayBtn");
const calClearBtn = document.getElementById("calClearBtn");

let calViewDate = new Date();

function toIsoDate(date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0")
  ].join("-");
}

function setDueDate(isoStr) {
  selectedDueDate = isoStr;
  if (dateDisplayText) {
    dateDisplayText.textContent = isoStr || "Pick date";
  }
  renderCalendar();
}

function renderCalendar() {
  if (!calMonthLabel || !calDaysGrid) return;

  const year = calViewDate.getFullYear();
  const month = calViewDate.getMonth();
  const todayIso = toIsoDate(new Date());

  calMonthLabel.textContent = calViewDate.toLocaleDateString(undefined, {
    month: "long",
    year: "numeric"
  });

  calDaysGrid.replaceChildren();

  const firstDayOfWeek = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  for (let i = 0; i < firstDayOfWeek; i++) {
    calDaysGrid.appendChild(document.createElement("span"));
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const iso = toIsoDate(new Date(year, month, day));
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "cal-day-btn";
    btn.textContent = String(day);

    if (iso === todayIso) btn.classList.add("is-today");
    if (iso === selectedDueDate) btn.classList.add("is-selected");

    btn.addEventListener("click", (event) => {
      event.stopPropagation();
      setDueDate(iso);
      closeAllMenus();
    });

    calDaysGrid.appendChild(btn);
  }
}

if (dateTrigger && datePopover) {
  dateTrigger.addEventListener("click", (event) => {
    event.stopPropagation();
    const isOpening = datePopover.hidden;
    closeAllMenus(isOpening ? datePicker : null);
    datePicker.classList.toggle("open", isOpening);
    datePopover.hidden = !isOpening;
    dateTrigger.setAttribute("aria-expanded", String(isOpening));
    if (isOpening) renderCalendar();
  });

  datePopover.addEventListener("click", (event) => event.stopPropagation());

  calPrevMonth?.addEventListener("click", () => {
    calViewDate = new Date(calViewDate.getFullYear(), calViewDate.getMonth() - 1, 1);
    renderCalendar();
  });

  calNextMonth?.addEventListener("click", () => {
    calViewDate = new Date(calViewDate.getFullYear(), calViewDate.getMonth() + 1, 1);
    renderCalendar();
  });

  calTodayBtn?.addEventListener("click", () => {
    const now = new Date();
    calViewDate = new Date(now.getFullYear(), now.getMonth(), 1);
    setDueDate(toIsoDate(now));
    closeAllMenus();
  });

  calClearBtn?.addEventListener("click", () => {
    setDueDate("");
    closeAllMenus();
  });
}

/* =========================================================
   4. DATE & TIMESTAMP HELPERS
   ========================================================= */

function formatTimestamp(ms) {
  return new Date(ms).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });
}

function getDueBadgeInfo(dueDateStr, isCompleted) {
  if (!dueDateStr) return null;
  const todayStr = toIsoDate(new Date());

  if (!isCompleted && dueDateStr < todayStr) {
    return { text: `Overdue (${dueDateStr})`, overdue: true };
  }
  if (dueDateStr === todayStr) {
    return { text: "Due Today", overdue: false };
  }
  return { text: `Due ${dueDateStr}`, overdue: false };
}

/* =========================================================
   5. TASK OPERATIONS (ADD, COMPLETE, INLINE EDIT, DELETE)
   ========================================================= */

function syncAddButtonState() {
  if (!addTaskBtn || !taskInput) return;
  addTaskBtn.disabled = taskInput.value.trim().length === 0;
}

function createTask(text, priority, dueDate, category) {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    text,
    completed: false,
    priority: priority || "medium",
    dueDate: dueDate || "",
    category: category || "Work",
    createdAt: Date.now(),
    completedAt: null
  };
}

let priorityCtrl = null;
let categoryCtrl = null;

function addTask(event) {
  event.preventDefault();
  const text = taskInput.value.trim();
  if (!text) return;

  const newTask = createTask(text, selectedPriority, selectedDueDate, selectedCategory);
  tasks.unshift(newTask);
  saveTasks();
  logHistory("added", text);

  taskForm.reset();
  syncAddButtonState();
  selectedPriority = "medium";
  priorityCtrl?.setValue("medium", false);
  setDueDate("");
  taskInput.focus();
  renderAll();
}

function toggleComplete(taskId) {
  const task = tasks.find((item) => item.id === taskId);
  if (!task) return;

  task.completed = !task.completed;
  task.completedAt = task.completed ? Date.now() : null;
  if (editingTaskId === taskId) editingTaskId = null;

  saveTasks();
  logHistory(task.completed ? "completed" : "reopened", task.text);
  renderAll();
}

function startInlineEdit(taskId) {
  editingTaskId = taskId;
  renderAll();

  const editInput = document.querySelector(`.inline-edit-input[data-id="${taskId}"]`);
  if (editInput) {
    editInput.focus();
    editInput.select();
  }
}

function saveInlineEdit(taskId, newText) {
  const trimmed = newText.trim();
  if (!trimmed) {
    document.querySelector(`.inline-edit-input[data-id="${taskId}"]`)?.focus();
    return;
  }

  const task = tasks.find((item) => item.id === taskId);
  if (task && task.text !== trimmed) {
    const oldText = task.text;
    task.text = trimmed;
    saveTasks();
    logHistory("edited", `${oldText} → ${trimmed}`);
  }

  editingTaskId = null;
  renderAll();
}

function cancelInlineEdit() {
  editingTaskId = null;
  renderAll();
}

function deleteTask(taskId, element) {
  if (editingTaskId === taskId) editingTaskId = null;

  const targetTask = tasks.find((item) => item.id === taskId);

  const removeFromState = () => {
    tasks = tasks.filter((item) => item.id !== taskId);
    saveTasks();
    if (targetTask) logHistory("deleted", targetTask.text, { ...targetTask });
    renderAll();
  };

  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (element && !prefersReduced) {
    element.classList.add("is-removing");
    setTimeout(removeFromState, 240);
  } else {
    removeFromState();
  }
}

function clearCompletedTasks() {
  const clearedItems = tasks.filter((item) => item.completed).map((item) => ({ ...item }));
  tasks = tasks.filter((item) => !item.completed);
  saveTasks();
  if (clearedItems.length > 0) {
    logHistory(
      "cleared",
      `Cleared ${clearedItems.length} completed task${clearedItems.length > 1 ? "s" : ""}`,
      clearedItems
    );
  }
  renderAll();
}

/* =========================================================
   5B. ACTIVITY HISTORY MODAL (WITH RESTORE & DELETE)
   ========================================================= */

function restoreFromHistory(entryId) {
  const entry = taskHistory.find((item) => item.id === entryId);
  if (!entry || !entry.snapshot || entry.restored) return;

  const itemsToRestore = Array.isArray(entry.snapshot) ? entry.snapshot : [entry.snapshot];
  const existingIds = new Set(tasks.map((t) => t.id));

  itemsToRestore.forEach((snap) => {
    const safeId = existingIds.has(snap.id)
      ? `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
      : snap.id;
    tasks.unshift({ ...snap, id: safeId });
    existingIds.add(safeId);
  });

  entry.restored = true;
  saveTasks();
  logHistory(
    "restored",
    itemsToRestore.length > 1
      ? `Restored ${itemsToRestore.length} tasks`
      : itemsToRestore[0].text
  );
  saveHistory();
  renderAll();
  renderHistoryModal();
}

function renderHistoryModal() {
  if (!historyList || !historyEmpty || !clearHistoryBtn) return;

  const visibleEntries = historyTabFilter === "deleted"
    ? taskHistory.filter((item) => item.type === "deleted" || item.type === "cleared")
    : taskHistory;

  historyList.replaceChildren();
  clearHistoryBtn.hidden = taskHistory.length === 0;

  if (visibleEntries.length === 0) {
    historyEmpty.hidden = false;
    return;
  }

  historyEmpty.hidden = true;
  const fragment = document.createDocumentFragment();

  visibleEntries.forEach((entry) => {
    const li = document.createElement("li");
    li.className = "history-item";

    const typeSpan = document.createElement("span");
    typeSpan.className = `history-type type-${entry.type}`;
    typeSpan.textContent = entry.type;

    const info = document.createElement("div");
    info.className = "history-info";

    const textP = document.createElement("p");
    textP.className = "history-text";
    textP.textContent = entry.text;

    const timeP = document.createElement("p");
    timeP.className = "history-time";
    timeP.textContent = formatTimestamp(entry.time);

    info.append(textP, timeP);

    const actionsDiv = document.createElement("div");
    actionsDiv.className = "history-item-actions";

    if (entry.snapshot) {
      if (entry.restored) {
        const restoredBadge = document.createElement("span");
        restoredBadge.className = "history-restored-tag";
        restoredBadge.textContent = "Restored ✓";
        actionsDiv.appendChild(restoredBadge);
      } else {
        const restoreBtn = document.createElement("button");
        restoreBtn.type = "button";
        restoreBtn.className = "history-restore-btn";
        restoreBtn.textContent = "Restore";
        restoreBtn.addEventListener("click", () => restoreFromHistory(entry.id));
        actionsDiv.appendChild(restoreBtn);
      }
    }

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "history-item-del";
    delBtn.setAttribute("aria-label", "Remove history entry");
    delBtn.title = "Delete from history";
    delBtn.textContent = "✕";
    delBtn.addEventListener("click", () => {
      taskHistory = taskHistory.filter((item) => item.id !== entry.id);
      saveHistory();
      renderHistoryModal();
    });

    actionsDiv.appendChild(delBtn);
    li.append(typeSpan, info, actionsDiv);
    fragment.appendChild(li);
  });

  historyList.appendChild(fragment);
}

function openHistoryModal() {
  if (!historyModal) return;
  renderHistoryModal();
  historyModal.hidden = false;
}

function closeHistoryModal() {
  if (!historyModal || historyModal.hidden) return;
  historyModal.hidden = true;
}

/* =========================================================
   6. FILTERING, SORTING & RENDERING
   ========================================================= */

const PRIORITY_RANK = { high: 3, medium: 2, low: 1 };

function getFilteredAndSorted(list) {
  const query = searchQuery.toLowerCase();

  const filtered = list.filter((task) => {
    const matchesQuery =
      !query ||
      task.text.toLowerCase().includes(query) ||
      task.category.toLowerCase().includes(query);

    const matchesPriority =
      priorityFilter === "all" || task.priority === priorityFilter;

    return matchesQuery && matchesPriority;
  });

  return filtered.sort((a, b) => {
    if (sortOrder === "priority") {
      return (PRIORITY_RANK[b.priority] || 0) - (PRIORITY_RANK[a.priority] || 0);
    }
    if (sortOrder === "dueDate") {
      if (!a.dueDate && !b.dueDate) return b.createdAt - a.createdAt;
      if (!a.dueDate) return 1;
      if (!b.dueDate) return -1;
      return a.dueDate.localeCompare(b.dueDate);
    }
    return b.createdAt - a.createdAt;
  });
}

function buildTaskElement(task) {
  const li = document.createElement("li");
  li.className = `task-item${task.completed ? " completed" : ""}`;
  li.dataset.id = task.id;

  const toggleBtn = document.createElement("button");
  toggleBtn.type = "button";
  toggleBtn.className = "complete-toggle";
  toggleBtn.setAttribute("aria-pressed", String(task.completed));
  toggleBtn.setAttribute(
    "aria-label",
    task.completed ? `Mark "${task.text}" as pending` : `Mark "${task.text}" as complete`
  );
  toggleBtn.textContent = task.completed ? "✓" : "";
  toggleBtn.addEventListener("click", () => toggleComplete(task.id));

  const body = document.createElement("div");
  body.className = "task-body";

  const isEditing = editingTaskId === task.id;

  if (isEditing) {
    const editWrap = document.createElement("div");
    editWrap.className = "inline-edit-wrap";

    const editInput = document.createElement("input");
    editInput.type = "text";
    editInput.className = "inline-edit-input";
    editInput.value = task.text;
    editInput.maxLength = 160;
    editInput.dataset.id = task.id;
    editInput.setAttribute("aria-label", "Edit task text");

    editInput.addEventListener("keydown", (event) => {
      if (event.key === "Enter") {
        event.preventDefault();
        saveInlineEdit(task.id, editInput.value);
      } else if (event.key === "Escape") {
        cancelInlineEdit();
      }
    });

    editWrap.appendChild(editInput);
    body.appendChild(editWrap);
  } else {
    const title = document.createElement("p");
    title.className = "task-title";
    title.textContent = task.text;
    body.appendChild(title);
  }

  const meta = document.createElement("div");
  meta.className = "task-meta";

  const priorityTag = document.createElement("span");
  priorityTag.className = `tag-pill priority-${task.priority}`;
  priorityTag.textContent = task.priority;
  meta.appendChild(priorityTag);

  const categoryTag = document.createElement("span");
  categoryTag.className = "tag-pill category-tag";
  categoryTag.textContent = task.category;
  meta.appendChild(categoryTag);

  const dueInfo = getDueBadgeInfo(task.dueDate, task.completed);
  if (dueInfo) {
    const dueSpan = document.createElement("span");
    dueSpan.className = `due-tag${dueInfo.overdue ? " overdue" : ""}`;
    dueSpan.textContent = dueInfo.text;
    meta.appendChild(dueSpan);
  }

  const timeSpan = document.createElement("span");
  timeSpan.className = "timestamp-text";
  timeSpan.textContent = task.completed && task.completedAt
    ? `Added ${formatTimestamp(task.createdAt)} • Completed ${formatTimestamp(task.completedAt)}`
    : `Added ${formatTimestamp(task.createdAt)}`;
  meta.appendChild(timeSpan);

  body.appendChild(meta);

  const actions = document.createElement("div");
  actions.className = "task-actions";

  if (isEditing) {
    const saveBtn = document.createElement("button");
    saveBtn.type = "button";
    saveBtn.className = "task-action-btn btn-save";
    saveBtn.textContent = "Save";
    saveBtn.addEventListener("click", () => {
      const input = li.querySelector(".inline-edit-input");
      saveInlineEdit(task.id, input ? input.value : task.text);
    });

    const cancelBtn = document.createElement("button");
    cancelBtn.type = "button";
    cancelBtn.className = "task-action-btn";
    cancelBtn.textContent = "Cancel";
    cancelBtn.addEventListener("click", cancelInlineEdit);

    actions.append(saveBtn, cancelBtn);
  } else {
    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.className = "task-action-btn";
    editBtn.textContent = "Edit";
    editBtn.addEventListener("click", () => startInlineEdit(task.id));

    const deleteBtn = document.createElement("button");
    deleteBtn.type = "button";
    deleteBtn.className = "task-action-btn btn-delete";
    deleteBtn.textContent = "Delete";
    deleteBtn.addEventListener("click", () => deleteTask(task.id, li));

    actions.append(editBtn, deleteBtn);
  }

  li.append(toggleBtn, body, actions);
  return li;
}

function renderList(listEl, emptyEl, items) {
  listEl.replaceChildren();

  if (items.length === 0) {
    emptyEl.hidden = false;
    return;
  }

  emptyEl.hidden = true;
  const fragment = document.createDocumentFragment();
  items.forEach((task) => fragment.appendChild(buildTaskElement(task)));
  listEl.appendChild(fragment);
}

function updateStats(allPending, allCompleted) {
  const total = tasks.length;
  const pendingCount = allPending.length;
  const completedCount = allCompleted.length;
  const highCount = allPending.filter((item) => item.priority === "high").length;
  const pct = total > 0 ? Math.round((completedCount / total) * 100) : 0;

  statTotal.textContent = String(total);
  statPending.textContent = String(pendingCount);
  statCompleted.textContent = String(completedCount);
  statHigh.textContent = String(highCount);

  completionPercent.textContent = `${pct}%`;
  progressFill.style.width = `${pct}%`;

  pendingCountLabel.textContent = `${pendingCount} pending`;
  completedCountLabel.textContent = `${completedCount} completed`;
  clearCompletedBtn.hidden = completedCount === 0;
}

function renderAll() {
  const allPending = tasks.filter((item) => !item.completed);
  const allCompleted = tasks.filter((item) => item.completed);

  updateStats(allPending, allCompleted);

  const visiblePending = getFilteredAndSorted(allPending);
  const visibleCompleted = getFilteredAndSorted(allCompleted);

  pendingPanel.hidden = statusFilter === "completed";
  completedPanel.hidden = statusFilter === "pending";

  renderList(pendingList, pendingEmpty, visiblePending);
  renderList(completedList, completedEmpty, visibleCompleted);
}

/* =========================================================
   7. EVENT LISTENERS & INITIALIZATION
   ========================================================= */

taskForm.addEventListener("submit", addTask);
taskInput.addEventListener("input", syncAddButtonState);

searchInput.addEventListener("input", (event) => {
  searchQuery = event.target.value.trim();
  renderAll();
});

filterPills.forEach((pill) => {
  pill.addEventListener("click", () => {
    priorityFilter = pill.dataset.priority || "all";
    filterPills.forEach((btn) => btn.classList.remove("active"));
    pill.classList.add("active");
    renderAll();
  });
});

clearCompletedBtn.addEventListener("click", clearCompletedTasks);

themeToggle.addEventListener("click", () => {
  const current = htmlRoot.getAttribute("data-theme") === "light" ? "light" : "dark";
  applyTheme(current === "light" ? "dark" : "light");
});

document.addEventListener("click", () => closeAllMenus());
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    closeAllMenus();
    closeHistoryModal();
  }
});

historyToggle?.addEventListener("click", openHistoryModal);
closeHistoryBtn?.addEventListener("click", closeHistoryModal);
historyTabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    historyTabFilter = tab.dataset.historyTab || "all";
    historyTabs.forEach((btn) => {
      const active = btn === tab;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-selected", String(active));
    });
    renderHistoryModal();
  });
});
clearHistoryBtn?.addEventListener("click", () => {
  taskHistory = [];
  saveHistory();
  renderHistoryModal();
});
historyModal?.addEventListener("click", (event) => {
  if (event.target === historyModal) closeHistoryModal();
});

// Initialize custom dropdowns
priorityCtrl = initCustomDropdown("priorityDropdown", (val) => { selectedPriority = val; });
categoryCtrl = initCustomDropdown("categoryDropdown", (val) => { selectedCategory = val; });
initCustomDropdown("statusDropdown", (val) => { statusFilter = val; renderAll(); });
initCustomDropdown("sortDropdown", (val) => { sortOrder = val; renderAll(); });

// Subtle 3D tilt on stat cards
const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
if (!prefersReducedMotion.matches) {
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

applyTheme(loadTheme());
tasks = loadTasks();
taskHistory = loadHistory();
syncAddButtonState();
renderAll();
