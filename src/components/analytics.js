/* ==========================================================================
   PULSEFLOW PROGRAMMATIC SVG ANALYTICS COMPONENT
   ========================================================================== */

import { store } from "../store.js";

export function renderAnalyticsView(container, state) {
  container.innerHTML = "";

  // Compile calculations
  const totalTasks = state.tasks.length;
  const completedTasks = state.tasks.filter(t => t.completed).length;
  const activeTasks = totalTasks - completedTasks;
  const percentComplete = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  // Priority calculations
  const prioCounts = { low: 0, medium: 0, high: 0, critical: 0 };
  state.tasks.forEach(t => {
    if (!t.completed && prioCounts[t.priority] !== undefined) {
      prioCounts[t.priority]++;
    }
  });

  // Create grid grid dashboard
  const analyticsGrid = document.createElement("div");
  analyticsGrid.className = "dashboard-view";

  // ------------------------------------------------------------------------
  // Widget 1: Numeric Overview Cards (Row spans 4 cols)
  // ------------------------------------------------------------------------
  const statsRow = document.createElement("div");
  statsRow.className = "span-all";
  statsRow.style.display = "grid";
  statsRow.style.gridTemplateColumns = "repeat(auto-fit, minmax(200px, 1fr))";
  statsRow.style.gap = "1.5rem";
  statsRow.innerHTML = `
    <!-- Total Active -->
    <div class="glass-card stat-card">
      <div class="stat-info">
        <h4>Active Targets</h4>
        <span class="stat-val">${activeTasks}</span>
      </div>
      <div class="stat-icon-wrap" style="color:var(--accent-secondary);background:rgba(248,157,85,0.1);">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>
        </svg>
      </div>
    </div>

    <!-- Completed Tasks -->
    <div class="glass-card stat-card">
      <div class="stat-info">
        <h4>Completed Tasks</h4>
        <span class="stat-val">${completedTasks}</span>
      </div>
      <div class="stat-icon-wrap">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>
        </svg>
      </div>
    </div>

    <!-- Completion Rate -->
    <div class="glass-card stat-card">
      <div class="stat-info">
        <h4>Efficiency Score</h4>
        <span class="stat-val">${percentComplete}%</span>
      </div>
      <div class="stat-icon-wrap" style="color:#8b5cf6;background:rgba(139,92,246,0.1);">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
        </svg>
      </div>
    </div>

    <!-- Pomodoro Count -->
    <div class="glass-card stat-card">
      <div class="stat-info">
        <h4>Focus Sessions</h4>
        <span class="stat-val">${state.pomodoro.focusCount}</span>
      </div>
      <div class="stat-icon-wrap" style="color:var(--danger);background:var(--danger-light);">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/>
        </svg>
      </div>
    </div>
  `;
  analyticsGrid.appendChild(statsRow);

  // ------------------------------------------------------------------------
  // Widget 2: Completion Ring Gauge SVG (Span 1 Column)
  // ------------------------------------------------------------------------
  const gaugeCard = document.createElement("div");
  gaugeCard.className = "glass-card span-1";
  gaugeCard.innerHTML = `
    <h3 style="font-size:0.95rem;font-weight:700;margin-bottom:1rem;">Task Completion</h3>
    <div class="analytics-chart-container">
      <svg class="chart-svg-wrap" viewBox="0 0 100 100">
        <!-- Background track -->
        <circle cx="50" cy="50" r="40" stroke="var(--border)" stroke-width="6" fill="transparent" />
        <!-- Glowing gradient foreground -->
        <circle cx="50" cy="50" r="40" 
          stroke="var(--accent)" 
          stroke-width="7" 
          stroke-linecap="round"
          stroke-dasharray="251.2" 
          stroke-dashoffset="${251.2 - (251.2 * percentComplete) / 100}" 
          fill="transparent" 
          style="filter: drop-shadow(0 0 4px var(--shadow-glow)); transition: stroke-dashoffset 0.8s cubic-bezier(0.25, 0.8, 0.25, 1);"
        />
        <!-- Inner text counts -->
        <text x="50" y="47" text-anchor="middle" font-weight="800" font-size="14" fill="var(--text)" font-family="var(--font-sans)">${percentComplete}%</text>
        <text x="50" y="60" text-anchor="middle" font-weight="600" font-size="6.5" fill="var(--text-muted)">${completedTasks}/${totalTasks} DONE</text>
      </svg>
    </div>
  `;
  analyticsGrid.appendChild(gaugeCard);

  // ------------------------------------------------------------------------
  // Widget 3: Weekly completions Line/Area SVG Chart (Span 3 Columns)
  // ------------------------------------------------------------------------
  const lineChartCard = document.createElement("div");
  lineChartCard.className = "glass-card span-3";
  
  // Calculate completion counts over past 7 days
  const weeklyData = this.calculateWeeklyCompletionStats(state.tasks);
  
  // Convert numeric trends to SVG Points coordinates
  const maxCompletions = Math.max(...weeklyData.map(d => d.count), 3); // cap scaling denominator at minimum 3
  const pointsStr = weeklyData.map((d, index) => {
    const x = 12 + index * 13.5; // map 7 points across width
    const y = 82 - (d.count / maxCompletions) * 60; // scale y within height bounds
    return `${x},${y}`;
  }).join(" ");

  // Formulate enclosing grid points for a colored gradient Area area fill
  const areaPoints = `12,82 ${pointsStr} 93,82`;

  lineChartCard.innerHTML = `
    <h3 style="font-size:0.95rem;font-weight:700;margin-bottom:1rem;">Completions Velocity (Past 7 Days)</h3>
    <div class="analytics-chart-container">
      <svg class="chart-svg-wrap" viewBox="0 0 100 100" preserveAspectRatio="none">
        <defs>
          <linearGradient id="area-grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="var(--accent)" stop-opacity="0.35"/>
            <stop offset="100%" stop-color="var(--accent)" stop-opacity="0.0"/>
          </linearGradient>
        </defs>

        <!-- Grid Lines -->
        <line x1="12" y1="22" x2="93" y2="22" stroke="var(--border)" stroke-width="0.3" stroke-dasharray="2,2"/>
        <line x1="12" y1="52" x2="93" y2="52" stroke="var(--border)" stroke-width="0.3" stroke-dasharray="2,2"/>
        <line x1="12" y1="82" x2="93" y2="82" stroke="var(--border)" stroke-width="0.5"/>

        <!-- Area Area Gradient -->
        <polygon points="${areaPoints}" fill="url(#area-grad)" style="transition: all 0.5s ease;" />

        <!-- Line graph -->
        <polyline points="${pointsStr}" fill="none" stroke="var(--accent)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="filter: drop-shadow(0 2px 4px var(--shadow-glow));" />

        <!-- Anchor points dots -->
        ${weeklyData.map((d, index) => {
          const x = 12 + index * 13.5;
          const y = 82 - (d.count / maxCompletions) * 60;
          return `<circle cx="${x}" cy="${y}" r="2" fill="var(--surface)" stroke="var(--accent)" stroke-width="1" />`;
        }).join("")}

        <!-- X-axis Labels -->
        ${weeklyData.map((d, index) => {
          const x = 12 + index * 13.5;
          return `<text x="${x}" y="92" text-anchor="middle" font-size="4.5" fill="var(--text-muted)" font-weight="600" font-family="var(--font-sans)">${d.dayLabel}</text>`;
        }).join("")}
      </svg>
    </div>
  `;
  analyticsGrid.appendChild(lineChartCard);

  // ------------------------------------------------------------------------
  // Widget 4: Priority Breakdown (Span 2 Columns)
  // ------------------------------------------------------------------------
  const prioCard = document.createElement("div");
  prioCard.className = "glass-card span-2";
  
  // Calculate relative priority rates
  const maxPrioCount = Math.max(...Object.values(prioCounts), 1);
  
  prioCard.innerHTML = `
    <h3 style="font-size:0.95rem;font-weight:700;margin-bottom:1rem;">Priority Backlog Density</h3>
    <div style="display:flex;flex-direction:column;gap:1.1rem;flex:1;justify-content:center;">
      <!-- Critical -->
      <div style="display:flex;flex-direction:column;gap:0.35rem;">
        <div style="display:flex;justify-content:between;align-items:center;font-size:0.85rem;font-weight:600;">
          <span style="color:var(--danger)">Critical Priority</span>
          <span style="margin-left:auto;background:var(--danger-light);color:var(--danger);padding:0.05rem 0.4rem;border-radius:4px;font-size:0.75rem;">${prioCounts.critical} tasks</span>
        </div>
        <div style="height:8px;background:var(--border);border-radius:99px;overflow:hidden;">
          <div style="height:100%;background:var(--danger);width:${(prioCounts.critical / maxPrioCount) * 100}%;border-radius:99px;transition:width 0.5s ease;"></div>
        </div>
      </div>

      <!-- High -->
      <div style="display:flex;flex-direction:column;gap:0.35rem;">
        <div style="display:flex;justify-content:between;align-items:center;font-size:0.85rem;font-weight:600;">
          <span style="color:#f59e0b">High Priority</span>
          <span style="margin-left:auto;background:rgba(245,158,11,0.1);color:#f59e0b;padding:0.05rem 0.4rem;border-radius:4px;font-size:0.75rem;">${prioCounts.high} tasks</span>
        </div>
        <div style="height:8px;background:var(--border);border-radius:99px;overflow:hidden;">
          <div style="height:100%;background:#f59e0b;width:${(prioCounts.high / maxPrioCount) * 100}%;border-radius:99px;transition:width 0.5s ease;"></div>
        </div>
      </div>

      <!-- Medium -->
      <div style="display:flex;flex-direction:column;gap:0.35rem;">
        <div style="display:flex;justify-content:between;align-items:center;font-size:0.85rem;font-weight:600;">
          <span style="color:#3b82f6">Medium Priority</span>
          <span style="margin-left:auto;background:rgba(59,130,246,0.1);color:#3b82f6;padding:0.05rem 0.4rem;border-radius:4px;font-size:0.75rem;">${prioCounts.medium} tasks</span>
        </div>
        <div style="height:8px;background:var(--border);border-radius:99px;overflow:hidden;">
          <div style="height:100%;background:#3b82f6;width:${(prioCounts.medium / maxPrioCount) * 100}%;border-radius:99px;transition:width 0.5s ease;"></div>
        </div>
      </div>

      <!-- Low -->
      <div style="display:flex;flex-direction:column;gap:0.35rem;">
        <div style="display:flex;justify-content:between;align-items:center;font-size:0.85rem;font-weight:600;">
          <span style="color:#10b981">Low Priority</span>
          <span style="margin-left:auto;background:rgba(16,185,129,0.1);color:#10b981;padding:0.05rem 0.4rem;border-radius:4px;font-size:0.75rem;">${prioCounts.low} tasks</span>
        </div>
        <div style="height:8px;background:var(--border);border-radius:99px;overflow:hidden;">
          <div style="height:100%;background:#10b981;width:${(prioCounts.low / maxPrioCount) * 100}%;border-radius:99px;transition:width 0.5s ease;"></div>
        </div>
      </div>
    </div>
  `;
  analyticsGrid.appendChild(prioCard);

  // ------------------------------------------------------------------------
  // Widget 5: Focus session statistics (Span 2 Columns)
  // ------------------------------------------------------------------------
  const focusCard = document.createElement("div");
  focusCard.className = "glass-card span-2";
  focusCard.innerHTML = `
    <h3 style="font-size:0.95rem;font-weight:700;margin-bottom:1rem;">Focus Capacity</h3>
    <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;flex:1;text-align:center;gap:0.5rem;padding:0.5rem;">
      <svg style="width:54px;height:54px;color:var(--accent);filter:drop-shadow(0 0 4px var(--shadow-glow));" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
        <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
      </svg>
      <h4 style="font-family:var(--font-serif);font-size:1.3rem;font-weight:700;color:var(--text);margin-top:0.25rem;">Focus Cadence</h4>
      <p style="font-size:0.85rem;color:var(--text-muted);max-width:240px;line-height:1.4;">
        You have recorded <strong>${state.pomodoro.focusCount} Pomodoro beats</strong>. This equates to approximately <strong>${state.pomodoro.focusCount * 25} minutes</strong> of cumulative high-focus work logs.
      </p>
    </div>
  `;
  analyticsGrid.appendChild(focusCard);

  container.appendChild(analyticsGrid);
}

/**
 * Utility to parse task audit trails and build daily completion trends.
 */
export function calculateWeeklyCompletionStats(tasks) {
  const data = [];
  const daysOfWeek = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  for (let i = 6; i >= 0; i--) {
    const targetDate = new Date();
    targetDate.setDate(targetDate.getDate() - i);
    const dateStr = targetDate.toISOString().split("T")[0];
    const dayName = daysOfWeek[targetDate.getDay()];

    // Count tasks completed on this specific calendar date
    let count = 0;
    tasks.forEach(t => {
      if (t.completed && t.history) {
        // Read audit logs matching this day
        const completionLog = t.history.find(h => 
          h.log.includes("Task marked completed.") && 
          h.time.split("T")[0] === dateStr
        );
        if (completionLog) {
          count++;
        }
      }
    });

    data.push({
      dateStr,
      dayLabel: i === 0 ? "Today" : dayName,
      count
    });
  }

  return data;
}
