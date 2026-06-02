/* ==========================================================================
   PULSEFLOW DETAIL INSPECTOR DRAWER COMPONENT
   ========================================================================== */

import { store } from "../store.js";

class PulseDrawer {
  constructor() {
    this.drawer = document.getElementById("task-drawer");
    this.content = document.getElementById("drawer-content");
    this.closeBtn = document.getElementById("close-drawer");
    this.taskId = null;

    this.bindEvents();
    
    // Subscribe to state updates
    store.subscribe((state) => this.render(state));
  }

  bindEvents() {
    if (this.closeBtn) {
      this.closeBtn.addEventListener("click", () => this.close());
    }
  }

  close() {
    this.drawer.classList.add("hidden");
    store.state.activeTaskId = null;
    this.taskId = null;
  }

  open(id) {
    this.taskId = id;
    this.drawer.classList.remove("hidden");
  }

  render(state) {
    if (!this.drawer || !this.content) return;

    const id = state.activeTaskId;
    if (!id) {
      this.drawer.classList.add("hidden");
      this.taskId = null;
      return;
    }

    const task = state.tasks.find((t) => t.id === id);
    if (!task) {
      this.close();
      return;
    }

    this.taskId = id;
    this.drawer.classList.remove("hidden");

    // Re-render task inspector content
    this.content.innerHTML = "";

    // 1. Task Name Input (Inline Title Edit)
    const titleRow = document.createElement("div");
    titleRow.className = "drawer-row";
    titleRow.innerHTML = `
      <label for="drawer-title-input">Task Title</label>
      <input type="text" id="drawer-title-input" class="drawer-input-text" value="${task.text}" />
    `;
    const titleInput = titleRow.querySelector("#drawer-title-input");
    titleInput.addEventListener("blur", () => {
      const val = titleInput.value.trim();
      if (val && val !== task.text) {
        store.updateTask(id, { text: val });
      }
    });
    this.content.appendChild(titleRow);

    // 2. Metadata Columns (Project, Priority, Due Date/Time)
    const metadataSection = document.createElement("div");
    metadataSection.style.display = "grid";
    metadataSection.style.gridTemplateColumns = "1fr 1fr";
    metadataSection.style.gap = "1rem";

    // Project Select
    const projectOptions = state.projects.map(p => `<option value="${p}" ${p === task.project ? 'selected' : ''}>${p}</option>`).join("");
    const projCol = document.createElement("div");
    projCol.className = "drawer-row";
    projCol.innerHTML = `
      <label for="drawer-project-select">Project</label>
      <select id="drawer-project-select" class="form-select">${projectOptions}</select>
    `;
    projCol.querySelector("select").addEventListener("change", (e) => {
      store.updateTask(id, { project: e.target.value });
    });
    metadataSection.appendChild(projCol);

    // Priority Select
    const prioCol = document.createElement("div");
    prioCol.className = "drawer-row";
    prioCol.innerHTML = `
      <label for="drawer-prio-select">Priority</label>
      <select id="drawer-prio-select" class="form-select">
        <option value="low" ${task.priority === 'low' ? 'selected' : ''}>Low</option>
        <option value="medium" ${task.priority === 'medium' ? 'selected' : ''}>Medium</option>
        <option value="high" ${task.priority === 'high' ? 'selected' : ''}>High</option>
        <option value="critical" ${task.priority === 'critical' ? 'selected' : ''}>Critical</option>
      </select>
    `;
    prioCol.querySelector("select").addEventListener("change", (e) => {
      store.updateTask(id, { priority: e.target.value });
    });
    metadataSection.appendChild(prioCol);

    // Due Date Datepicker
    const dateCol = document.createElement("div");
    dateCol.className = "drawer-row";
    dateCol.innerHTML = `
      <label for="drawer-date-input">Due Date</label>
      <input type="date" id="drawer-date-input" class="form-input-date" value="${task.dueDate || ''}" />
    `;
    dateCol.querySelector("input").addEventListener("change", (e) => {
      store.updateTask(id, { dueDate: e.target.value });
    });
    metadataSection.appendChild(dateCol);

    // Due Time Input
    const timeCol = document.createElement("div");
    timeCol.className = "drawer-row";
    timeCol.innerHTML = `
      <label for="drawer-time-input">Due Time</label>
      <input type="time" id="drawer-time-input" class="form-input-date" value="${task.dueTime || '12:00'}" />
    `;
    timeCol.querySelector("input").addEventListener("change", (e) => {
      store.updateTask(id, { dueTime: e.target.value });
    });
    metadataSection.appendChild(timeCol);

    this.content.appendChild(metadataSection);

    // 3. Checklist / Subtasks section
    const subtaskSection = document.createElement("div");
    subtaskSection.className = "subtasks-section";
    
    // Checklist progress calculation
    const totalSubtasks = task.subtasks ? task.subtasks.length : 0;
    const completedSubtasks = task.subtasks ? task.subtasks.filter(s => s.completed).length : 0;
    const percent = totalSubtasks > 0 ? Math.round((completedSubtasks / totalSubtasks) * 100) : 0;

    subtaskSection.innerHTML = `
      <label>Checklist Progress</label>
      <div class="progress-container">
        <div class="progress-bar-bg">
          <div class="progress-bar-fill" style="width: ${percent}%"></div>
        </div>
        <span class="progress-text">${percent}%</span>
      </div>
    `;

    const subtaskList = document.createElement("ul");
    subtaskList.className = "subtask-list";

    if (task.subtasks) {
      task.subtasks.forEach((sub, index) => {
        const item = document.createElement("li");
        item.className = `subtask-item ${sub.completed ? 'completed' : ''}`;
        item.innerHTML = `
          <label class="checkbox-custom" style="width:16px;height:16px;">
            <input type="checkbox" ${sub.completed ? 'checked' : ''} />
            <span class="checkmark" style="border-radius:3px;"></span>
          </label>
          <input type="text" class="subtask-text-input" value="${sub.text}" />
          <button type="button" class="icon-btn-sm delete-sub" aria-label="Remove subtask" style="opacity:0.6;">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>
        `;

        // Subtask complete checkbox event
        item.querySelector("input[type='checkbox']").addEventListener("change", (e) => {
          const updatedSub = task.subtasks.map((s, idx) => idx === index ? { ...s, completed: e.target.checked } : s);
          store.updateTask(id, { subtasks: updatedSub });
        });

        // Subtask inline rename event
        const subInput = item.querySelector(".subtask-text-input");
        subInput.addEventListener("blur", () => {
          const val = subInput.value.trim();
          if (val && val !== sub.text) {
            const updatedSub = task.subtasks.map((s, idx) => idx === index ? { ...s, text: val } : s);
            store.updateTask(id, { subtasks: updatedSub });
          }
        });

        // Subtask remove button
        item.querySelector(".delete-sub").addEventListener("click", () => {
          const updatedSub = task.subtasks.filter((_, idx) => idx !== index);
          store.updateTask(id, { subtasks: updatedSub });
        });

        subtaskList.appendChild(item);
      });
    }

    subtaskSection.appendChild(subtaskList);

    // Add subtask input bar
    const addRow = document.createElement("div");
    addRow.className = "subtask-add-row";
    addRow.innerHTML = `
      <input type="text" id="new-subtask-input" placeholder="Add checklist item..." autocomplete="off" />
      <button type="button" class="action-btn-secondary" id="add-sub-btn" style="padding: 0.35rem 0.75rem; border-radius: var(--radius-sm);">Add</button>
    `;

    const addSubAction = () => {
      const inputEl = addRow.querySelector("#new-subtask-input");
      const val = inputEl.value.trim();
      if (!val) return;

      const newSub = [...(task.subtasks || []), { id: Date.now(), text: val, completed: false }];
      store.updateTask(id, { subtasks: newSub });
      
      // Auto focus the field again
      setTimeout(() => {
        const nextInput = document.getElementById("new-subtask-input");
        if (nextInput) {
          nextInput.focus();
        }
      }, 50);
    };

    addRow.querySelector("#add-sub-btn").addEventListener("click", addSubAction);
    addRow.querySelector("#new-subtask-input").addEventListener("keydown", (e) => {
      if (e.key === "Enter") addSubAction();
    });

    subtaskSection.appendChild(addRow);
    this.content.appendChild(subtaskSection);

    // 4. Detailed Notes Textarea (Autosave)
    const notesRow = document.createElement("div");
    notesRow.className = "drawer-row";
    notesRow.innerHTML = `
      <label for="drawer-notes-input">Detailed Notes</label>
      <textarea id="drawer-notes-input" class="drawer-textarea" placeholder="Describe this task details... (changes are saved automatically)">${task.notes || ''}</textarea>
    `;
    const notesArea = notesRow.querySelector("textarea");
    notesArea.addEventListener("blur", () => {
      const val = notesArea.value.trim();
      if (val !== task.notes) {
        store.updateTask(id, { notes: val });
      }
    });
    this.content.appendChild(notesRow);

    // 5. Audit logs history display (Audit Trail)
    if (task.history && task.history.length > 0) {
      const auditSection = document.createElement("div");
      auditSection.className = "drawer-row";
      auditSection.innerHTML = `
        <label>Activity Audit Trail</label>
        <div class="audit-list">
          ${task.history.map(item => `
            <div class="audit-item">
              <span>${item.log}</span>
              <span class="audit-time">${this.formatAuditTime(item.time)}</span>
            </div>
          `).join("")}
        </div>
      `;
      this.content.appendChild(auditSection);
    }

    // 6. Action Footer inside drawer
    const footer = document.createElement("div");
    footer.style.display = "flex";
    footer.style.gap = "1rem";
    footer.style.marginTop = "auto";
    footer.style.paddingTop = "1rem";
    footer.style.borderTop = "1px solid var(--border)";

    footer.innerHTML = `
      <button id="drawer-delete-task" class="action-btn-secondary" style="flex: 1; color: var(--danger); border-color: var(--danger-light); background: transparent;" type="button">Delete Task</button>
      <button id="drawer-close-task" class="action-btn-primary" style="flex: 1;" type="button">Close</button>
    `;

    footer.querySelector("#drawer-delete-task").addEventListener("click", () => {
      if (confirm("Are you sure you want to permanently delete this task?")) {
        store.deleteTask(id);
        this.close();
      }
    });

    footer.querySelector("#drawer-close-task").addEventListener("click", () => this.close());
    this.content.appendChild(footer);
  }

  formatAuditTime(isoString) {
    if (!isoString) return "";
    const date = new Date(isoString);
    return `${date.toLocaleDateString()} ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
  }
}

export const drawer = new PulseDrawer();
