/* ==========================================================================
   PULSEFLOW POMODORO TIMER & FOCUS SPACE COMPONENT
   ========================================================================== */

import { store } from "../store.js";
import { audioSystem } from "../utils/audio.js";

let timerInterval = null;

export function renderTimerView(container, state) {
  container.innerHTML = "";

  // Make sure to clean up any active intervals on remount to avoid multiple ticks
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
  }

  // If timer is running, resume ticking logic
  if (state.pomodoro.isRunning) {
    startTick(state);
  }

  const focusWrap = document.createElement("div");
  focusWrap.className = "focus-space-wrap";

  // ------------------------------------------------------------------------
  // Section 1: Main Timer countdown ring panel (Left Column)
  // ------------------------------------------------------------------------
  const timerSec = document.createElement("div");
  timerSec.className = "glass-card timer-section";

  // Mode selectors tabs
  const modeVal = state.pomodoro.mode;
  timerSec.innerHTML = `
    <div class="timer-modes" role="tablist" aria-label="Pomodoro intervals modes">
      <button class="tab-btn ${modeVal === 'focus' ? 'active' : ''}" data-mode="focus" role="tab" type="button">Focus Session</button>
      <button class="tab-btn ${modeVal === 'short' ? 'active' : ''}" data-mode="short" role="tab" type="button">Short Break</button>
      <button class="tab-btn ${modeVal === 'long' ? 'active' : ''}" data-mode="long" role="tab" type="button">Long Break</button>
    </div>
  `;

  // Bind modes tabs clicks
  timerSec.querySelectorAll(".tab-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      const mode = btn.dataset.mode;
      let duration = 1500; // 25m focus
      if (mode === "short") duration = 300; // 5m short break
      if (mode === "long") duration = 900; // 15m long break

      // Stop current running state on switch
      if (timerInterval) {
        clearInterval(timerInterval);
        timerInterval = null;
      }

      store.updatePomodoro({
        mode,
        totalDuration: duration,
        timeRemaining: duration,
        isRunning: false
      });
      
      const spokenAlert = `Switched focus space to ${mode === 'focus' ? 'focus interval' : 'break interval'}.`;
      audioSystem.speak(spokenAlert);
    });
  });

  // Calculate circular stroke details
  // Circle radius is 120, circumference = 2 * PI * 120 = 753.98
  const rem = state.pomodoro.timeRemaining;
  const tot = state.pomodoro.totalDuration;
  const dashOffset = 753.98 - (753.98 * rem) / tot;

  const timerCircle = document.createElement("div");
  timerCircle.className = "timer-circle-wrap";
  timerCircle.innerHTML = `
    <svg class="timer-svg" viewBox="0 0 280 280">
      <!-- Background grey track ring -->
      <circle cx="140" cy="140" r="120" class="timer-ring-bg" />
      <!-- Animated foreground indicator -->
      <circle cx="140" cy="140" r="120" class="timer-ring-progress" 
        stroke-dasharray="753.98" 
        stroke-dashoffset="${dashOffset}"
        style="filter: drop-shadow(0 0 4px var(--shadow-glow));"
      />
    </svg>
    <div class="timer-digit-display">
      <div class="timer-digits">${formatTimeDigits(rem)}</div>
      <span class="timer-label">${modeVal === 'focus' ? 'FOCUSING' : 'ON BREAK'}</span>
    </div>
  `;
  timerSec.appendChild(timerCircle);

  // Play Pause controls rows
  const controlsRow = document.createElement("div");
  controlsRow.className = "timer-controls-row";
  controlsRow.innerHTML = `
    <!-- Reset Button -->
    <button id="timer-reset" class="action-btn-secondary" style="border-radius:50%;width:44px;height:44px;" aria-label="Reset timer" type="button">
      <svg style="width:18px;height:18px;" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67"/>
      </svg>
    </button>

    <!-- Play/Pause Button -->
    <button id="timer-toggle-play" class="action-btn-primary" style="width:120px;height:44px;font-size:0.95rem;justify-content:center;gap:0.5rem;" type="button">
      ${state.pomodoro.isRunning ? `
        <svg style="width:16px;height:16px;" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>
        Pause
      ` : `
        <svg style="width:16px;height:16px;" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"/></svg>
        Focus
      `}
    </button>
  `;

  // Play/Pause button click
  controlsRow.querySelector("#timer-toggle-play").addEventListener("click", () => {
    const isNowRunning = !state.pomodoro.isRunning;
    
    if (isNowRunning) {
      startTick(state);
      audioSystem.speak(modeVal === 'focus' ? "Focus session started. Let's begin." : "Break started. Sit back and rest.");
    } else {
      if (timerInterval) {
        clearInterval(timerInterval);
        timerInterval = null;
      }
      audioSystem.speak("Timer paused.");
    }

    store.updatePomodoro({ isRunning: isNowRunning });
  });

  // Reset button click
  controlsRow.querySelector("#timer-reset").addEventListener("click", () => {
    if (timerInterval) {
      clearInterval(timerInterval);
      timerInterval = null;
    }
    
    let defaultDuration = 1500;
    if (modeVal === "short") defaultDuration = 300;
    if (modeVal === "long") defaultDuration = 900;

    store.updatePomodoro({
      timeRemaining: defaultDuration,
      isRunning: false
    });
    audioSystem.speak("Timer reset.");
  });

  timerSec.appendChild(controlsRow);
  focusWrap.appendChild(timerSec);

  // ------------------------------------------------------------------------
  // Section 2: Synthesized Ambient Audio Toggles Panel (Right Column)
  // ------------------------------------------------------------------------
  const audioSec = document.createElement("div");
  audioSec.className = "glass-card sound-control-panel";
  audioSec.innerHTML = `
    <h3 style="font-size:0.95rem;font-weight:700;">Ambient Focus Audio</h3>
    <p style="font-size:0.8rem;color:var(--text-muted);line-height:1.4;margin-bottom:0.25rem;">
      Toggle synthesized white noise, rain, or binaural frequencies rendered programmatically by your browser.
    </p>

    <!-- Binaural Beats -->
    <div class="sound-toggle-card">
      <div class="sound-card-info">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M3 18v-6a9 9 0 0 1 18 0v6M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3M3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3"/>
        </svg>
        <span class="sound-title">Binaural Alpha (10Hz)</span>
      </div>
      <label class="switch-wrap" aria-label="Toggle Binaural Alpha sound">
        <input type="checkbox" id="beat-sound-check" ${audioSystem.nodes.binauralLeft ? 'checked' : ''} />
        <span class="switch-slider"></span>
      </label>
    </div>

    <!-- Rain hum -->
    <div class="sound-toggle-card">
      <div class="sound-card-info">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M20 17.58A5 5 0 0 0 18 8h-1.26A8 8 0 1 0 4 16.25M8 20v2M12 20v2M16 20v2"/>
        </svg>
        <span class="sound-title">Soothing Splashing Rain</span>
      </div>
      <label class="switch-wrap" aria-label="Toggle Rain sound">
        <input type="checkbox" id="rain-sound-check" ${audioSystem.nodes.rain ? 'checked' : ''} />
        <span class="switch-slider"></span>
      </label>
    </div>

    <!-- Brownian Focus noise -->
    <div class="sound-toggle-card">
      <div class="sound-card-info">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M12 2v20M17 5v14M22 9v6M7 8v8M2 10v4"/>
        </svg>
        <span class="sound-title">Brownian Deep Noise</span>
      </div>
      <label class="switch-wrap" aria-label="Toggle Brownian sound">
        <input type="checkbox" id="brown-sound-check" ${audioSystem.nodes.whiteNoise ? 'checked' : ''} />
        <span class="switch-slider"></span>
      </label>
    </div>
  `;

  // Bind sound switches triggers ensuring mutal exclusivity (one plays at a time)
  const beatCheck = audioSec.querySelector("#beat-sound-check");
  const rainCheck = audioSec.querySelector("#rain-sound-check");
  const brownCheck = audioSec.querySelector("#brown-sound-check");

  beatCheck.addEventListener("change", (e) => {
    if (e.target.checked) {
      audioSystem.startBinauralBeats();
      rainCheck.checked = false;
      brownCheck.checked = false;
    } else {
      audioSystem.stopAllAmbient();
    }
  });

  rainCheck.addEventListener("change", (e) => {
    if (e.target.checked) {
      audioSystem.startRain();
      beatCheck.checked = false;
      brownCheck.checked = false;
    } else {
      audioSystem.stopAllAmbient();
    }
  });

  brownCheck.addEventListener("change", (e) => {
    if (e.target.checked) {
      audioSystem.startBrownNoise();
      beatCheck.checked = false;
      rainCheck.checked = false;
    } else {
      audioSystem.stopAllAmbient();
    }
  });

  focusWrap.appendChild(audioSec);
  container.appendChild(focusWrap);
}

/**
 * Countdown Ticker interval generator
 */
function startTick(state) {
  if (timerInterval) return;

  timerInterval = setInterval(() => {
    const currentVal = store.state.pomodoro.timeRemaining;
    if (currentVal > 1) {
      store.updatePomodoro({ timeRemaining: currentVal - 1 });
    } else {
      // Countdown fully hit 0!
      clearInterval(timerInterval);
      timerInterval = null;

      const finishedMode = store.state.pomodoro.mode;
      
      if (finishedMode === "focus") {
        const nextFocusCount = store.state.pomodoro.focusCount + 1;
        store.updatePomodoro({
          focusCount: nextFocusCount,
          timeRemaining: 300, // auto switch to 5m short break
          mode: "short",
          isRunning: false
        });
        
        // Log focus message in state logs
        store.addAssistantMessage("ai", `Congratulations! You have completed a high-concentration focus session. I've recorded Pomodoro number **${nextFocusCount}** in your metrics. Rest for a short break.`);
        audioSystem.speak("Focus session completed. Outstanding work. I suggest taking a short break.");
      } else {
        // Break completed
        store.updatePomodoro({
          timeRemaining: 1500, // auto switch back to 25m focus
          mode: "focus",
          isRunning: false
        });
        
        store.addAssistantMessage("ai", "Break interval ended. Let's start a new focus session.");
        audioSystem.speak("Break interval ended. Ready to begin your next focus block?");
      }
    }
  }, 1000);
}

/**
 * MM:SS Formatter
 */
function formatTimeDigits(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}
