# CLAUDE.md — Project AURA
**Ambient Unified Realtime Assistant | Desktop HUD System**
Hiraya Digital | Rajesh | February 2026

---

## Vision
A persistent, transparent, always-on-top Windows desktop HUD overlay — Jarvis-meets-productivity. Displays real-time Gmail, Google Calendar, recent files, project statuses, and system metrics through a sci-fi glassmorphism interface. Built to eliminate context-switching for a Senior Full-Stack Developer managing 26+ clients.

---

## Tech Stack
| Layer | Technology |
|---|---|
| Desktop Runtime | Tauri 2.x (Rust backend, WRY WebView) |
| Frontend | React 19 + TypeScript (strict) |
| 3D Engine | Three.js + React Three Fiber (@react-three/fiber) |
| Animations | GSAP 3 |
| State | Zustand 4 |
| Styling | Tailwind CSS 4 + CSS custom properties |
| Build | Vite 6 |
| Storage | SQLite via tauri-plugin-sql |
| APIs | Google Workspace (Gmail + Calendar), OpenWeatherMap |
| Backend | Rust (sysinfo, reqwest, windows-rs) |

---

## Prerequisites
- **Rust**: Install from https://rustup.rs (stable toolchain)
- **Node.js**: v20+ (use nvm or fnm)
- **Windows SDK**: Required for windows-rs (Win32 APIs) — install via Visual Studio Build Tools
- **Tauri CLI**: `cargo install tauri-cli --version "^2.0"`
- **Git**: configured with GitHub remote `https://github.com/Promotix21/desktop-hud`

---

## Dev Commands
```bash
# Install frontend dependencies
npm install

# Start development (opens transparent HUD window)
npm run tauri dev

# Build production MSI + NSIS installer
npm run tauri build

# Check Rust compilation only (faster than full build)
cd src-tauri && cargo check

# Lint Rust
cd src-tauri && cargo clippy

# Type-check TypeScript
npx tsc --noEmit
```

---

## Project Architecture
```
┌─────────────────────────────────────────────────────┐
│         PRESENTATION LAYER (React 19 + Three.js)      │
│  HUDShell → [GmailPanel] [CalendarPanel]             │
│             [RecentFilesPanel] [ProjectStatusPanel]   │
│             [TopBar] [StatusBar]                      │
│  AuraScene → [ParticleField] [WireframeGeometry]     │
│  Zustand stores ← React hooks ← Tauri IPC wrappers  │
└───────────────────────┬─────────────────────────────┘
                        │  Tauri IPC (invoke/events)
┌───────────────────────┴─────────────────────────────┐
│              BACKEND LAYER (Rust / Tauri 2.x)         │
│  commands/ → services/ → db/                         │
│  Auth: OAuth PKCE → Windows Credential Manager       │
│  Gmail: reqwest → SQLite cache                       │
│  Calendar: reqwest → SQLite cache                    │
│  Files: Windows Shell API (windows-rs)               │
│  System: sysinfo crate (CPU/RAM/Network)             │
│  Window: IVirtualDesktopManager COM, monitors API    │
└─────────────────────────────────────────────────────┘
```

---

## Key File Map
```
src/
  App.tsx                    — Root: initializes all hooks, renders HUDShell + AuraScene
  main.tsx                   — React entry point
  lib/
    constants.ts             — Color palette, layout defaults, refresh intervals
    tauri.ts                 — Typed invoke() wrappers for all Rust commands
    animations.ts            — GSAP animation presets (slideInLeft, staggerList, etc.)
    formatters.ts            — formatRelativeTime, truncatePath, formatBytes
  stores/                    — Zustand state (authStore, emailStore, calendarStore, ...)
  hooks/                     — Data polling hooks (useGmail, useCalendar, useSystemMetrics, ...)
  components/
    hud/                     — HUDShell, HUDPanel (draggable), TopBar, StatusBar
    panels/                  — GmailPanel, CalendarPanel, RecentFilesPanel, ProjectStatusPanel
    three/                   — AuraScene (R3F canvas), ParticleField, WireframeGeometry, GlowShader
    settings/                — SettingsWindow, GoogleAuthSection, PanelConfig, ProfileManager
    ui/                      — GlassCard, NeonBadge, AnimatedCounter, LoadingSkeleton, StatusDot, FileTypeIcon
  styles/
    globals.css              — Tailwind + CSS variables
    hud-theme.css            — Glassmorphism, glow keyframes, sci-fi effects

src-tauri/
  src/
    main.rs                  — Tauri builder, all plugin registrations, system tray
    lib.rs                   — AppState (db pool, token cache, sysinfo System)
    commands/                — IPC handlers (auth, gmail, calendar, files, system, window, database)
    services/                — Business logic (google_oauth, gmail_api, calendar_api, token_store, system_monitor)
    db/                      — SQLite (migrations, models, mod)
  tauri.conf.json            — Window config (transparent, always-on-top, skip-taskbar)
  Cargo.toml                 — All Rust dependencies
  capabilities/default.json  — Tauri 2 permissions
```

---

## Color Palette (from constants.ts)
| Name | Hex | Usage |
|---|---|---|
| Electric Blue | `#0A84FF` | Primary accent, active states, glow borders |
| Cyan Green | `#00D4AA` | Success, positive data, secondary accents |
| Deep Navy | `#1A1A2E` | Panel backgrounds (0.08-0.15 alpha) |
| Warm Orange | `#FF6B35` | Warnings, urgent emails, overdue items |
| Crimson Red | `#FF3B30` | Critical alerts, errors, system warnings |
| Ghost White | `#E8E8ED` | Primary text |
| Dim Gray | `#6B7280` | Secondary text, timestamps |

---

## Google API Setup
The app reads `google_client_id` and `google_client_secret` from the `settings` SQLite table.

**Add credentials via Settings UI:**
1. Open AURA Settings (system tray → Settings)
2. Go to "Google Account" section
3. Enter your Client ID and Client Secret
4. Click "Connect Google Account"

**Add credentials via CLI (during dev):**
```bash
# The app stores credentials in SQLite at:
# %APPDATA%\com.hiraya.aura\aura.db
# Use the Settings UI — it's the intended flow
```

**Google Cloud Console setup:**
1. Create project at console.cloud.google.com
2. Enable: Gmail API, Google Calendar API, People API
3. Create OAuth 2.0 Client ID (Desktop app type)
4. Add `http://localhost:8080` as authorized redirect URI
5. Copy Client ID and Secret into AURA Settings

**Required scopes:**
- `https://www.googleapis.com/auth/gmail.readonly`
- `https://www.googleapis.com/auth/calendar.readonly`
- `https://www.googleapis.com/auth/userinfo.email`
- `https://www.googleapis.com/auth/userinfo.profile`

---

## SQLite Database
Location: `%APPDATA%\com.hiraya.aura\aura.db`

Tables:
- `cached_emails` — Gmail cache (gmail_id, sender, subject, snippet, timestamp, is_read, label, synced_at)
- `cached_events` — Calendar cache (gcal_id, title, start_time, end_time, location, attendees_count, color, synced_at)
- `recent_files` — File history (file_path, file_name, file_type, last_modified, last_accessed, is_pinned)
- `projects` — Project status cards (name, status, progress, last_activity, directory_path, url, display_order)
- `settings` — Key-value store for all user preferences
- `panel_layouts` — Panel positions/sizes/visibility (panel_id, x, y, width, height, is_visible, is_collapsed)
- `monitor_configs` — Connected display configurations (config_hash, monitor_data_json)
- `virtual_desktop_profiles` — Per-desktop panel visibility profiles
- `display_profiles` — Named display setups (Office, Laptop, Focus, Presentation)

---

## Adding a New Panel
1. Create `src/components/panels/YourPanel.tsx` using `GlassCard` as wrapper
2. Create `src/stores/yourStore.ts` with Zustand
3. Create `src/hooks/useYourData.ts` for polling logic
4. Add Rust command in `src-tauri/src/commands/your.rs`
5. Register command in `src-tauri/src/main.rs` invoke handler
6. Add typed wrapper in `src/lib/tauri.ts`
7. Add panel to `HUDShell.tsx` grid
8. Add panel ID to `layoutStore.ts` defaults

---

## Coding Conventions
- **TypeScript**: strict mode, no `any`, use Zod for runtime validation of API responses
- **React**: functional components only, no class components
- **Rust**: `clippy` clean, `thiserror` for error types, `anyhow` for top-level errors
- **CSS**: CSS custom properties for all colors/spacing, Tailwind utilities for layout
- **GSAP**: always use `transform`/`opacity` properties only (no layout-triggering props)
- **Naming**: PascalCase for components, camelCase for hooks/utils, SCREAMING_SNAKE for constants

---

## DO NOT Touch
- `src-tauri/src/services/token_store.rs` — Windows Credential Manager; any change could leak tokens
- `src-tauri/src/services/google_oauth.rs` — OAuth PKCE implementation; security-critical
- `src-tauri/capabilities/default.json` — Do not add `allow-all` or remove permission restrictions
- Never expose `google_client_secret` to frontend JS — it must stay in Rust memory only

---

## Performance Targets
| Metric | Target | Max |
|---|---|---|
| Idle RAM | < 80 MB | 150 MB |
| Idle CPU | < 1% | 3% |
| Startup | < 2s | 4s |
| FPS | 60 | 30 (graceful degradation) |
| Bundle size | < 15 MB | 30 MB |

Three.js auto-degrades: fps < 45 → 150 particles; fps < 30 → canvas disabled.

---

## Keyboard Shortcuts
| Shortcut | Action |
|---|---|
| `Ctrl+Shift+A` | Toggle HUD visibility |
| `Ctrl+Shift+R` | Force refresh all data |
| `Ctrl+Shift+L` | Lock/unlock panel positions |
| `Escape` | Minimize HUD to tray |
| `Ctrl+Shift+P` | Cycle display profiles |
| `Ctrl+Shift+D` | Quick-switch virtual desktop profile |

---

## Virtual Desktop Modes
- **All Desktops** (default): HUD visible on every virtual desktop
- **Current Only**: HUD pinned to one virtual desktop
- **Smart Mode**: Per-desktop panel profiles (Dev desktop = Files+Projects, Comms desktop = Gmail+Calendar)

Configure in Settings → Display → Virtual Desktop Behavior.
