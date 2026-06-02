/* ==========================================================================
   PULSEFLOW TASK LIST VIEW COMPONENT
   ========================================================================== */

import { store } from "../store.js";
import { parseNaturalLanguageTask } from "../utils/nlp.js";

export function renderListView(container, state) {
  container.innerHTML = "";

  // 1. Compile and filter tasks list
  let filteredTasks = [...state.tasks];

  // Apply project filter
  if (state.activeProjectFilter !== "all") {
    filteredTasks = filteredTasks.filter(t => t.project === state.activeProjectFilter);
  }

  // Apply search query filter
  if (state.searchQuery) {
    filteredTasks = filteredTasks.filter(t => 
      t.text.toLowerCase().includes(state.searchQuery) ||
      (t.notes && t.notes.toLowerCase().includes(state.searchQuery))
    );
  }

  // Apply tab filters
  const activeTab = state.listTabFilter || "all";
  if (activeTab === "active") {
    filteredTasks = filteredTasks.filter(t => !t.completed);
  } else if (activeTab === "completed") {
    filteredTasks = filteredTasks.filter(t => t.completed);
  }

  // 2. View Header Controls (Filters and Quick Add Form)
  const controls = document.createElement("div");
  controls.className = "list-controls";
  controls.innerHTML = `
    <div class="filter-group" role="tablist" aria-label="Filter tasks list">
      <button class="tab-btn ${activeTab === 'all' ? 'active' : ''}" data-tab="all" role="tab" type="button">All Tasks</button>
      <button class="tab-btn ${activeTab === 'active' ? 'active' : ''}" data-tab="active" role="tab" type="button">Active</button>
      <button class="tab-btn ${activeTab === 'completed' ? 'active' : ''}" data-tab="completed" role="tab" type="button">Completed</button>
    </div>
    
    <button id="list-clear-completed" class="action-btn-secondary" style="color:var(--danger);border-color:var(--danger-light);font-size:0.85rem;" type="button">
      Clear Completed
    </button>
  `;

  // Bind filter button clicks
  controls.querySelectorAll(".tab-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      state.listTabFilter = btn.dataset.tab;
      store.notify();
    });
  });

  controls.querySelector("#list-clear-completed").addEventListener("click", () => {
    if (confirm("Clear all completed tasks from this workspace list?")) {
      store.clearCompleted();
    }
  });

  container.appendChild(controls);

  // 3. Quick Add Form Input
  const quickAdd = document.createElement("form");
  quickAdd.className = "quick-add-form";
  quickAdd.autocomplete = "off";
  quickAdd.innerHTML = `
    <input type="text" id="list-quick-input" placeholder="Add task (e.g. Prepare deck #Work !high by tomorrow at 4pm)..." required />
    <button type="submit" class="action-btn-primary">Add Task</button>
  `;

  quickAdd.addEventListener("submit", (e) => {
    e.preventDefault();
    const inputEl = quickAdd.querySelector("#list-quick-input");
    const textVal = inputEl.value.trim();
    if (!textVal) return;

    // Use NLP parsing
    const parsed = parseNaturalLanguageTask(textVal);
    if (parsed) {
      store.addTask(parsed.text, {
        priority: parsed.priority,
        project: parsed.project,
        dueDate: parsed.dueDate,
        dueTime: parsed.dueTime
      });
      inputEl.value = "";
      inputEl.focus();
    }
  });

  container.appendChild(quickAdd);

  // 4. Tasks Render Loops
  if (filteredTasks.length === 0) {
    const empty = document.createElement("div");
    empty.className = "empty-state-view glass-card";
    empty.innerHTML = `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
        <path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2M9 5a2 2 0 0 0 2 2h2a2 2 0 0 0 2-2M9 5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
      <h3>No tasks match your filters</h3>
      <p>Type a task in the input bar above or speak to PulseAI to add new workspace items.</p>
    `;
    container.appendChild(empty);
    return;
  }

  const listWrap = document.createElement("div");
  listWrap.className = "todo-list-wrap";

  filteredTasks.forEach(task => {
    const row = document.createElement("div");
    row.className = `task-row ${task.completed ? 'completed' : ''}`;
    
    // Check overdue status
    const isOverdue = !task.completed && new Date(task.dueDate) < new Date(new Date().toISOString().split("T")[0]);
    const displayDate = this.formatDateLabel(task.dueDate);

    row.innerHTML = `
      <label class="checkbox-custom" aria-label="Toggle task completion">
        <input type="checkbox" ${task.completed ? 'checked' : ''} />
        <span class="checkmark"></span>
      </label>
      
      <span class="task-title-text" title="${task.text}">${task.text}</span>
      
      <div class="task-meta-tags">
        <span class="badge badge-project">${task.project}</span>
        <span class="badge badge-priority prio-${task.priority}">${task.priority}</span>
        <span class="badge badge-date ${isOverdue ? 'overdue' : ''}">
          <svg style="width:12px;height:12px;margin-right:2px;" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>
          </svg>
          ${displayDate}
        </span>
      </div>
      
      <button class="icon-btn-md delete-task" aria-label="Delete task" style="color:var(--danger);border:none;background:transparent;opacity:0;transition:opacity 0.2s;" type="button">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/>
        </svg>
      </button>
    `;

    // Make delete button visible on hover
    row.addEventListener("mouseenter", () => {
      row.querySelector(".delete-task").style.opacity = "0.7";
    });
    row.addEventListener("mouseleave", () => {
      row.querySelector(".delete-task").style.opacity = "0";
    });

    // Checkbox toggle event
    row.querySelector("input[type='checkbox']").addEventListener("change", (e) => {
      e.stopPropagation();
      store.updateTask(task.id, { completed: e.target.checked });
    });

    // Row selection event (open details drawer)
    row.addEventListener("click", (e) => {
      // Prevent drawer opening if checkbox or delete button are clicked
      if (e.target.closest(".checkbox-custom") || e.target.closest(".delete-task")) {
        return;
      }
      store.selectTask(task.id);
    });

    // Row delete click event
    row.querySelector(".delete-task").addEventListener("click", (e) => {
      e.stopPropagation();
      if (confirm(`Permanently delete task "${task.text}"?`)) {
        store.deleteTask(task.id);
      }
    });

    listWrap.appendChild(row);
  });

  container.appendChild(listWrap);
}

// Date formatter utility inside namespace
export function formatDateLabel(dateStr) {
  if (!dateStr) return "";
  const today = new Date().toISOString().split("T")[0];
  
  const tomorrowDate = new Date();
  tomorrowDate.setDate(tomorrowDate.getDate() + 1);
  const tomorrow = tomorrowDate.toISOString().split("T")[0];

  if (dateStr === today) return "Today";
  if (dateStr === tomorrow) return "Tomorrow";

  const date = new Date(dateStr);
  return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
}
