<<<<<<< HEAD
# 📚 Student Task Manager

A clean, modern, and fully responsive task management web app built for students — with **zero frameworks, zero backends, and zero cost**.

---

## 🌟 Features

| Feature | Description |
|---|---|
| ➕ Add Tasks | Add a task with a **title**, **due date**, and **priority** |
| 🔴🟡🟢 Priority Levels | Mark tasks as High, Medium, or Low priority |
| ✅ Complete Tasks | Click the circle to toggle a task as done |
| 🗑️ Delete Tasks | Remove any task with one click |
| 🔍 Filter Tasks | View **All**, **Pending**, or **Completed** tasks |
| 📊 Dashboard Cards | Live counters for Total, Completed, and Pending tasks |
| 💾 LocalStorage | Tasks are **saved in your browser** — no data lost on refresh |
| 🌙 Dark Mode | Toggle between light and dark themes; preference is remembered |
| 📱 Responsive | Looks great on mobile, tablet, and desktop |
| ⚠️ Overdue Warning | Past-due tasks are highlighted with a red "Overdue" label |
| 🔔 Toast Alerts | Friendly pop-up messages for every action |

---

## 🚀 How to Run the Project

### Method 1 — Just Open the File (Simplest!)
1. Open **File Explorer** and navigate to the `Student-Task-Manager` folder.
2. Double-click **`index.html`**.
3. It will open in your default web browser — that's it! ✅

### Method 2 — Using VS Code Live Server (Recommended for Development)
1. Open VS Code.
2. Install the **Live Server** extension (search for it in the Extensions panel).
3. Open the `Student-Task-Manager` folder in VS Code.
4. Right-click `index.html` → **"Open with Live Server"**.
5. The site opens at `http://127.0.0.1:5500` and auto-refreshes when you edit files.

> **Note:** Because the app uses only HTML, CSS, and JavaScript (no server-side code), you do **not** need Node.js, Python, or any other software installed.

---

## 📁 File Structure

```
Student-Task-Manager/
├── index.html   ← The structure of the webpage
├── style.css    ← All the visual styling and design
├── script.js    ← All the interactivity and logic
└── README.md    ← This file
```

---

## 📄 What Each File Does

### `index.html` — The Skeleton
This file defines **what** appears on the page using HTML tags.

- Sets up the **header** (logo + dark mode button)
- Contains the three **dashboard stat cards** (Total / Completed / Pending)
- Holds the **Add Task form** (title input, date picker, priority buttons, submit button)
- Has the **task list** area where tasks are displayed by JavaScript
- Includes an **empty state** message shown when no tasks exist
- Links to `style.css` and `script.js`

### `style.css` — The Looks
This file controls **how everything looks** — colours, fonts, spacing, and animations.

- Defines **CSS Custom Properties** (design tokens) for both light and dark mode
- Styles the header with a **purple gradient**
- Styles the **three coloured dashboard cards** (indigo, green, amber)
- Handles the **form layout** including the priority selector buttons
- Styles each **task item** with a coloured left border based on priority
- Contains all **hover effects**, **animations** (slide-in, floating emoji), and **responsive** rules for mobile screens

### `script.js` — The Brain
This file makes the app **actually work** using JavaScript.

- **`loadTasks()` / `saveTasks()`** — Read and write tasks to `localStorage`
- **`createTask()`** — Builds a new task object with a unique ID
- **`addTask()`** — Called when the form is submitted; adds a task and saves it
- **`toggleTask()`** — Marks a task complete or pending when the ✓ button is clicked
- **`deleteTask()`** — Removes a task when the 🗑️ button is clicked
- **`renderTaskList()`** — Builds the HTML for each task and injects it into the page
- **`updateDashboard()`** — Counts tasks and updates the number cards
- **`validateForm()`** — Checks inputs before allowing submission, shows error messages
- **`applyTheme()` / `loadTheme()`** — Manages dark/light mode toggling and saving
- **`showToast()`** — Displays a small notification message at the bottom of the screen
- **`init()`** — The entry point that runs everything when the page loads

---

## 🛠️ Technologies Used

- **HTML5** — Semantic markup and structure
- **CSS3** — Custom Properties, Flexbox, Grid, animations, media queries
- **Vanilla JavaScript (ES6+)** — DOM manipulation, events, LocalStorage API
- **Google Fonts** — Inter font for clean typography
- **No libraries, no frameworks, no backend** ✅

---

## 💡 Tips for Beginners

- Open **DevTools** in your browser (press `F12`) to explore the HTML structure and CSS styles live.
- In DevTools → **Application → Local Storage**, you can see your tasks stored as JSON.
- Try editing `style.css` to change colours — the `--accent` variable controls the main purple colour.
- Each function in `script.js` has a comment explaining what it does — read through them to learn!

---

## 🔮 Ideas for Future Improvements

- [ ] Edit a task after it's created
- [ ] Sort tasks by date or priority
- [ ] Search/filter tasks by keyword
- [ ] Add subtasks or task notes
- [ ] Export tasks as a PDF or CSV
- [ ] Add sound effects for completing tasks

---

*Built with ❤️ for students — your data lives entirely in your browser and is never sent anywhere.*
=======
# student-task-manager
>>>>>>> 8a80ed4b91b6dc66b905f7064b11ba98d55c27d4
