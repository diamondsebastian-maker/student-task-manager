/**
 * script.js — Student Task Manager
 * ----------------------------------
 * All logic is contained here: task CRUD, LocalStorage,
 * filtering, dashboard counters, dark mode, and toast alerts.
 *
 * Written in plain JavaScript (no libraries needed).
 */

/* ================================================================
   1.  CONSTANTS & STATE
   ================================================================ */

/** LocalStorage key where all tasks are saved. */
const STORAGE_KEY = 'studentTasks';

/** Holds all task objects currently in memory. */
let tasks = [];

/** Which filter is currently active: 'all' | 'pending' | 'completed' */
let currentFilter = 'all';

/** Which priority button is selected in the form. */
let selectedPriority = 'High';

/* ================================================================
   2.  DOM REFERENCES
   ================================================================ */
const taskForm       = document.getElementById('taskForm');
const taskTitleInput = document.getElementById('taskTitle');
const taskDateInput  = document.getElementById('taskDate');
const taskList       = document.getElementById('taskList');
const emptyState     = document.getElementById('emptyState');
const totalCount     = document.getElementById('totalCount');
const completedCount = document.getElementById('completedCount');
const pendingCount   = document.getElementById('pendingCount');
const themeToggle    = document.getElementById('themeToggle');
const themeIcon      = document.getElementById('themeIcon');
const themeLabel     = document.getElementById('themeLabel');
const toast          = document.getElementById('toast');
const filterTabs     = document.querySelectorAll('.filter-tab');
const priorityBtns   = document.querySelectorAll('.priority-btn');
const titleError     = document.getElementById('titleError');
const dateError      = document.getElementById('dateError');

/* ================================================================
   3.  LOCAL STORAGE HELPERS
   ================================================================ */

/**
 * Load tasks array from LocalStorage.
 * Returns an empty array if nothing is saved yet.
 */
function loadTasks() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch {
    return [];
  }
}

/**
 * Save the current tasks array to LocalStorage.
 */
function saveTasks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

/* ================================================================
   4.  TASK CRUD OPERATIONS
   ================================================================ */

/**
 * Create a new task object.
 * @param {string} title - Task title text.
 * @param {string} date  - Due date string (YYYY-MM-DD).
 * @param {string} priority - 'High' | 'Medium' | 'Low'
 * @returns {object} Task object.
 */
function createTask(title, date, priority) {
  return {
    id:        Date.now(),          // Unique numeric ID using timestamp
    title:     title.trim(),
    date:      date,
    priority:  priority,
    completed: false,
    createdAt: new Date().toISOString()
  };
}

/**
 * Add a new task, save it, and re-render.
 */
function addTask(title, date, priority) {
  const newTask = createTask(title, date, priority);
  tasks.unshift(newTask);           // Add to beginning so newest appears first
  saveTasks();
  renderAll();
  showToast('✅ Task added successfully!');
}

/**
 * Toggle the completed state of a task by its ID.
 * @param {number} id - Task ID.
 */
function toggleTask(id) {
  const task = tasks.find(t => t.id === id);
  if (!task) return;
  task.completed = !task.completed;
  saveTasks();
  renderAll();
  const msg = task.completed ? '🎉 Task marked as completed!' : '🔄 Task marked as pending.';
  showToast(msg);
}

/**
 * Delete a task by its ID.
 * @param {number} id - Task ID.
 */
function deleteTask(id) {
  tasks = tasks.filter(t => t.id !== id);
  saveTasks();
  renderAll();
  showToast('🗑️ Task deleted.');
}

/* ================================================================
   5.  RENDERING
   ================================================================ */

/**
 * Returns the tasks to show based on the current filter.
 * @returns {Array} Filtered task list.
 */
function getFilteredTasks() {
  if (currentFilter === 'pending')   return tasks.filter(t => !t.completed);
  if (currentFilter === 'completed') return tasks.filter(t => t.completed);
  return tasks;
}

/**
 * Format a YYYY-MM-DD date string into a human-readable format.
 * e.g. "2025-06-15" → "15 Jun 2025"
 * @param {string} dateStr
 * @returns {string}
 */
function formatDate(dateStr) {
  if (!dateStr) return '';
  const [year, month, day] = dateStr.split('-').map(Number);
  // Using UTC to avoid timezone shifts
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.toLocaleDateString('en-GB', {
    day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC'
  });
}

/**
 * Check if a date string represents a past date (overdue).
 * @param {string} dateStr - YYYY-MM-DD
 * @returns {boolean}
 */
function isOverdue(dateStr) {
  if (!dateStr) return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const [year, month, day] = dateStr.split('-').map(Number);
  const due = new Date(Date.UTC(year, month - 1, day));
  return due < today;
}

/**
 * Build and return an HTML element for a single task.
 * @param {object} task
 * @returns {HTMLElement}
 */
function createTaskElement(task) {
  const item = document.createElement('div');
  item.className = 'task-item' + (task.completed ? ' completed' : '');
  item.setAttribute('role', 'listitem');
  item.setAttribute('data-id', task.id);
  item.setAttribute('data-priority', task.priority);

  const overdue = !task.completed && isOverdue(task.date);
  const dateClass = overdue ? 'task-date overdue' : 'task-date';
  const dateDisplay = formatDate(task.date) + (overdue ? ' ⚠️ Overdue' : '');

  item.innerHTML = `
    <button
      class="task-check"
      aria-label="${task.completed ? 'Mark as pending' : 'Mark as completed'}"
      title="${task.completed ? 'Undo completion' : 'Complete task'}"
    >${task.completed ? '✓' : ''}</button>

    <div class="task-body">
      <span class="task-title" title="${escapeHtml(task.title)}">${escapeHtml(task.title)}</span>
      <div class="task-meta">
        <span class="${dateClass}">📅 ${dateDisplay}</span>
        <span class="priority-badge priority-badge--${task.priority}">${task.priority}</span>
      </div>
    </div>

    <button class="btn-delete" aria-label="Delete task: ${escapeHtml(task.title)}" title="Delete task">🗑️</button>
  `;

  // Attach events
  item.querySelector('.task-check').addEventListener('click', () => toggleTask(task.id));
  item.querySelector('.btn-delete').addEventListener('click', () => deleteTask(task.id));

  return item;
}

/**
 * Escape HTML special characters to prevent XSS.
 * @param {string} str
 * @returns {string}
 */
function escapeHtml(str) {
  const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  return String(str).replace(/[&<>"']/g, m => map[m]);
}

/**
 * Render the task list into the DOM based on current filter.
 */
function renderTaskList() {
  const filtered = getFilteredTasks();

  taskList.innerHTML = '';

  if (filtered.length === 0) {
    emptyState.classList.add('show');
    emptyState.setAttribute('aria-hidden', 'false');
  } else {
    emptyState.classList.remove('show');
    emptyState.setAttribute('aria-hidden', 'true');
    filtered.forEach(task => taskList.appendChild(createTaskElement(task)));
  }
}

/**
 * Update the three dashboard stat cards.
 */
function updateDashboard() {
  const total     = tasks.length;
  const completed = tasks.filter(t => t.completed).length;
  const pending   = total - completed;

  totalCount.textContent     = total;
  completedCount.textContent = completed;
  pendingCount.textContent   = pending;
}

/**
 * Run both render functions together — called whenever state changes.
 */
function renderAll() {
  renderTaskList();
  updateDashboard();
}

/* ================================================================
   6.  FORM HANDLING & VALIDATION
   ================================================================ */

/**
 * Validate form inputs. Shows error messages as needed.
 * @returns {boolean} True if the form is valid.
 */
function validateForm() {
  let valid = true;

  const titleVal = taskTitleInput.value.trim();
  if (!titleVal) {
    titleError.classList.add('show');
    taskTitleInput.classList.add('input-error');
    valid = false;
  } else {
    titleError.classList.remove('show');
    taskTitleInput.classList.remove('input-error');
  }

  const dateVal = taskDateInput.value;
  if (!dateVal) {
    dateError.classList.add('show');
    taskDateInput.classList.add('input-error');
    valid = false;
  } else {
    dateError.classList.remove('show');
    taskDateInput.classList.remove('input-error');
  }

  return valid;
}

/**
 * Reset the form to its default state after submission.
 */
function resetForm() {
  taskTitleInput.value = '';
  taskDateInput.value  = '';
  titleError.classList.remove('show');
  dateError.classList.remove('show');
  taskTitleInput.classList.remove('input-error');
  taskDateInput.classList.remove('input-error');
  // Keep selected priority as-is for convenience
}

// Listen for form submission
taskForm.addEventListener('submit', function (event) {
  event.preventDefault();             // Stop browser from refreshing the page
  if (!validateForm()) return;        // Abort if validation fails

  addTask(taskTitleInput.value, taskDateInput.value, selectedPriority);
  resetForm();
  taskTitleInput.focus();             // Return focus to title field for quick re-entry
});

// Clear error styling when user starts typing again
taskTitleInput.addEventListener('input', () => {
  titleError.classList.remove('show');
  taskTitleInput.classList.remove('input-error');
});

taskDateInput.addEventListener('change', () => {
  dateError.classList.remove('show');
  taskDateInput.classList.remove('input-error');
});

/* ================================================================
   7.  PRIORITY SELECTOR
   ================================================================ */
priorityBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    // Remove 'active' from all buttons
    priorityBtns.forEach(b => b.classList.remove('active'));
    // Set the clicked one as active
    btn.classList.add('active');
    selectedPriority = btn.getAttribute('data-priority');
  });
});

/* ================================================================
   8.  FILTER TABS
   ================================================================ */
filterTabs.forEach(tab => {
  tab.addEventListener('click', () => {
    // Update active tab
    filterTabs.forEach(t => {
      t.classList.remove('active');
      t.setAttribute('aria-selected', 'false');
    });
    tab.classList.add('active');
    tab.setAttribute('aria-selected', 'true');

    currentFilter = tab.getAttribute('data-filter');
    renderTaskList();
  });
});

/* ================================================================
   9.  DARK MODE
   ================================================================ */

/** Apply theme to <html> and update button text/icon. */
function applyTheme(dark) {
  document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
  themeIcon.textContent  = dark ? '☀️' : '🌙';
  themeLabel.textContent = dark ? 'Light Mode' : 'Dark Mode';
}

/** Load saved theme preference from LocalStorage. */
function loadTheme() {
  const saved = localStorage.getItem('theme');
  // If user has previously saved a preference use it; otherwise respect OS setting
  if (saved) {
    applyTheme(saved === 'dark');
  } else {
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    applyTheme(prefersDark);
  }
}

themeToggle.addEventListener('click', () => {
  const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
  applyTheme(!isDark);
  localStorage.setItem('theme', isDark ? 'light' : 'dark');
});

/* ================================================================
   10.  TOAST NOTIFICATION
   ================================================================ */

let toastTimer = null;

/**
 * Show a brief toast notification message.
 * @param {string} message - Text to display.
 * @param {number} duration - How long to show it (ms). Default 2800ms.
 */
function showToast(message, duration = 2800) {
  toast.textContent = message;
  toast.classList.add('show');

  // Clear any existing timer so toasts don't overlap
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), duration);
}

/* ================================================================
   11.  INITIALISATION
   ================================================================ */

/**
 * Run once when the page loads.
 */
function init() {
  loadTheme();          // Apply saved dark/light preference
  tasks = loadTasks();  // Pull tasks from LocalStorage
  renderAll();          // Draw the UI
}

// Kick everything off!
init();
