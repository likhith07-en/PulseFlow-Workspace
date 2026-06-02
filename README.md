# PulseFlow Workspace - AI-Powered Personal Assistant & Focus Hub

A production-grade, highly structured, offline-first personal assistant workspace and productivity dashboard built entirely in **pure modular Vanilla JavaScript (ES6+)**. 

This project operates with **zero framework dependencies**, showcasing deep computer science mastery, modular state patterns (MVC/PubSub), and native browser-level hardware APIs.

---

## 🌟 Core Engineering Highlights

### 1. Conversational Speech Core (Web Speech API)
- **Speech-to-Text (Voice Commands)**: Integrates native browser voice recognition (`webkitSpeechRecognition`). Clicking the mic toggle triggers a pulsing sound waveform, allowing hands-free task additions and viewport navigation via voice.
- **Text-to-Speech (Vocal Feedback)**: Integrates `window.speechSynthesis` to read out spoken assistant replies and dynamic daily briefings at a natural pace (rate: `1.05`, pitch: `0.95`).
- **Deterministic Regex NLP Parser**: Parses raw English sentences to isolate dates (*"today"*, *"tomorrow"*, relative weekdays like *"next Tuesday"*, or absolute notations like *"June 15th"*), times (*"at 3 PM"*, *"by 17:30"*), priorities (*"!critical"*, *"!high"*), and project hashtags (*"#Work"*, *"#Personal"*), resolving them into structured fields while extracting clean task titles.

### 2. Ambient Focus Sound Synthesizers (Web Audio API)
Generates real-time soothing audio environments directly in-browser using core low-level oscillator math, eliminating the need for heavy audio files:
- **Binaural Alpha Waves (10Hz)**: Spawns dual sine oscillators at 150Hz (Left Ear) and 160Hz (Right Ear) mapped via stereo panners. The resulting 10Hz differential Alpha wave physically entrains the brain to induce concentration.
- **Pink-Noise Rain**: Generates pink-noise audio buffers layered with rapid, randomized envelope grain gains, simulating soft falling raindrops hitting panes.
- **Brownian Deep Noise**: Synthesizes a warm, low-passed noise hum to isolate distracting background frequencies.

### 3. Modular Architecture (Reactive PubSub Store)
- Built using a classic unidirectional state container (`src/store.js`) implementing the **Publisher-Subscriber** pattern. 
- State notifications trigger standard component rendering loops automatically on data mutations.
- Manages complete task models, Pomodoro timers, category project scopes, and toast notification queues with automatic version-controlled persistence to `localStorage`.

### 4. Dynamic Interactive Views
- **SVG Analytics Dashboard**: Programmatically compiles animated, responsive vector SVGs on the fly:
  * *Circular Gauge*: Renders math-drawn rings based on active completion ratios using `stroke-dashoffset`.
  * *Completions Velocity (7-Day Line/Area Chart)*: Plots cumulative trend grids with high-quality visual gradients.
  * *Priority Backlog*: Tracks priority density across Low, Medium, High, and Critical items.
- **Native Kanban Board**: Organizes status columns using native HTML5 drag-and-drop APIs (`dragstart`, `dragover`, `drop`, `dragleave`). Features fluid card tilts and hover landing highlights.
- **Planner Calendar View**: Renders a dynamic monthly grid mapping due task tags. Double-clicking any cell launches a scheduling quick-add modal pre-filled for that date.
- **Focus Pomodoro Timer**: Couples countdown indicators with mode selections (Focus, Short Break, Long Break) and sound controls.

---

## 📂 Project Structure

```
d:\Projects\todolist/
├── index.html                  # Main viewport grid shell and dialog anchors
├── styles.css                  # Design system, 4 premium themes, and animation keyframes
├── .gitignore                  # Filter logs, node_modules, and editor caches
├── README.md                   # System documentation
└── src/
    ├── store.js                # PubSub state manager (Single source of truth)
    ├── app.js                  # App coordinator, theme binders, and navigations
    ├── components/
    │   ├── list.js             # Checklist view (Sorting, filters, and NLP)
    │   ├── kanban.js           # Kanban pipeline Board (HTML5 Drag & Drop)
    │   ├── calendar.js         # Month grid planner calendar
    │   ├── analytics.js        # Programmatic SVG statistics and metrics cards
    │   ├── timer.js            # Focus Pomodoro dials and countdown loops
    │   └── drawer.js           # Task detail drawer forms and checklists
    └── utils/
        ├── nlp.js              # Tokenizer regex parser for natural dates & tags
        └── audio.js            # Ambient sound synthesizers & spoken vocal coordinators
```

---

## ⚙️ Quick Start

To launch and test the workspace locally, serve the static root folder using any lightweight web server:

### Option A: Node.js (Recommended)
Serve the directory instantly using `npx`:
```bash
npx http-server -p 8080
```
Open your browser and visit: **`http://localhost:8080`**

### Option B: Python 3
If you have Python installed, use the built-in HTTP server:
```bash
python -m http.server 8080
```
Open your browser and visit: **`http://localhost:8080`**

---

## ⌨️ Keyboard Shortcuts

Access professional productivity shortcuts at any time from the dashboard:

| Keystroke | Operational Action |
| :--- | :--- |
| `/` *(Slash)* | Focuses the global workspace search box |
| `Alt + N` | Opens prompt to quick add new task (fully parses natural language) |
| `Alt + A` | Toggles the sliding PulseAI Voice Assistant panel |
| `Alt + C` | Toggles Pomodoro timer Start/Pause |
| `Alt + D` | Opens Analytics Dashboard View |
| `Alt + K` | Opens Kanban board View |
| `Alt + L` | Opens Task List Grid View |

---

## 🎨 Creative Custom Themes
Toggle between four hand-curated variables profiles at the bottom of the sidebar:
- 🌌 **Obsidian Dark (Default)**: Deep charcoal background, glowing teal accents.
- 🐚 **Light Minimalist**: Warm cream paper background, muted forest sage green accents.
- ⚡ **Cyberpunk Neon**: Dark violet depths, screaming hot pink and cyan glow lines.
- 🌲 **Forest Healing**: Rich dark pine background, soft mint and warm gold accents.
