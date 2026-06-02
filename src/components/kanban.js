/* ==========================================================================
   PULSEFLOW KANBAN BOARD VIEW COMPONENT
   ========================================================================== */

import { store } from "../store.js";
import { formatDateLabel } from "./list.js";

export function renderKanbanView(container, state) {
  container.innerHTML = "";

  // Columns specification
  const columns = [
    { id: "todo", name: "To Do", color: "#f59e0b" }, // Gold
    { id: "in-progress", name: "In Progress", color: "#3b82f6" }, // Blue
    { id: "review", name: "In Review", color: "#8b5cf6" }, // Purple
    { id: "done", name: "Completed", color: "#10b981" } // Green
  ];

  // Compile and filter tasks
  let tasks = [...state.tasks];
  if (state.activeProjectFilter !== "all") {
    tasks = tasks.filter(t => t.project === state.activeProjectFilter);
  }
  if (state.searchQuery) {
    tasks = tasks.filter(t => 
      t.text.toLowerCase().includes(state.searchQuery) ||
      (t.notes && t.notes.toLowerCase().includes(state.searchQuery))
    );
  }

  // Create board grid container
  const kanbanGrid = document.createElement("div");
  kanbanGrid.className = "kanban-grid";

  columns.forEach(col => {
    const colTasks = tasks.filter(t => t.status === col.id);

    const colEl = document.createElement("div");
    colEl.className = "kanban-column";
    colEl.dataset.status = col.id;
    colEl.innerHTML = `
      <div class="column-header">
        <div class="column-title-row">
          <span class="column-dot" style="background-color: ${col.color}"></span>
          <h3 style="font-size: 0.95rem; font-weight: 700;">${col.name}</h3>
        </div>
        <span class="column-count">${colTasks.length}</span>
      </div>
      <div class="kanban-cards"></div>
    `;

    const cardsContainer = colEl.querySelector(".kanban-cards");

    colTasks.forEach(task => {
      const card = document.createElement("div");
      card.className = `kanban-card prio-${task.priority}`;
      card.draggable = true;
      card.dataset.id = task.id;

      // Subtasks counters
      const totalSub = task.subtasks ? task.subtasks.length : 0;
      const completedSub = task.subtasks ? task.subtasks.filter(s => s.completed).length : 0;
      const subtaskIndicator = totalSub > 0 ? `
        <span class="badge badge-project" style="font-size:0.7rem;margin-top:0.25rem;">
          <svg style="width:10px;height:10px;margin-right:2px;" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polyline points="9 11 12 14 22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>
          </svg>
          ${completedSub}/${totalSub} Checklist
        </span>
      ` : "";

      const isOverdue = !task.completed && new Date(task.dueDate) < new Date(new Date().toISOString().split("T")[0]);

      card.innerHTML = `
        <div class="kanban-card-title">${task.text}</div>
        <div class="kanban-card-meta">
          <span class="badge badge-project">${task.project}</span>
          <span class="badge badge-priority prio-${task.priority}">${task.priority}</span>
          ${subtaskIndicator}
          <span class="badge badge-date ${isOverdue ? 'overdue' : ''}" style="font-size: 0.7rem;margin-top:0.25rem;">
            ${formatDateLabel(task.dueDate)}
          </span>
        </div>
      `;

      // DRAG START: capture task ID and fade active drag element
      card.addEventListener("dragstart", (e) => {
        card.classList.add("dragging");
        e.dataTransfer.setData("text/plain", task.id);
        e.dataTransfer.effectAllowed = "move";
      });

      // DRAG END: restore opacity values
      card.addEventListener("dragend", () => {
        card.classList.remove("dragging");
      });

      // Click card to open Detail Drawer
      card.addEventListener("click", () => {
        store.selectTask(task.id);
      });

      cardsContainer.appendChild(card);
    });

    // ------------------------------------------------------------------------
    // HTML5 Native Drag & Drop Target Handlers on Columns
    // ------------------------------------------------------------------------
    colEl.addEventListener("dragover", (e) => {
      e.preventDefault(); // crucial to allow drop triggers
      colEl.classList.add("drag-over");
      e.dataTransfer.dropEffect = "move";
    });

    colEl.addEventListener("dragleave", () => {
      colEl.classList.remove("drag-over");
    });

    colEl.addEventListener("drop", (e) => {
      e.preventDefault();
      colEl.classList.remove("drag-over");
      
      const taskId = parseInt(e.dataTransfer.getData("text/plain"), 10);
      if (!taskId) return;

      const targetStatus = colEl.dataset.status;
      
      // Update task status inside store
      store.updateTask(taskId, { status: targetStatus });
    });

    kanbanGrid.appendChild(colEl);
  });

  container.appendChild(kanbanGrid);
}
