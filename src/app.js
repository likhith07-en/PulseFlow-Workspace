/* ==========================================================================
   PULSEFLOW MAIN COORDINATOR & COORDINATOR (BOOTSTRAPER)
   ========================================================================== */

import { store } from "./store.js";
import { drawer } from "./components/drawer.js";
import { assistant } from "./components/assistant.js";

// View imports
import { renderListView } from "./components/list.js";
import { renderKanbanView } from "./components/kanban.js";
import { renderCalendarView } from "./components/calendar.js";
import { renderAnalyticsView } from "./components/analytics.js";
import { renderTimerView } from "./components/timer.js";

class PulseApp {
  constructor() {
    this.initElements();
    this.bindEvents();
    this.setupKeyboardShortcuts();
    
    // Subscribe to state triggers
    store.subscribe((state) => this.render(state));
  }

  initElements() {
    this.viewport = document.getElementById("view-viewport");
    this.navItems = document.querySelectorAll(".nav-item");
    this.projectListContainer = document.getElementById("project-list");
    this.addProjectBtn = document.getElementById("add-project-btn");
    this.searchBar = document.getElementById("global-search");
    this.themeDots = document.querySelectorAll(".theme-dot");
    this.welcomeTitle = document.getElementById("welcome-title");
    this.dateSubtitle = document.getElementById("current-date");
  }

  bindEvents() {
    // Navigation items click handlers
    this.navItems.forEach(item => {
      item.addEventListener("click", () => {
        const targetView = item.dataset.view;
        store.setView(targetView);
      });
    });

    // Add custom projects sidebar trigger
    if (this.addProjectBtn) {
      this.addProjectBtn.addEventListener("click", () => {
        const name = prompt("Enter new project title:");
        if (name && name.trim()) {
          store.addProject(name);
        }
      });
    }

    // Global Search box typing filter
    if (this.searchBar) {
      this.searchBar.addEventListener("input", (e) => {
        store.setSearch(e.target.value);
      });
    }

    // Theme selector dots buttons
    this.themeDots.forEach(dot => {
      dot.addEventListener("click", () => {
        const selectedTheme = dot.dataset.theme;
        store.setTheme(selectedTheme);
      });
    });
  }

  setupKeyboardShortcuts() {
    document.addEventListener("keydown", (e) => {
      // Focus Search: `/` (when not inside typing text fields)
      if (e.key === "/" && document.activeElement.tagName !== "INPUT" && document.activeElement.tagName !== "TEXTAREA") {
        e.preventDefault();
        this.searchBar.focus();
        this.searchBar.select();
        return;
      }

      // Alt modifier shortcuts
      if (e.altKey) {
        switch (e.key.toLowerCase()) {
          case "n": // New task prompt: Alt + N
            e.preventDefault();
            const textVal = prompt("Add task (supports natural tags like #Work !critical tomorrow):");
            if (textVal && textVal.trim()) {
              store.addTask(textVal);
            }
            break;
          case "a": // Toggle AI Assistant Panel: Alt + A
            e.preventDefault();
            document.querySelector(".workspace-grid").classList.toggle("assistant-open");
            break;
          case "c": // Toggle focus Pomodoro timer Play/Pause: Alt + C
            e.preventDefault();
            const currentState = store.state.pomodoro;
            store.updatePomodoro({ isRunning: !currentState.isRunning });
            break;
          case "d": // Switch to Dashboard: Alt + D
            e.preventDefault();
            store.setView("dashboard");
            break;
          case "k": // Switch to Kanban Board: Alt + K
            e.preventDefault();
            store.setView("kanban");
            break;
          case "l": // Switch to List Checklist: Alt + L
            e.preventDefault();
            store.setView("list");
            break;
        }
      }
    });
  }

  updateTopbarInfo() {
    if (!this.welcomeTitle || !this.dateSubtitle) return;

    // 1. Dynamic greetings based on time of day
    const hour = new Date().getHours();
    let greet = "Good evening";
    if (hour < 12) greet = "Good morning";
    else if (hour < 17) greet = "Good afternoon";

    this.welcomeTitle.textContent = `${greet}, Planner`;

    // 2. Set Current Calendar Date (e.g. Tuesday, Jun 2)
    const options = { weekday: 'long', month: 'short', day: 'numeric' };
    this.dateSubtitle.textContent = new Date().toLocaleDateString([], options);
  }

  render(state) {
    this.updateTopbarInfo();

    // Sync active CSS state on main menu items
    this.navItems.forEach(item => {
      item.classList.toggle("active", item.dataset.view === state.currentView);
    });

    // Renders active Theme Dot selector state
    this.themeDots.forEach(dot => {
      dot.classList.toggle("active", dot.dataset.theme === state.theme);
    });

    // Render projects lists in sidebar
    this.renderSidebarProjects(state);

    // ------------------------------------------------------------------------
    // Mounting Viewport Views dynamically
    // ------------------------------------------------------------------------
    switch (state.currentView) {
      case "dashboard":
      case "analytics":
        // Dashboard acts as core analytics metrics space
        renderAnalyticsView(this.viewport, state);
        break;
      case "list":
        renderListView(this.viewport, state);
        break;
      case "kanban":
        renderKanbanView(this.viewport, state);
        break;
      case "calendar":
        renderCalendarView(this.viewport, state);
        break;
      case "focus":
        renderTimerView(this.viewport, state);
        break;
      default:
        renderAnalyticsView(this.viewport, state);
    }
  }

  renderSidebarProjects(state) {
    if (!this.projectListContainer) return;
    this.projectListContainer.innerHTML = "";

    // Add global "All Projects" selection link
    const allItem = document.createElement("li");
    allItem.className = `project-item ${state.activeProjectFilter === 'all' ? 'active' : ''}`;
    
    // Count active tasks for active filters
    const totalActive = state.tasks.filter(t => !t.completed).length;

    allItem.innerHTML = `
      <div style="display:flex;align-items:center;gap:0.5rem;">
        <span class="project-badge-dot" style="background-color: var(--accent-secondary)"></span>
        <span>All Workspace</span>
      </div>
      <span class="project-count">${totalActive}</span>
    `;

    allItem.addEventListener("click", () => {
      store.setActiveProject("all");
    });
    this.projectListContainer.appendChild(allItem);

    // Render individual custom project names
    state.projects.forEach(proj => {
      const activeCount = state.tasks.filter(t => t.project === proj && !t.completed).length;
      
      const item = document.createElement("li");
      item.className = `project-item ${state.activeProjectFilter === proj ? 'active' : ''}`;
      item.innerHTML = `
        <div style="display:flex;align-items:center;gap:0.5rem;overflow:hidden;text-overflow:ellipsis;">
          <span class="project-badge-dot"></span>
          <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${proj}</span>
        </div>
        <span class="project-count">${activeCount}</span>
      `;

      item.addEventListener("click", () => {
        store.setActiveProject(proj);
      });

      // Double click custom projects to delete them
      item.addEventListener("dblclick", () => {
        if (proj === "General") {
          store.triggerToast("General namespace cannot be removed.");
          return;
        }
        if (confirm(`Do you want to delete project category "${proj}"? All active tasks will be safely reassigned to General.`)) {
          store.deleteProject(proj);
        }
      });

      this.projectListContainer.appendChild(item);
    });
  }
}

// Bootstrap on DOM load
window.addEventListener("DOMContentLoaded", () => {
  window.pulseApp = new PulseApp();
});
