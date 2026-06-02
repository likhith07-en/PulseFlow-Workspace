/* ==========================================================================
   PULSEFLOW PLANNER CALENDAR VIEW COMPONENT
   ========================================================================== */

import { store } from "../store.js";

// Keep track of calendar focus dates inside local module closure
let currentCalendarYear = new Date().getFullYear();
let currentCalendarMonth = new Date().getMonth(); // 0-indexed

export function renderCalendarView(container, state) {
  container.innerHTML = "";

  // Compile month names and weekday tags
  const monthNames = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];
  const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  // Calculate layout calculations for rendering grid cells
  const firstDayIndex = new Date(currentCalendarYear, currentCalendarMonth, 1).getDay();
  const lastDay = new Date(currentCalendarYear, currentCalendarMonth + 1, 0).getDate();
  const prevLastDay = new Date(currentCalendarYear, currentCalendarMonth, 0).getDate();
  
  // Calculate total grid items (needs to fit 35 or 42 cells depending on layout padding)
  const totalCells = firstDayIndex + lastDay > 35 ? 42 : 35;

  // Filter tasks belonging to current active project
  let tasks = [...state.tasks];
  if (state.activeProjectFilter !== "all") {
    tasks = tasks.filter(t => t.project === state.activeProjectFilter);
  }

  // 1. Calendar View Layout Wrap
  const calWrap = document.createElement("div");
  calWrap.className = "calendar-view-wrap glass-card";
  calWrap.style.flex = "1";

  // Navigation and header controls
  const header = document.createElement("div");
  header.className = "calendar-header";
  header.innerHTML = `
    <div class="calendar-title">${monthNames[currentCalendarMonth]} ${currentCalendarYear}</div>
    <div class="calendar-nav">
      <button id="cal-prev" class="action-btn-secondary" style="padding:0.4rem 0.75rem;border-radius:var(--radius-md);" aria-label="Previous month" type="button">
        <svg style="width:16px;height:16px;" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="15 18 9 12 15 6"/></svg>
      </button>
      <button id="cal-today" class="action-btn-secondary" style="padding:0.4rem 1rem;border-radius:var(--radius-md);" type="button">Today</button>
      <button id="cal-next" class="action-btn-secondary" style="padding:0.4rem 0.75rem;border-radius:var(--radius-md);" aria-label="Next month" type="button">
        <svg style="width:16px;height:16px;" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="9 18 15 12 9 6"/></svg>
      </button>
    </div>
  `;

  // Bind navigations clicks
  header.querySelector("#cal-prev").addEventListener("click", () => {
    currentCalendarMonth--;
    if (currentCalendarMonth < 0) {
      currentCalendarMonth = 11;
      currentCalendarYear--;
    }
    store.notify();
  });

  header.querySelector("#cal-next").addEventListener("click", () => {
    currentCalendarMonth++;
    if (currentCalendarMonth > 11) {
      currentCalendarMonth = 0;
      currentCalendarYear++;
    }
    store.notify();
  });

  header.querySelector("#cal-today").addEventListener("click", () => {
    currentCalendarYear = new Date().getFullYear();
    currentCalendarMonth = new Date().getMonth();
    store.notify();
  });

  calWrap.appendChild(header);

  // 2. Weekday Header Indicators
  const weekdayRow = document.createElement("div");
  weekdayRow.className = "calendar-grid-header";
  weekdayRow.innerHTML = weekdays.map(day => `<div>${day}</div>`).join("");
  calWrap.appendChild(weekdayRow);

  // 3. Grid Cells list
  const daysGrid = document.createElement("div");
  daysGrid.className = "calendar-grid-days";

  const todayStr = new Date().toISOString().split("T")[0];

  // Draw day cells sequentially
  for (let i = 0; i < totalCells; i++) {
    const cell = document.createElement("div");
    let dayNum = 0;
    let isOtherMonth = false;
    let targetYear = currentCalendarYear;
    let targetMonth = currentCalendarMonth;

    if (i < firstDayIndex) {
      // Previous Month padding
      dayNum = prevLastDay - firstDayIndex + i + 1;
      cell.className = "calendar-day-cell other-month";
      isOtherMonth = true;
      targetMonth--;
      if (targetMonth < 0) {
        targetMonth = 11;
        targetYear--;
      }
    } else if (i >= firstDayIndex + lastDay) {
      // Next Month padding
      dayNum = i - (firstDayIndex + lastDay) + 1;
      cell.className = "calendar-day-cell other-month";
      isOtherMonth = true;
      targetMonth++;
      if (targetMonth > 11) {
        targetMonth = 0;
        targetYear++;
      }
    } else {
      // Active Current Month Days
      dayNum = i - firstDayIndex + 1;
      cell.className = "calendar-day-cell";
    }

    // Construct padded day string (e.g. 2026-06-02)
    const paddedMonth = String(targetMonth + 1).padStart(2, "0");
    const paddedDay = String(dayNum).padStart(2, "0");
    const cellDateStr = `${targetYear}-${paddedMonth}-${paddedDay}`;

    cell.dataset.date = cellDateStr;

    // Check if cell matches "Today" date
    if (cellDateStr === todayStr && !isOtherMonth) {
      cell.classList.add("today");
    }

    // Append Day Number Label
    cell.innerHTML = `<span class="calendar-day-number">${dayNum}</span><div class="calendar-day-tasks"></div>`;

    // Filter tasks due on this date cell
    const cellTasks = tasks.filter(t => t.dueDate === cellDateStr);
    const taskContainer = cell.querySelector(".calendar-day-tasks");

    cellTasks.forEach(task => {
      const taskTag = document.createElement("span");
      taskTag.className = `calendar-task-tag ${task.completed ? 'completed' : ''}`;
      taskTag.title = `${task.text} (${task.priority} prio)`;
      taskTag.textContent = task.text;

      // Color coding priority lines left-border
      taskTag.style.borderLeft = `3px solid var(--prio-color)`;
      taskTag.classList.add(`prio-${task.priority}`);

      // Click task tag to inspect it
      taskTag.addEventListener("click", (e) => {
        e.stopPropagation(); // prevent triggering parent cell double clicks
        store.selectTask(task.id);
      });

      taskContainer.appendChild(taskTag);
    });

    // DOUBLE CLICK CELL: Quick add task shortcut pre-scheduled on this date!
    cell.addEventListener("dblclick", () => {
      const textVal = prompt(`Create a new task scheduled for ${cellDateStr}:`);
      if (textVal && textVal.trim()) {
        store.addTask(textVal, {
          dueDate: cellDateStr,
          project: state.activeProjectFilter !== "all" ? state.activeProjectFilter : "General"
        });
      }
    });

    daysGrid.appendChild(cell);
  }

  calWrap.appendChild(daysGrid);
  container.appendChild(calWrap);
}
