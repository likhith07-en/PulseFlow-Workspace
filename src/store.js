/* ==========================================================================
   PULSEFLOW REACTIVE STATE STORE (PUBSUB ARCHITECTURE)
   ========================================================================== */

const STORAGE_KEYS = {
  TASKS: "pulseflow.tasks.v2",
  PROJECTS: "pulseflow.projects.v2",
  THEME: "pulseflow.theme.v2",
  MESSAGES: "pulseflow.messages.v2",
  POMODORO: "pulseflow.pomodoro.v2"
};

class PulseStore {
  constructor() {
    this.listeners = [];
    this.load();
  }

  /* Load values from localStorage, establishing defaults */
  load() {
    try {
      this.state = {
        tasks: JSON.parse(localStorage.getItem(STORAGE_KEYS.TASKS)) || [
          {
            id: 1,
            text: "Welcome to PulseFlow! Try voice control by clicking the top right Mic button",
            notes: "You can click on tasks to expand details, edit checklists, set tags, and audit progress.",
            completed: false,
            status: "todo",
            priority: "medium",
            project: "General",
            dueDate: new Date().toISOString().split("T")[0],
            dueTime: "12:00",
            tags: ["Onboarding", "Guide"],
            subtasks: [
              { id: 101, text: "Click on this task to view its detail drawer", completed: false },
              { id: 102, text: "Switch to Kanban board in the sidebar navigation", completed: false }
            ],
            history: [{ time: new Date().toISOString(), log: "System initialized task." }]
          },
          {
            id: 2,
            text: "Focus with the built-in Pomodoro Space and Web Audio beats",
            notes: "Use focus mode to block distractions. Synthesized binaural beats are rendered natively by your browser.",
            completed: false,
            status: "in-progress",
            priority: "high",
            project: "Work",
            dueDate: new Date().toISOString().split("T")[0],
            dueTime: "18:00",
            tags: ["Focus", "Ambient"],
            subtasks: [],
            history: [{ time: new Date().toISOString(), log: "System initialized task." }]
          }
        ],
        projects: JSON.parse(localStorage.getItem(STORAGE_KEYS.PROJECTS)) || ["General", "Work", "Personal"],
        activeProjectFilter: "all",
        currentView: "dashboard",
        assistantMessages: JSON.parse(localStorage.getItem(STORAGE_KEYS.MESSAGES)) || [
          {
            id: 1,
            sender: "ai",
            text: "Greetings! I am PulseAI, your custom personal assistant. Click the microphone or type below. Try: 'Add high priority task Prepare Presentation #Work by tomorrow at 3pm'.",
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
          }
        ],
        theme: localStorage.getItem(STORAGE_KEYS.THEME) || "dark-obsidian",
        searchQuery: "",
        activeTaskId: null,
        pomodoro: JSON.parse(localStorage.getItem(STORAGE_KEYS.POMODORO)) || {
          timeRemaining: 1500,
          totalDuration: 1500,
          isRunning: false,
          mode: "focus",
          focusCount: 0
        }
      };
      
      // Sync document theme immediately on load
      document.documentElement.setAttribute("data-theme", this.state.theme);
    } catch (e) {
      console.error("PulseStore failed to load state. Resetting to defaults.", e);
      this.resetToDefaults();
    }
  }

  resetToDefaults() {
    this.state = {
      tasks: [],
      projects: ["General", "Work", "Personal"],
      activeProjectFilter: "all",
      currentView: "dashboard",
      assistantMessages: [],
      theme: "dark-obsidian",
      searchQuery: "",
      activeTaskId: null,
      pomodoro: { timeRemaining: 1500, totalDuration: 1500, isRunning: false, mode: "focus", focusCount: 0 }
    };
  }

  /* Save state variables to storage */
  save() {
    try {
      localStorage.setItem(STORAGE_KEYS.TASKS, JSON.stringify(this.state.tasks));
      localStorage.setItem(STORAGE_KEYS.PROJECTS, JSON.stringify(this.state.projects));
      localStorage.setItem(STORAGE_KEYS.THEME, this.state.theme);
      localStorage.setItem(STORAGE_KEYS.MESSAGES, JSON.stringify(this.state.assistantMessages));
      localStorage.setItem(STORAGE_KEYS.POMODORO, JSON.stringify(this.state.pomodoro));
    } catch (e) {
      console.error("LocalStorage write failed", e);
    }
  }

  /* PubSub registration functions */
  subscribe(callback) {
    this.listeners.push(callback);
    // Immediately fire with initial state
    callback(this.state);
    return () => {
      this.listeners = this.listeners.filter(listener => listener !== callback);
    };
  }

  notify() {
    this.listeners.forEach(listener => listener(this.state));
  }

  /* View and Filtering controls */
  setView(view) {
    this.state.currentView = view;
    this.notify();
  }

  setTheme(theme) {
    this.state.theme = theme;
    document.documentElement.setAttribute("data-theme", theme);
    this.save();
    this.notify();
  }

  setSearch(query) {
    this.state.searchQuery = query.trim().toLowerCase();
    this.notify();
  }

  setActiveProject(project) {
    this.state.activeProjectFilter = project;
    this.notify();
  }

  /* Core Task Operations */
  addTask(text, options = {}) {
    const defaultDate = new Date().toISOString().split("T")[0];
    const task = {
      id: Date.now(),
      text: text.trim(),
      notes: options.notes || "",
      completed: false,
      status: options.status || "todo",
      priority: options.priority || "medium",
      project: options.project || "General",
      dueDate: options.dueDate || defaultDate,
      dueTime: options.dueTime || "12:00",
      tags: options.tags || [],
      subtasks: options.subtasks || [],
      history: [
        {
          time: new Date().toISOString(),
          log: `Task created.${options.project ? ` Assigned project: ${options.project}.` : ""}`
        }
      ]
    };

    this.state.tasks.unshift(task);
    this.save();
    this.notify();
    this.triggerToast(`Task "${task.text}" added.`);
    return task;
  }

  updateTask(id, fields = {}) {
    let originalName = "";
    this.state.tasks = this.state.tasks.map(task => {
      if (task.id === id) {
        originalName = task.text;
        
        // Log auditing records
        const historyLogs = [...(task.history || [])];
        const timestamp = new Date().toISOString();

        if (fields.completed !== undefined && fields.completed !== task.completed) {
          historyLogs.push({
            time: timestamp,
            log: fields.completed ? "Task marked completed." : "Task marked active."
          });
          
          // Keep status in sync with completed state
          if (fields.completed) {
            fields.status = "done";
          } else if (task.status === "done") {
            fields.status = "todo";
          }
        }

        if (fields.status !== undefined && fields.status !== task.status) {
          historyLogs.push({ time: timestamp, log: `Status changed to: ${fields.status}.` });
          if (fields.status === "done") {
            fields.completed = true;
          } else {
            fields.completed = false;
          }
        }

        if (fields.priority !== undefined && fields.priority !== task.priority) {
          historyLogs.push({ time: timestamp, log: `Priority escalated to: ${fields.priority}.` });
        }

        if (fields.project !== undefined && fields.project !== task.project) {
          historyLogs.push({ time: timestamp, log: `Moved to project namespace: ${fields.project}.` });
        }

        return {
          ...task,
          ...fields,
          history: historyLogs
        };
      }
      return task;
    });

    this.save();
    this.notify();
    if (fields.text && fields.text !== originalName) {
      this.triggerToast(`Task renamed to "${fields.text}"`);
    }
  }

  deleteTask(id) {
    const target = this.state.tasks.find(t => t.id === id);
    if (!target) return;

    this.state.tasks = this.state.tasks.filter(t => t.id !== id);
    if (this.state.activeTaskId === id) {
      this.state.activeTaskId = null;
    }

    this.save();
    this.notify();
    this.triggerToast(`Deleted "${target.text}"`);
  }

  clearCompleted() {
    const beforeCount = this.state.tasks.length;
    this.state.tasks = this.state.tasks.filter(task => !task.completed);
    const deletedCount = beforeCount - this.state.tasks.length;

    this.save();
    this.notify();
    this.triggerToast(`Cleared ${deletedCount} completed tasks.`);
  }

  selectTask(id) {
    this.state.activeTaskId = id;
    this.notify();
  }

  /* Projects Administration */
  addProject(name) {
    const trimmed = name.trim();
    if (!trimmed || this.state.projects.includes(trimmed)) return;

    this.state.projects.push(trimmed);
    this.save();
    this.notify();
    this.triggerToast(`Project "${trimmed}" registered.`);
  }

  deleteProject(name) {
    if (name === "General") return; // Primary default project cannot be deleted

    this.state.projects = this.state.projects.filter(p => p !== name);
    
    // Reset tasks belonging to deleted project back to default General namespace
    this.state.tasks = this.state.tasks.map(task => {
      if (task.project === name) {
        const historyLogs = [...(task.history || [])];
        historyLogs.push({
          time: new Date().toISOString(),
          log: `Project "${name}" deleted. Task re-assigned to General.`
        });
        return { ...task, project: "General", history: historyLogs };
      }
      return task;
    });

    if (this.state.activeProjectFilter === name) {
      this.state.activeProjectFilter = "all";
    }

    this.save();
    this.notify();
    this.triggerToast(`Project "${name}" removed. Tasks reassigned.`);
  }

  /* Pomodoro State Mutators */
  updatePomodoro(fields) {
    this.state.pomodoro = {
      ...this.state.pomodoro,
      ...fields
    };
    this.save();
    this.notify();
  }

  /* conversational assistant history logs */
  addAssistantMessage(sender, text, briefingData = null) {
    const message = {
      id: Date.now(),
      sender,
      text,
      briefingData,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    this.state.assistantMessages.push(message);
    
    // Constrain assistant log to maximum 40 entries to prevent memory exhaustion
    if (this.state.assistantMessages.length > 40) {
      this.state.assistantMessages.shift();
    }

    this.save();
    this.notify();
  }

  /* Toast alerts builder utility */
  triggerToast(message) {
    const container = document.querySelector(".toast-container") || (() => {
      const el = document.createElement("div");
      el.className = "toast-container";
      document.body.appendChild(el);
      return el;
    })();

    const toast = document.createElement("div");
    toast.className = "toast animate-slide-in";
    toast.innerHTML = `<span class="toast-message">${message}</span>`;
    
    container.appendChild(toast);
    
    setTimeout(() => {
      toast.style.opacity = "0";
      toast.style.transform = "translateY(10px)";
      toast.style.transition = "all 0.3s ease";
      setTimeout(() => toast.remove(), 300);
    }, 2800);
  }
}

// Single instance exports
export const store = new PulseStore();
