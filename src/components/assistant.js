/* ==========================================================================
   PULSEFLOW AI VOICE ASSISTANT COMPONENT
   ========================================================================== */

import { store } from "../store.js";
import { parseNaturalLanguageTask } from "../utils/nlp.js";
import { audioSystem } from "../utils/audio.js";

class PulseAssistant {
  constructor() {
    this.recognition = null;
    this.isListening = false;
    this.initElements();
    this.initSpeechRecognition();
    this.bindEvents();
    
    // Subscribe to state updates
    store.subscribe((state) => this.render(state));
  }

  initElements() {
    this.pane = document.getElementById("assistant-pane");
    this.messagesContainer = document.getElementById("assistant-messages");
    this.form = document.getElementById("assistant-form");
    this.input = document.getElementById("assistant-input");
    this.micBtn = document.getElementById("assistant-mic");
    this.topbarMicBtn = document.getElementById("mic-shortcut-btn");
    this.closeBtn = document.getElementById("close-assistant");
    this.toggleBtn = document.getElementById("assistant-toggle");
    this.voiceWaves = document.getElementById("voice-waves");
    this.voiceReplyToggle = document.getElementById("voice-reply-toggle");
  }

  initSpeechRecognition() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      console.warn("Speech recognition is not supported in this browser.");
      return;
    }

    this.recognition = new SpeechRecognition();
    this.recognition.continuous = false;
    this.recognition.interimResults = false;
    this.recognition.lang = "en-US";

    this.recognition.onstart = () => {
      this.isListening = true;
      this.updateListeningUI(true);
    };

    this.recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      this.input.value = transcript;
      
      // Auto submit voice input after parsing is done
      setTimeout(() => {
        this.handleQuerySubmit(transcript);
        this.input.value = "";
      }, 500);
    };

    this.recognition.onerror = (event) => {
      console.error("Speech recognition error", event.error);
      store.addAssistantMessage("ai", `I couldn't hear that clearly. (Error: ${event.error}). Please try speaking again.`);
      this.stopListening();
    };

    this.recognition.onend = () => {
      this.isListening = false;
      this.updateListeningUI(false);
    };
  }

  bindEvents() {
    // Form submission
    this.form.addEventListener("submit", (e) => {
      e.preventDefault();
      const val = this.input.value.trim();
      if (!val) return;
      this.handleQuerySubmit(val);
      this.input.value = "";
    });

    // Mic triggers
    if (this.micBtn) {
      this.micBtn.addEventListener("click", () => this.toggleListening());
    }
    if (this.topbarMicBtn) {
      this.topbarMicBtn.addEventListener("click", () => {
        // Automatically open assistant panel if closed
        document.querySelector(".workspace-grid").classList.add("assistant-open");
        this.toggleListening();
      });
    }

    // Toggle assistant panel open/close
    if (this.toggleBtn) {
      this.toggleBtn.addEventListener("click", () => {
        const grid = document.querySelector(".workspace-grid");
        grid.classList.toggle("assistant-open");
        
        // Speak initial welcome if opening assistant first time
        if (grid.classList.contains("assistant-open")) {
          audioSystem.speak("PulseAI is online. How can I assist you with your day?");
        }
      });
    }

    if (this.closeBtn) {
      this.closeBtn.addEventListener("click", () => {
        document.querySelector(".workspace-grid").classList.remove("assistant-open");
        this.stopListening();
      });
    }
  }

  toggleListening() {
    if (!this.recognition) {
      store.triggerToast("Speech recognition is not supported in this browser.");
      return;
    }
    if (this.isListening) {
      this.stopListening();
    } else {
      this.startListening();
    }
  }

  startListening() {
    try {
      this.recognition.start();
    } catch (e) {
      console.error("Failed to start speech recognition", e);
    }
  }

  stopListening() {
    if (this.recognition) {
      try {
        this.recognition.stop();
      } catch (e) {}
    }
  }

  updateListeningUI(isListening) {
    const statusText = this.pane.querySelector(".status-indicator");
    if (isListening) {
      statusText.className = "status-indicator listening";
      statusText.textContent = "Listening...";
      this.voiceWaves.classList.remove("hidden");
      this.micBtn.classList.add("active");
      this.topbarMicBtn.classList.add("active");
    } else {
      statusText.className = "status-indicator online";
      statusText.textContent = "System Online";
      this.voiceWaves.classList.add("hidden");
      this.micBtn.classList.remove("active");
      this.topbarMicBtn.classList.remove("active");
    }
  }

  handleQuerySubmit(query) {
    // 1. Add user query to conversation store
    store.addAssistantMessage("user", query);

    // 2. Parse instruction details using local parsing NLP
    const cleanQuery = query.toLowerCase().trim();
    
    // Command matches
    if (cleanQuery.includes("brief") || cleanQuery.includes("schedule today") || cleanQuery.includes("my day")) {
      this.generateDailyBriefing();
      return;
    }

    if (cleanQuery === "clear completed" || cleanQuery.includes("clear all completed")) {
      store.clearCompleted();
      const reply = "I have cleared all completed tasks from your workspace list.";
      store.addAssistantMessage("ai", reply);
      audioSystem.speak(reply);
      return;
    }

    if (cleanQuery.includes("focus mode") || cleanQuery.includes("focus space") || cleanQuery.includes("pomodoro")) {
      store.setView("focus");
      const reply = "Switching workspace view to your Focus space. Tap play to start Pomodoro concentration.";
      store.addAssistantMessage("ai", reply);
      audioSystem.speak(reply);
      return;
    }

    if (cleanQuery.includes("view kanban") || cleanQuery.includes("kanban board") || cleanQuery.includes("open board")) {
      store.setView("kanban");
      const reply = "Opened your Kanban project pipeline board.";
      store.addAssistantMessage("ai", reply);
      audioSystem.speak(reply);
      return;
    }

    if (cleanQuery.includes("view calendar") || cleanQuery.includes("open calendar")) {
      store.setView("calendar");
      const reply = "Opened your monthly workspace planner calendar.";
      store.addAssistantMessage("ai", reply);
      audioSystem.speak(reply);
      return;
    }

    if (cleanQuery.includes("view dashboard") || cleanQuery.includes("open dashboard")) {
      store.setView("dashboard");
      const reply = "Loading primary workspace analytics dashboard.";
      store.addAssistantMessage("ai", reply);
      audioSystem.speak(reply);
      return;
    }

    if (cleanQuery.includes("view tasks") || cleanQuery.includes("open list") || cleanQuery.includes("view list")) {
      store.setView("list");
      const reply = "Opened task checklist grid view.";
      store.addAssistantMessage("ai", reply);
      audioSystem.speak(reply);
      return;
    }

    // Default action: Schedule a task
    const parsed = parseNaturalLanguageTask(query);
    if (parsed && parsed.text) {
      const task = store.addTask(parsed.text, {
        priority: parsed.priority,
        project: parsed.project,
        dueDate: parsed.dueDate,
        dueTime: parsed.dueTime
      });

      // Construct a premium conversational response
      const dayName = new Date(parsed.dueDate).toLocaleDateString([], { weekday: 'long' });
      const relativeDay = this.getRelativeDayName(parsed.dueDate);

      const responseText = `I have scheduled your task: **"${task.text}"** under the **${task.project}** project. Due ${relativeDay} (${dayName}) at ${this.formatTimeString(task.dueTime)} with **${task.priority}** priority level.`;
      
      store.addAssistantMessage("ai", responseText);
      audioSystem.speak(`Scheduled "${task.text}" for ${relativeDay} at ${this.formatTimeString(task.dueTime)} with ${task.priority} priority.`);
    } else {
      const fallbackText = "I couldn't resolve details from that phrase. Try saying: 'Add task prepare thesis #Personal tomorrow at 2 PM'.";
      store.addAssistantMessage("ai", fallbackText);
      audioSystem.speak(fallbackText);
    }
  }

  generateDailyBriefing() {
    const state = store.state;
    const activeTasks = state.tasks.filter(t => !t.completed);
    const criticalTasks = activeTasks.filter(t => t.priority === "critical" || t.priority === "high");
    
    const todayStr = new Date().toISOString().split("T")[0];
    const tasksDueToday = activeTasks.filter(t => t.dueDate === todayStr);

    let briefingText = "";
    let spokenBrief = "";
    
    if (activeTasks.length === 0) {
      briefingText = "Your schedule is currently completely clear! Excellent job. Let me know if you would like to map out new projects.";
      spokenBrief = "Your schedule is completely clear! Excellent work.";
    } else {
      briefingText = `Here is your dynamic workspace briefing:
- You have **${activeTasks.length} active tasks** total.
- **${tasksDueToday.length} tasks** are scheduled due today.
- **${criticalTasks.length} tasks** are high/critical priority targets.
${criticalTasks.length > 3 ? "\n*Notice*: You have multiple critical items pending. I advise using the **Focus Space** with synthesized noise beats to block out distractions and tackle these first." : ""}`;
      
      spokenBrief = `You have ${activeTasks.length} active tasks, with ${tasksDueToday.length} due today, and ${criticalTasks.length} high priority items pending. ${criticalTasks.length > 3 ? "Your schedule has high density. I suggest starting a focus session to maintain progress." : "Your workload looks manageable."}`;
    }

    const briefingData = {
      activeCount: activeTasks.length,
      dueTodayCount: tasksDueToday.length,
      criticalCount: criticalTasks.length,
      focusCount: state.pomodoro.focusCount
    };

    store.addAssistantMessage("ai", briefingText, briefingData);
    audioSystem.speak(spokenBrief);
  }

  getRelativeDayName(dateStr) {
    const today = new Date().toISOString().split("T")[0];
    const tomorrowDate = new Date();
    tomorrowDate.setDate(tomorrowDate.getDate() + 1);
    const tomorrow = tomorrowDate.toISOString().split("T")[0];

    if (dateStr === today) return "today";
    if (dateStr === tomorrow) return "tomorrow";
    return `on ${dateStr}`;
  }

  formatTimeString(timeStr) {
    if (!timeStr) return "12:00 PM";
    const [h, m] = timeStr.split(":");
    const hours = parseInt(h, 10);
    const ampm = hours >= 12 ? "PM" : "AM";
    const formattedHours = hours % 12 || 12;
    return `${formattedHours}:${m} ${ampm}`;
  }

  render(state) {
    if (!this.pane || !this.messagesContainer) return;

    // Check panel toggled class in grid container
    const isPaneOpen = document.querySelector(".workspace-grid").classList.contains("assistant-open");
    this.toggleBtn.classList.toggle("active", isPaneOpen);

    this.messagesContainer.innerHTML = "";
    
    state.assistantMessages.forEach((msg) => {
      const bubble = document.createElement("div");
      bubble.className = `chat-bubble ${msg.sender}`;
      
      // format text nicely, supports markdown bold tags
      const formattedText = msg.text.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
      bubble.innerHTML = `<p>${formattedText.replace(/\n/g, "<br/>")}</p>`;

      // If this contains a dynamic briefing card, render structured table details
      if (msg.briefingData) {
        const card = document.createElement("div");
        card.className = "chat-briefing-card";
        card.innerHTML = `
          <div class="chat-briefing-item">
            <span>Active Tasks</span>
            <span class="badge badge-project">${msg.briefingData.activeCount}</span>
          </div>
          <div class="chat-briefing-item">
            <span>Due Today</span>
            <span class="badge ${msg.briefingData.dueTodayCount > 0 ? 'badge-date overdue' : 'badge-project'}">${msg.briefingData.dueTodayCount}</span>
          </div>
          <div class="chat-briefing-item">
            <span>High/Critical Prio</span>
            <span class="badge prio-critical" style="color:var(--danger);background:var(--danger-light);">${msg.briefingData.criticalCount}</span>
          </div>
          <div class="chat-briefing-item">
            <span>Focus Beats Done</span>
            <span class="badge badge-priority prio-low">${msg.briefingData.focusCount}</span>
          </div>
        `;
        bubble.appendChild(card);
      }

      bubble.innerHTML += `<span class="chat-bubble-time">${msg.time}</span>`;
      this.messagesContainer.appendChild(bubble);
    });

    // Auto scroll chat to bottom
    this.messagesContainer.scrollTop = this.messagesContainer.scrollHeight;
  }
}

export const assistant = new PulseAssistant();
