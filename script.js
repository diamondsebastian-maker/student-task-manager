/**
 * script.js — StudyFlow
 * ─────────────────────
 * Premium student task manager rewrite.
 * Features: multi-view navigation, task CRUD, categories,
 * upcoming deadlines, weekly progress, activity log,
 * search/filter/sort, settings, modal, toast, XSS-safe rendering.
 */

'use strict';

/* ================================================================
   1.  CONSTANTS & STATE
   ================================================================ */
const STORAGE_KEY       = 'studyflow_tasks';
const SETTINGS_KEY      = 'studyflow_settings';
const ACTIVITY_KEY      = 'studyflow_activity';

const PRIORITY_ORDER    = { High: 0, Medium: 1, Low: 2 };

const CATEGORY_COLORS = {
  'Math':             '#818CF8',
  'Science':          '#34D399',
  'English':          '#60A5FA',
  'History':          '#F472B6',
  'Computer Science': '#8B7CFF',
  'Art':              '#FB923C',
  'General':          '#9298A5',
  'Other':            '#9298A5',
};

let tasks            = [];
let activity         = [];
let settings         = { displayName: '', lastExport: null };
let currentView      = 'overview';
let currentFilter    = 'all';
let selectedPriority = 'Medium';
let editingTaskId    = null;
let searchQuery      = '';
let sortOrder        = 'newest';
let toastTimer       = null;
let sidebarCollapsed = false;

/* ================================================================
   2.  DOM REFS
   ================================================================ */
const appShell          = document.getElementById('appShell');
const sidebar           = document.getElementById('sidebar');
const sidebarCollapseBtn= document.getElementById('sidebarCollapseBtn');
const mobileMenuBtn     = document.getElementById('mobileMenuBtn');
const globalSearch      = document.getElementById('globalSearch');
const notifDot          = document.getElementById('notifDot');

// Overview
const greetingTitle     = document.getElementById('greetingTitle');
const greetingDate      = document.getElementById('greetingDate');
const statTotal         = document.getElementById('statTotal');
const statCompleted     = document.getElementById('statCompleted');
const statPending       = document.getElementById('statPending');
const statOverdue       = document.getElementById('statOverdue');
const statTotalSub      = document.getElementById('statTotalSub');
const statCompletedSub  = document.getElementById('statCompletedSub');
const statPendingSub    = document.getElementById('statPendingSub');
const statOverdueSub    = document.getElementById('statOverdueSub');
const progressBar       = document.getElementById('progressBar');
const progressPct       = document.getElementById('progressPct');
const progressTrack     = document.getElementById('progressTrack');
const recentTasksList   = document.getElementById('recentTasksList');
const recentEmpty       = document.getElementById('recentEmpty');
const upcomingList      = document.getElementById('upcomingList');
const upcomingEmpty     = document.getElementById('upcomingEmpty');
const weeklyBars        = document.getElementById('weeklyBars');
const activityList      = document.getElementById('activityList');
const activityEmpty     = document.getElementById('activityEmpty');
const weeklyBadge       = document.getElementById('weeklyBadge');

// Nav badges
const navTasksBadge     = document.getElementById('navTasksBadge');

// Tasks view
const mainTaskList      = document.getElementById('mainTaskList');
const mainEmpty         = document.getElementById('mainEmpty');
const mainEmptyTitle    = document.getElementById('mainEmptyTitle');
const mainEmptySub      = document.getElementById('mainEmptySub');
const tasksViewSub      = document.getElementById('tasksViewSub');
const taskSearch        = document.getElementById('taskSearch');
const sortSelect        = document.getElementById('sortSelect');
const filterTabs        = document.querySelectorAll('.filter-tab');

// Upcoming view
const upcomingFullList  = document.getElementById('upcomingFullList');
const upcomingFullEmpty = document.getElementById('upcomingFullEmpty');

// Completed view
const completedFullList = document.getElementById('completedFullList');
const completedFullEmpty= document.getElementById('completedFullEmpty');
const completedViewSub  = document.getElementById('completedViewSub');

// Categories
const categoriesGrid    = document.getElementById('categoriesGrid');

// Settings
const displayNameInput  = document.getElementById('displayNameInput');
const clearAllBtn       = document.getElementById('clearAllBtn');
const exportBtn         = document.getElementById('exportBtn');

// Modal
const modalOverlay      = document.getElementById('modalOverlay');
const taskForm          = document.getElementById('taskForm');
const editTaskId        = document.getElementById('editTaskId');
const taskTitle         = document.getElementById('taskTitle');
const taskDesc          = document.getElementById('taskDesc');
const taskDate          = document.getElementById('taskDate');
const taskCategory      = document.getElementById('taskCategory');
const priorityBtns      = document.querySelectorAll('.priority-btn');
const modalTitle        = document.getElementById('modalTitle');
const modalClose        = document.getElementById('modalClose');
const modalCancelBtn    = document.getElementById('modalCancelBtn');
const modalSubmitBtn    = document.getElementById('modalSubmitBtn');
const titleError        = document.getElementById('titleError');
const dateError         = document.getElementById('dateError');

// Add task buttons
const addTaskBtnMain    = document.getElementById('addTaskBtnMain');
const addTaskBtnTasks   = document.getElementById('addTaskBtnTasks');

// Toast
const toast             = document.getElementById('toast');

// View panel links
document.querySelectorAll('.panel-link[data-view]').forEach(link => {
  link.addEventListener('click', e => { e.preventDefault(); switchView(link.dataset.view); });
});

/* ================================================================
   3.  STORAGE HELPERS
   ================================================================ */
function loadAll() {
  try {
    tasks    = JSON.parse(localStorage.getItem(STORAGE_KEY))    || [];
    activity = JSON.parse(localStorage.getItem(ACTIVITY_KEY))   || [];
    settings = JSON.parse(localStorage.getItem(SETTINGS_KEY))   || { displayName: '', lastExport: null };
  } catch {
    tasks = []; activity = []; settings = { displayName: '', lastExport: null };
  }
}

function saveTasks()    { localStorage.setItem(STORAGE_KEY,    JSON.stringify(tasks)); }
function saveActivity() { localStorage.setItem(ACTIVITY_KEY,   JSON.stringify(activity)); }
function saveSettings() { localStorage.setItem(SETTINGS_KEY,   JSON.stringify(settings)); }

/* ================================================================
   4.  UTILITIES
   ================================================================ */
function escapeHtml(str) {
  const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  return String(str).replace(/[&<>"']/g, m => map[m]);
}

function formatDate(dateStr) {
  if (!dateStr) return '';
  const [year, month, day] = dateStr.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' });
}

function todayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}

function isOverdue(dateStr) {
  if (!dateStr) return false;
  return dateStr < todayStr();
}

function isDueSoon(dateStr) {
  if (!dateStr) return false;
  const today = new Date(); today.setHours(0,0,0,0);
  const [y,m,d] = dateStr.split('-').map(Number);
  const due = new Date(Date.UTC(y, m-1, d));
  const diff = (due - today) / 86400000;
  return diff >= 0 && diff <= 2;
}

function daysUntil(dateStr) {
  const today = new Date(); today.setHours(0,0,0,0);
  const [y,m,d] = dateStr.split('-').map(Number);
  const due = new Date(Date.UTC(y, m-1, d));
  return Math.ceil((due - today) / 86400000);
}

function daysUntilLabel(n) {
  if (n < 0)  return 'Overdue';
  if (n === 0) return 'Today';
  if (n === 1) return 'Tomorrow';
  return `${n}d left`;
}

function timeAgo(isoStr) {
  const diff = Date.now() - new Date(isoStr);
  const m = Math.floor(diff / 60000);
  if (m < 1)  return 'just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const days = Math.floor(h / 24);
  return `${days}d ago`;
}

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

function getDateLabel() {
  return new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
}

/* ================================================================
   5.  ACTIVITY LOG
   ================================================================ */
function logActivity(type, message) {
  activity.unshift({ type, message, time: new Date().toISOString() });
  if (activity.length > 50) activity = activity.slice(0, 50);
  saveActivity();
}

/* ================================================================
   6.  TASK CRUD
   ================================================================ */
function createTask(title, desc, date, priority, category) {
  return {
    id:        Date.now(),
    title:     title.trim(),
    desc:      (desc || '').trim(),
    date,
    priority,
    category:  category || 'General',
    completed: false,
    createdAt: new Date().toISOString(),
  };
}

function addTask(title, desc, date, priority, category) {
  const task = createTask(title, desc, date, priority, category);
  tasks.unshift(task);
  saveTasks();
  logActivity('add', `Added "${task.title}"`);
  renderAll();
  showToast('Task added', 'success');
  return task;
}

function updateTask(id, title, desc, date, priority, category) {
  const idx = tasks.findIndex(t => t.id === id);
  if (idx === -1) return;
  tasks[idx] = { ...tasks[idx], title: title.trim(), desc: (desc || '').trim(), date, priority, category };
  saveTasks();
  logActivity('edit', `Updated "${tasks[idx].title}"`);
  renderAll();
  showToast('Task updated', 'warning');
}

function toggleTask(id) {
  const task = tasks.find(t => t.id === id);
  if (!task) return;
  task.completed = !task.completed;
  saveTasks();
  logActivity(task.completed ? 'done' : 'undo', task.completed ? `Completed "${task.title}"` : `Reopened "${task.title}"`);
  renderAll();
  showToast(task.completed ? 'Task completed!' : 'Task reopened', task.completed ? 'success' : 'default');
}

function deleteTask(id) {
  const task = tasks.find(t => t.id === id);
  if (!task) return;
  tasks = tasks.filter(t => t.id !== id);
  saveTasks();
  logActivity('delete', `Deleted "${task.title}"`);
  renderAll();
  showToast('Task deleted', 'danger');
}

/* ================================================================
   7.  FILTERING & SORTING
   ================================================================ */
function getFilteredTasks(filter, query, sort) {
  let list = [...tasks];

  // Filter
  switch (filter) {
    case 'pending':   list = list.filter(t => !t.completed); break;
    case 'completed': list = list.filter(t => t.completed); break;
    case 'overdue':   list = list.filter(t => !t.completed && isOverdue(t.date)); break;
    case 'upcoming':  {
      const today = todayStr();
      const in7   = new Date(); in7.setDate(in7.getDate()+7);
      const in7Str = in7.toISOString().slice(0,10);
      list = list.filter(t => !t.completed && t.date >= today && t.date <= in7Str);
      break;
    }
  }

  // Search
  if (query) {
    const q = query.toLowerCase();
    list = list.filter(t =>
      t.title.toLowerCase().includes(q) ||
      (t.desc && t.desc.toLowerCase().includes(q)) ||
      (t.category && t.category.toLowerCase().includes(q))
    );
  }

  // Sort
  switch (sort) {
    case 'oldest':
      list.sort((a,b) => a.id - b.id); break;
    case 'dueDate':
      list.sort((a,b) => (a.date||'9999').localeCompare(b.date||'9999')); break;
    case 'priority':
      list.sort((a,b) => PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority]); break;
    default: /* newest */
      list.sort((a,b) => b.id - a.id); break;
  }

  return list;
}

/* ================================================================
   8.  RENDER TASK ITEM
   ================================================================ */
function buildTaskItem(task, fullCard = false) {
  const el = document.createElement('div');
  el.className = 'task-item' + (fullCard ? ' task-item--full' : '') + (task.completed ? ' completed' : '');
  el.setAttribute('role', 'listitem');
  el.setAttribute('data-id', task.id);
  el.setAttribute('data-priority', task.priority);

  const overdue  = !task.completed && isOverdue(task.date);
  const dueSoon  = !task.completed && !overdue && isDueSoon(task.date);
  const dateClass= overdue ? 'task-date-badge overdue' : (dueSoon ? 'task-date-badge due-soon' : 'task-date-badge');

  // Calendar icon SVG
  const calSvg = `<svg width="10" height="10" viewBox="0 0 10 10" fill="none"><rect x=".75" y="1.75" width="8.5" height="7.5" rx="1.3" stroke="currentColor" stroke-width="1.1"/><path d="M3 .75v2M7 .75v2M.75 4h8.5" stroke="currentColor" stroke-width="1.1" stroke-linecap="round"/></svg>`;
  const checkSvg = `<svg width="10" height="10" viewBox="0 0 10 10" fill="none"><path d="M2 5l2.5 2.5L8 2.5" stroke="white" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  const editSvg  = `<svg width="13" height="13" viewBox="0 0 13 13" fill="none"><path d="M9 2l2 2-6.5 6.5H2.5v-2L9 2z" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/></svg>`;
  const trashSvg = `<svg width="13" height="13" viewBox="0 0 13 13" fill="none"><path d="M2 3.5h9M5 3.5V2h3v1.5" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/><rect x="3" y="3.5" width="7" height="7.5" rx="1" stroke="currentColor" stroke-width="1.2"/></svg>`;

  const descHtml = task.desc
    ? `<div class="task-desc-text">${escapeHtml(task.desc)}</div>`
    : '';

  el.innerHTML = `
    <button class="task-check" aria-label="${task.completed ? 'Mark as pending' : 'Mark as complete'}">${task.completed ? checkSvg : ''}</button>
    <div class="task-body">
      <div class="task-title-text" title="${escapeHtml(task.title)}">${escapeHtml(task.title)}</div>
      ${descHtml}
      <div class="task-meta">
        <span class="${dateClass}">${calSvg} ${formatDate(task.date)}${overdue ? ' · Overdue' : ''}</span>
        <span class="priority-badge priority-badge--${escapeHtml(task.priority)}">${escapeHtml(task.priority)}</span>
        <span class="category-badge">${escapeHtml(task.category || 'General')}</span>
      </div>
    </div>
    <div class="task-actions">
      <button class="btn-icon-only btn-edit" aria-label="Edit task" title="Edit">${editSvg}</button>
      <button class="btn-icon-only btn-danger-icon btn-del" aria-label="Delete task" title="Delete">${trashSvg}</button>
    </div>
  `;

  el.querySelector('.task-check').addEventListener('click', () => toggleTask(task.id));
  el.querySelector('.btn-edit').addEventListener('click',  () => openEditModal(task.id));
  el.querySelector('.btn-del').addEventListener('click',   () => deleteTask(task.id));

  return el;
}

/* ================================================================
   9.  RENDER: DASHBOARD OVERVIEW
   ================================================================ */
function renderOverview() {
  // Greeting
  const name = settings.displayName ? `, ${settings.displayName}` : '';
  greetingTitle.textContent = `${getGreeting()}${name} 👋`;
  greetingDate.textContent  = getDateLabel();

  // Stats
  const total     = tasks.length;
  const completed = tasks.filter(t => t.completed).length;
  const pending   = tasks.filter(t => !t.completed).length;
  const overdue   = tasks.filter(t => !t.completed && isOverdue(t.date)).length;
  const pct       = total ? Math.round((completed / total) * 100) : 0;

  statTotal.textContent     = total;
  statCompleted.textContent = completed;
  statPending.textContent   = pending;
  statOverdue.textContent   = overdue;

  statTotalSub.textContent     = total === 0 ? 'No tasks yet'   : `${total} task${total === 1 ? '' : 's'} total`;
  statCompletedSub.textContent = `${pct}% completion rate`;
  statPendingSub.textContent   = pending === 0 ? 'All done!' : `${pending} in progress`;
  statOverdueSub.textContent   = overdue === 0 ? 'Nothing overdue' : `${overdue} need attention`;

  progressBar.style.width = `${pct}%`;
  progressPct.textContent = `${pct}%`;
  progressTrack.setAttribute('aria-valuenow', pct);

  // Notification dot
  if (overdue > 0) notifDot.classList.add('visible');
  else             notifDot.classList.remove('visible');

  // Nav badge (pending)
  navTasksBadge.textContent = pending;
  navTasksBadge.style.display = pending > 0 ? '' : 'none';

  // Recent tasks (up to 5)
  recentTasksList.innerHTML = '';
  const recent = [...tasks].sort((a,b) => b.id - a.id).slice(0, 5);
  if (recent.length === 0) {
    recentEmpty.style.display = '';
  } else {
    recentEmpty.style.display = 'none';
    recent.forEach(t => recentTasksList.appendChild(buildTaskItem(t)));
  }

  // Upcoming deadlines (next 7 days, up to 5)
  renderUpcomingPanel();

  // Weekly bars
  renderWeeklyBars();

  // Activity
  renderActivity();
}

/* ================================================================
   10.  RENDER: UPCOMING PANEL (right panel)
   ================================================================ */
function renderUpcomingPanel() {
  upcomingList.innerHTML = '';
  const today   = todayStr();
  const in7     = new Date(); in7.setDate(in7.getDate() + 7);
  const in7Str  = in7.toISOString().slice(0,10);

  const items = tasks
    .filter(t => !t.completed && t.date >= today && t.date <= in7Str)
    .sort((a,b) => a.date.localeCompare(b.date))
    .slice(0, 6);

  if (items.length === 0) {
    upcomingEmpty.style.display = '';
    return;
  }
  upcomingEmpty.style.display = 'none';

  items.forEach(task => {
    const n       = daysUntil(task.date);
    const label   = daysUntilLabel(n);
    const urgency = n <= 0 ? 'urgent' : (n <= 2 ? '' : 'safe');

    const div = document.createElement('div');
    div.className = 'upcoming-item';
    div.innerHTML = `
      <div class="upcoming-dot upcoming-dot--${escapeHtml(task.priority)}"></div>
      <div class="upcoming-info">
        <div class="upcoming-title">${escapeHtml(task.title)}</div>
        <div class="upcoming-date">${formatDate(task.date)}</div>
      </div>
      <span class="upcoming-days ${urgency}">${escapeHtml(label)}</span>
    `;
    upcomingList.appendChild(div);
  });
}

/* ================================================================
   11.  RENDER: WEEKLY BARS
   ================================================================ */
function renderWeeklyBars() {
  weeklyBars.innerHTML = '';
  const days   = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
  const today  = new Date(); today.setHours(0,0,0,0);
  const dow    = today.getDay(); // 0=Sun
  const offset = dow === 0 ? 6 : dow - 1; // Monday=0 offset

  for (let i = 0; i < 7; i++) {
    const d    = new Date(today);
    d.setDate(today.getDate() - offset + i);
    const dStr = d.toISOString().slice(0,10);
    const isToday = dStr === todayStr();

    // Count tasks due on this day that are completed
    const doneCount  = tasks.filter(t => t.completed && t.date === dStr).length;
    const totalCount = tasks.filter(t => t.date === dStr).length;
    const heightPct  = totalCount === 0 ? 8 : Math.max(12, Math.round((doneCount / totalCount) * 100));
    const isFuture   = dStr > todayStr();

    const col = document.createElement('div');
    col.className = 'weekly-day-col';
    col.innerHTML = `
      <div class="weekly-bar-track">
        <div class="weekly-bar-fill${isToday ? ' today' : ''}${isFuture ? ' empty' : ''}" style="height:${heightPct}%"></div>
      </div>
      <span class="weekly-day-label${isToday ? ' today' : ''}">${days[i]}</span>
    `;
    weeklyBars.appendChild(col);
  }

  weeklyBadge.textContent = 'This week';
}

/* ================================================================
   12.  RENDER: ACTIVITY FEED
   ================================================================ */
function renderActivity() {
  activityList.innerHTML = '';
  if (activity.length === 0) {
    activityEmpty.style.display = '';
    return;
  }
  activityEmpty.style.display = 'none';

  activity.slice(0, 8).forEach(a => {
    const li = document.createElement('li');
    li.className = 'activity-item';
    li.innerHTML = `
      <div class="activity-dot activity-dot--${escapeHtml(a.type)}"></div>
      <div>
        <div class="activity-text">${escapeHtml(a.message)}</div>
        <div class="activity-time">${timeAgo(a.time)}</div>
      </div>
    `;
    activityList.appendChild(li);
  });
}

/* ================================================================
   13.  RENDER: TASKS VIEW
   ================================================================ */
function renderTasksView() {
  const list = getFilteredTasks(currentFilter, searchQuery, sortOrder);

  mainTaskList.innerHTML = '';

  if (list.length === 0) {
    mainEmpty.style.display = '';
    if (searchQuery) {
      mainEmptyTitle.textContent = 'No results found';
      mainEmptySub.textContent   = `No tasks match "${searchQuery}"`;
    } else if (currentFilter === 'completed') {
      mainEmptyTitle.textContent = 'No completed tasks';
      mainEmptySub.textContent   = 'Complete a task to see it here';
    } else if (currentFilter === 'overdue') {
      mainEmptyTitle.textContent = 'No overdue tasks';
      mainEmptySub.textContent   = 'You\'re all caught up! 🎉';
    } else {
      mainEmptyTitle.textContent = 'No tasks yet';
      mainEmptySub.textContent   = 'Click "Add Task" to create your first task';
    }
  } else {
    mainEmpty.style.display = 'none';
    list.forEach(t => mainTaskList.appendChild(buildTaskItem(t, true)));
  }

  const pending = tasks.filter(t => !t.completed).length;
  tasksViewSub.textContent = `${tasks.length} total · ${pending} pending`;
}

/* ================================================================
   14.  RENDER: UPCOMING VIEW
   ================================================================ */
function renderUpcomingView() {
  const list = getFilteredTasks('upcoming', '', 'dueDate');
  upcomingFullList.innerHTML = '';
  if (list.length === 0) {
    upcomingFullEmpty.style.display = '';
  } else {
    upcomingFullEmpty.style.display = 'none';
    list.forEach(t => upcomingFullList.appendChild(buildTaskItem(t, true)));
  }
}

/* ================================================================
   15.  RENDER: COMPLETED VIEW
   ================================================================ */
function renderCompletedView() {
  const list = getFilteredTasks('completed', '', 'newest');
  completedFullList.innerHTML = '';
  if (list.length === 0) {
    completedFullEmpty.style.display = '';
  } else {
    completedFullEmpty.style.display = 'none';
    list.forEach(t => completedFullList.appendChild(buildTaskItem(t, true)));
  }
  completedViewSub.textContent = `${list.length} task${list.length === 1 ? '' : 's'} completed`;
}

/* ================================================================
   16.  RENDER: CATEGORIES VIEW
   ================================================================ */
function renderCategoriesView() {
  categoriesGrid.innerHTML = '';
  const catMap = {};
  tasks.forEach(t => {
    const cat = t.category || 'General';
    if (!catMap[cat]) catMap[cat] = { total: 0, done: 0 };
    catMap[cat].total++;
    if (t.completed) catMap[cat].done++;
  });

  const cats = Object.keys(CATEGORY_COLORS);
  cats.forEach(cat => {
    const data  = catMap[cat] || { total: 0, done: 0 };
    const color = CATEGORY_COLORS[cat] || '#9298A5';
    const pct   = data.total ? Math.round((data.done / data.total) * 100) : 0;

    const card = document.createElement('div');
    card.className = 'category-card';
    card.innerHTML = `
      <div class="category-card-name">${escapeHtml(cat)}</div>
      <div class="category-card-count" style="color:${color}">${data.total}</div>
      <div style="font-size:11px;color:var(--text-muted);margin-bottom:8px">${data.done} completed</div>
      <div class="category-card-bar-track">
        <div class="category-card-bar" style="width:${pct}%;background:${color}"></div>
      </div>
    `;

    // Click to filter tasks view by this category
    card.addEventListener('click', () => {
      switchView('tasks');
      taskSearch.value = cat;
      searchQuery = cat;
      renderTasksView();
    });

    categoriesGrid.appendChild(card);
  });
}

/* ================================================================
   17.  RENDER ALL
   ================================================================ */
function renderAll() {
  renderOverview();
  if (currentView === 'tasks')      renderTasksView();
  if (currentView === 'upcoming')   renderUpcomingView();
  if (currentView === 'completed')  renderCompletedView();
  if (currentView === 'categories') renderCategoriesView();
}

/* ================================================================
   18.  VIEW NAVIGATION
   ================================================================ */
function switchView(view) {
  currentView = view;

  // Hide all views
  document.querySelectorAll('.view').forEach(v => v.style.display = 'none');
  document.getElementById(`view-${view}`).style.display = '';

  // Update nav active state
  document.querySelectorAll('.nav-item').forEach(item => {
    item.classList.toggle('active', item.dataset.view === view);
  });

  // Render correct view
  switch (view) {
    case 'overview':    renderOverview();       break;
    case 'tasks':       renderTasksView();      break;
    case 'upcoming':    renderUpcomingView();   break;
    case 'completed':   renderCompletedView();  break;
    case 'categories':  renderCategoriesView(); break;
    case 'settings':    renderSettings();       break;
  }

  // Close mobile sidebar
  sidebar.classList.remove('mobile-open');
  document.querySelector('.main-area').classList.remove('sidebar-mobile-open');
}

/* Nav item clicks */
document.querySelectorAll('.nav-item[data-view]').forEach(item => {
  item.addEventListener('click', e => { e.preventDefault(); switchView(item.dataset.view); });
});

/* ================================================================
   19.  SIDEBAR COLLAPSE
   ================================================================ */
sidebarCollapseBtn.addEventListener('click', () => {
  sidebarCollapsed = !sidebarCollapsed;
  sidebar.classList.toggle('collapsed', sidebarCollapsed);
  document.querySelector('.main-area').classList.toggle('sidebar-collapsed', sidebarCollapsed);
});

mobileMenuBtn.addEventListener('click', () => {
  sidebar.classList.toggle('mobile-open');
});

/* ================================================================
   20.  GLOBAL SEARCH
   ================================================================ */
globalSearch.addEventListener('input', () => {
  const q = globalSearch.value.trim();
  if (q) {
    searchQuery = q;
    taskSearch.value = q;
    switchView('tasks');
  }
});

globalSearch.addEventListener('keydown', e => {
  if (e.key === 'Escape') { globalSearch.value = ''; searchQuery = ''; renderTasksView(); }
});

/* ================================================================
   21.  TASK VIEW CONTROLS
   ================================================================ */
filterTabs.forEach(tab => {
  tab.addEventListener('click', () => {
    filterTabs.forEach(t => { t.classList.remove('active'); t.setAttribute('aria-selected','false'); });
    tab.classList.add('active');
    tab.setAttribute('aria-selected', 'true');
    currentFilter = tab.dataset.filter;
    renderTasksView();
  });
});

taskSearch.addEventListener('input', () => {
  searchQuery = taskSearch.value.trim();
  globalSearch.value = searchQuery;
  renderTasksView();
});

sortSelect.addEventListener('change', () => {
  sortOrder = sortSelect.value;
  renderTasksView();
});

/* ================================================================
   22.  MODAL — OPEN / CLOSE
   ================================================================ */
function openAddModal() {
  editingTaskId = null;
  modalTitle.textContent   = 'Add Task';
  modalSubmitBtn.textContent = 'Add Task';
  editTaskId.value         = '';
  taskForm.reset();

  // Reset priority to Medium
  selectedPriority = 'Medium';
  priorityBtns.forEach(b => {
    b.classList.toggle('active', b.dataset.priority === 'Medium');
  });

  titleError.classList.remove('show');
  dateError.classList.remove('show');
  taskTitle.classList.remove('input-error');
  taskDate.classList.remove('input-error');

  modalOverlay.classList.add('open');
  modalOverlay.setAttribute('aria-hidden', 'false');
  setTimeout(() => taskTitle.focus(), 50);
}

function openEditModal(id) {
  const task = tasks.find(t => t.id === id);
  if (!task) return;

  editingTaskId            = id;
  modalTitle.textContent   = 'Edit Task';
  modalSubmitBtn.textContent = 'Save Changes';
  editTaskId.value         = id;

  taskTitle.value    = task.title;
  taskDesc.value     = task.desc || '';
  taskDate.value     = task.date;
  taskCategory.value = task.category || 'General';

  selectedPriority = task.priority;
  priorityBtns.forEach(b => {
    b.classList.toggle('active', b.dataset.priority === task.priority);
  });

  titleError.classList.remove('show');
  dateError.classList.remove('show');
  taskTitle.classList.remove('input-error');
  taskDate.classList.remove('input-error');

  modalOverlay.classList.add('open');
  modalOverlay.setAttribute('aria-hidden', 'false');
  setTimeout(() => taskTitle.focus(), 50);
}

function closeModal() {
  modalOverlay.classList.remove('open');
  modalOverlay.setAttribute('aria-hidden', 'true');
  editingTaskId = null;
}

addTaskBtnMain.addEventListener('click',  openAddModal);
addTaskBtnTasks.addEventListener('click', openAddModal);
modalClose.addEventListener('click',     closeModal);
modalCancelBtn.addEventListener('click', closeModal);

modalOverlay.addEventListener('click', e => {
  if (e.target === modalOverlay) closeModal();
});

document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && modalOverlay.classList.contains('open')) closeModal();
  // ⌘K / Ctrl+K to open search
  if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
    e.preventDefault();
    globalSearch.focus();
  }
});

/* ================================================================
   23.  PRIORITY SELECTOR
   ================================================================ */
priorityBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    priorityBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    selectedPriority = btn.dataset.priority;
  });
});

/* ================================================================
   24.  FORM SUBMISSION
   ================================================================ */
function validateForm() {
  let valid = true;
  if (!taskTitle.value.trim()) {
    titleError.classList.add('show');
    taskTitle.classList.add('input-error');
    valid = false;
  } else {
    titleError.classList.remove('show');
    taskTitle.classList.remove('input-error');
  }
  if (!taskDate.value) {
    dateError.classList.add('show');
    taskDate.classList.add('input-error');
    valid = false;
  } else {
    dateError.classList.remove('show');
    taskDate.classList.remove('input-error');
  }
  return valid;
}

taskForm.addEventListener('submit', e => {
  e.preventDefault();
  if (!validateForm()) return;

  const title    = taskTitle.value;
  const desc     = taskDesc.value;
  const date     = taskDate.value;
  const category = taskCategory.value;

  if (editingTaskId) {
    updateTask(editingTaskId, title, desc, date, selectedPriority, category);
  } else {
    addTask(title, desc, date, selectedPriority, category);
  }
  closeModal();
});

taskTitle.addEventListener('input', () => {
  titleError.classList.remove('show');
  taskTitle.classList.remove('input-error');
});

taskDate.addEventListener('change', () => {
  dateError.classList.remove('show');
  taskDate.classList.remove('input-error');
});

/* ================================================================
   25.  SETTINGS
   ================================================================ */
function renderSettings() {
  displayNameInput.value = settings.displayName || '';
}

displayNameInput.addEventListener('input', () => {
  settings.displayName = displayNameInput.value.trim();
  saveSettings();
  // Update greeting if on overview
  if (currentView === 'overview') renderOverview();
});

clearAllBtn.addEventListener('click', () => {
  if (!confirm('Delete ALL tasks? This cannot be undone.')) return;
  tasks = [];
  activity = [];
  saveTasks();
  saveActivity();
  logActivity('delete', 'Cleared all tasks');
  renderAll();
  showToast('All tasks cleared', 'danger');
});

exportBtn.addEventListener('click', () => {
  const blob = new Blob([JSON.stringify(tasks, null, 2)], { type: 'application/json' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href     = url;
  a.download = `studyflow-tasks-${todayStr()}.json`;
  a.click();
  URL.revokeObjectURL(url);
  showToast('Tasks exported!', 'success');
});

/* ================================================================
   26.  TOAST
   ================================================================ */
function showToast(message, type = 'default', duration = 2800) {
  const colorMap = {
    success: '#4ADE80',
    warning: '#FBBF24',
    danger:  '#FB7185',
    default: '#8B7CFF',
  };
  const color = colorMap[type] || colorMap.default;

  toast.innerHTML = `<span class="toast-dot" style="background:${color}"></span>${escapeHtml(message)}`;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), duration);
}

/* ================================================================
   27.  INIT
   ================================================================ */
function init() {
  loadAll();

  // Set display name input
  if (displayNameInput) displayNameInput.value = settings.displayName || '';

  // Show initial view
  document.querySelectorAll('.view').forEach(v => v.style.display = 'none');
  document.getElementById('view-overview').style.display = '';

  // Set nav active
  document.querySelectorAll('.nav-item').forEach(item => {
    item.classList.toggle('active', item.dataset.view === 'overview');
  });

  renderAll();
}

init();
