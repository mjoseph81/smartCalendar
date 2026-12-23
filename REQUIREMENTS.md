# smartCalendar — Requirements Document

> **Status:** v1.0 — Ready to Build (MVP Locked)
> **Last Updated:** 2026-12-23
> **App / Household Name:** The Joseph House
> **Reference Base:** `/home/matt/vscode/the-burrow` (NetworkChuck's *The Burrow* — Video 577, MIT License)
> **Target Project Folder:** `/home/matt/vscode/smartCalendar`
> **Wall Layout Mockup:** `/home/matt/vscode/smartCalendar/wall-home-mockup.html`

---

## 1. Project Vision & Goals

Build a custom, self-hosted family smart calendar and wall dashboard (**The Joseph House**) as a clean, fresh codebase using **The Burrow** as the architectural and UX reference — reshaped around this household's real routines, displays, and integrations without legacy theming or unused modules.

### Core Objectives
- **Core daily loop:** Two-way sync with two Google Calendars, track and maintain per-owner tasks (without rewards/currency), show weather, display family notes, cycle photos during dimming, and show a time-matched Bible verse from `bible-verse-api`.
- **Keep it maintainable:** Fresh scaffold with only needed modules, clean semantic CSS tokens, and no Harry Potter branding/terminology.
- **Own the data:** Local-first SQLite storage with simple backups/exports and zero mandatory subscriptions or telemetry.
- **Web-UI configurable:** Make household branding, task owners, calendar connections, weather location, dimming schedule, and external API settings editable from the Admin web UI wherever practical (keeping raw secrets out of git).
- **Tailored UX:** Clean modern Skylight-style interface with Light and Dark theme support, built for a fixed `1920×1080` landscape touch wall display plus responsive mobile and desktop portals.

---

## 2. Users, Roles & Access Model

| Role | Primary Device(s) | Auth / Access Method | Permissions | Status |
|---|---|---|---|---|
| **Admin** | Phone, laptop, wall | Admin PIN | Full configuration, calendar connections, task owners, dimming/weather/API settings, system admin | Locked (P0) |
| **Standard View** | Wall display, tablet/phone | Login-free on trusted LAN | View schedule, check off tasks, manage events/tasks/notes; no access to Admin configuration | Locked (P0) |

### Key Rules
- **No user accounts or profiles:** Only one Admin PIN gates configuration.
- **Task owners (not login users):** Lightweight owner entities (name, color, optional avatar/initial) so tasks can be assigned, filtered, tracked, and viewed per person.
- **Remote mobile access:** Confirm deployment topology before exposing outside LAN (see Section 11):
  - *Recommended:* **VPN / Tailscale / WireGuard** — keeps login-free Standard View private without extra auth.
  - *Alternative:* **HTTPS reverse proxy + auth gate** for non-LAN requests if publicly reachable via DNS.

---

## 3. Target Displays & Hardware

| Surface | Resolution / Orientation | Touch? | Primary Purpose | Status |
|---|---|---|---|---|
| **Wall Dashboard** | 13"–24" LCD touch display on Raspberry Pi 4+, fixed `1920×1080` landscape, no scroll | Yes (required) | At-a-glance family calendar, tasks, weather, notes, Immich photos, Bible verse | Locked (P0) |
| **Mobile / Phone Portal** | Responsive portrait | Yes | Quick schedule/tasks/notes and Admin configuration from phone | Locked (P0) |
| **Desktop / Laptop Portal** | Landscape | No | Admin setup, weekly planning, bulk editing | Locked (P0) |
| **Hosting Hardware** | Raspberry Pi 4+, Linux box, NAS, Docker host, or VM | — | Always-on local server (Bun / Docker Compose) | Locked (P0) |

### Display Behavior
- Preserve fixed `1920×1080` no-scroll wall stage (scales cleanly if viewed on non-1080p screens).
- Touch/web only (no voice satellite or microphone support).
- Scheduled dimming mode with **Immich** photo cycling screensaver; tap anywhere to wake back to the live board.

---

## 4. Base Project Audit (*The Burrow* — Reference Modules + New Tool)

| Module ID | Base Feature | Decision | Notes / MVP Changes |
|---|---|---|---|
| `calendar` | Today card, Week & Month views, event add, 60-day countdowns, optional Google Calendar sync | **Keep & Customize** | **P0.** Extend Today card into the former Music card space (`700×688`). Two-way sync with **two** Google Calendars. Strip Harry Potter naming. |
| `tasks` | Chore board, routines/parts of day, take-turns vs. each-does-it, streaks, Zone Mode timer, coin ledger & shop | **Keep & Customize** | **P0.** Keep per-owner task tracking and routines. **Drop all rewards, coins, ledger, and shop.** Confirm built-in timers (Section 11). |
| `notepad` *(was `owlery`)* | Note Slip, finger-drawn Note Board, family mail | **Keep & Customize** | **P0.** Rename to **Notes** / **Notepad**. Note Slip visible on home board beside Photo. Confirm Note Board & family mail scope (Section 11). |
| `photos` *(was `pensieve`)* | On-This-Day memories, album viewer, newspaper screensaver, Immich sync | **Replace** | **P0.** Replace Daily Burrow newspaper with clean **Immich** photo card + scheduled dimmed photo-cycling screensaver. |
| `weather` *(was inside `map`)* | Header weather via Home Assistant | **Replace** | **P0.** Standalone **Open-Meteo** integration (no Home Assistant required). Optional second source for alerts/radar (P1). |
| `bible_verse` | *(New — replaces `scriptorium` / Remembrall slot)* | **New** | **P0.** Display current time and a time-matched Bible verse fetched from the user's **`bible-verse-api`** Docker service. |
| `grocery` | Shared shopping list, nightly dinner line, weekly dinner planner | **Future** | Out of MVP scope; keep clean extension point in module registry. |
| `map` | 2-floor SVG floorplan, room lights, spells, Home Assistant sync | **Future** | Out of MVP scope; future optional Home Assistant integration. |
| `music` | Music card, speaker picker, Music Assistant playback | **Drop** | Explicitly removed; its `700×260` wall space is reclaimed by the extended Calendar/Today card. |
| `scriptorium` | Remembrall / spaced-repetition decks (FSRS-6.0) | **Drop** | Explicitly removed; replaced on wall by `bible_verse` card. |
| `pat` | Voice assistant button & WebSocket feed | **Drop** | Explicitly removed; remaining dock buttons are centered. |

---

## 5. Functional Requirements

> Priorities: **P0** = Must-have (MVP) · **P1** = Should-have · **P2** = Nice-to-have · **Future** = Post-MVP

### 5.1 Calendar & Scheduling (`calendar`)
- `REQ-CAL-01` *(P0)*: Wall **Today** card (extended `700×688`) plus **Week** and **Month** views via the Calendar dock button.
- `REQ-CAL-02` *(P0)*: Create, edit, and delete events locally (with recurring event support).
- `REQ-CAL-03` *(P0)*: Two-way sync with **two Google Calendars** (distinct color labels and source filtering).
- `REQ-CAL-04` *(P1)*: Per-person color coding / initials / filtering on events.
- `REQ-CAL-05` *(P1)*: Automatic countdowns (birthdays, holidays, vacations, custom events) shown in Tasks card footer or header.

### 5.2 Tasks & Chores (`tasks`)
- `REQ-TASK-01` *(P0)*: Daily/recurring tasks assigned to lightweight task owners (no user login accounts required); routines (morning/afternoon/evening) and per-owner progress rings.
- `REQ-TASK-02` *(P0)*: View, filter, and check off tasks per owner from wall, mobile, and desktop.
- `REQ-TASK-03` *(P1)*: Rotation ("take turns") assignments and simple streak tracking.
- `REQ-TASK-04` *(P1 — confirm in Section 11)*: Built-in chore/kitchen timers with header running-timer pills.
- *Excluded:* No coins, reward points, allowance ledger, or reward shop.

### 5.3 Notes (`notepad`)
- `REQ-NOTE-01` *(P0)*: Wall **Note Slip** card pinned beside the Photo card; tap to view/edit household notes and reminders.
- `REQ-NOTE-02` *(P1 — confirm in Section 11)*: Finger-drawn whiteboard / Note Board view.
- `REQ-NOTE-03` *(P2 — confirm in Section 11)*: Simple household announcements / messages.

### 5.4 Weather (`weather`)
- `REQ-WX-01` *(P0)*: Current conditions + multi-day forecast via **Open-Meteo** (no API key or Home Assistant required).
- `REQ-WX-02` *(P0)*: Location (lat/lon, label, units) configurable via Admin Web UI and/or `.env` (no hard-coded coordinates in source).
- `REQ-WX-03` *(P1)*: Hourly breakdown (Open-Meteo) + optional alerts/radar via second source (e.g., US NWS alerts / RainViewer) if desired.

### 5.5 Photos & Screensaver (`photos`)
- `REQ-PHO-01` *(P0)*: Home board photo card sourced from **Immich** (album/tag configurable in Admin UI).
- `REQ-PHO-02` *(P0)*: Scheduled dimming with full-screen Immich photo-cycling screensaver (schedule editable in Admin UI; tap to wake).
- `REQ-PHO-03` *(P2)*: Still-photo-only default; video/motion photos deferred unless needed.

### 5.6 Bible Verse (`bible_verse`)
- `REQ-BV-01` *(P0)*: Home board card displaying current time and a random Bible verse fetched from the user's **`bible-verse-api`** Docker service (no local Bible DB bundled in `smartCalendar`).
- `REQ-BV-02` *(P0)*: Configurable `bible-verse-api` base URL via Admin UI / `.env`, with graceful cached/fallback state if the container is temporarily unreachable.

### 5.7 Admin Configuration & Branding
- `REQ-CFG-01` *(P0)*: PIN-protected Admin settings portal (mobile-friendly & desktop) to configure house name, theme default (Light/Dark), task owners, Google Calendar connections, Open-Meteo location/units, Immich URL/album, `bible-verse-api` URL, and dimming schedule.
- `REQ-CFG-02` *(P0)*: Light and Dark visual themes using semantic CSS design tokens (no raw hex values inside component styles).

### 5.8 Future Modules (Post-MVP)
- `REQ-FUT-01` *(Future)*: **Groceries & Meals** (`grocery`) — daily dinner line, weekly meal plan, shared shopping list.
- `REQ-FUT-02` *(Future)*: **Home Assistant** (`map`) — device tiles, scenes, sensors, optional floorplan.

---

## 6. Integrations & Data Sources

| Integration | Purpose | Required? | Provider | Config Method |
|---|---|---|---|---|
| **Calendar Sync** | External events (2 calendars, two-way) | **Yes (P0)** | Google Calendar API (OAuth) | Admin UI + `.env` client credentials |
| **Weather** | Current + forecast (+ hourly) | **Yes (P0)** | Open-Meteo | Admin UI / `.env` (lat/lon, units) |
| **Weather Alerts / Radar** | Severe alerts & radar layer | Optional (P1) | Second source (e.g., NWS / RainViewer) | Admin UI toggle |
| **Photos** | Wall card + dimmed screensaver | **Yes (P0)** | Immich | Admin UI + `.env` API key |
| **Bible Verse** | Time-matched verse widget | **Yes (P0)** | `bible-verse-api` (local Docker app) | Admin UI / `.env` base URL |
| **Smart Home** | Lights, switches, sensors | Future | Home Assistant | Deferred |

---

## 7. Theme, Branding & Wall Layout

- **App / Household Name:** The Joseph House
- **Visual Theme:** Clean, modern Skylight-style UI with **Light** (default daytime) and **Dark** (evening/low-glare) themes via CSS design tokens.
- **Language Cleanup:** Zero Harry Potter terminology (`The Burrow`, `Daily Burrow`, `Burrow Koin`, `Owlery`, `Pensieve`, `Remembrall`, `Marauder's Map`, `scriptorium`, `PAT`, `spells`, etc.).
- **Ergonomics:** Touch targets `>= 64×64px` on the wall display; primary body/event text `>= 20px`; zero horizontal or vertical scrolling inside the `1920×1080` stage.

### Locked `1920×1080` Wall Home Geometry
Adapted directly from `/home/matt/vscode/the-burrow` (`client/src/wall/home/places.ts`):

| Region | Position (`left, top`) | Size (`width × height`) | Notes |
|---|---|---|---|
| **Header** | `44, 26` | `1832 × 104` | House name, live clock/date, Open-Meteo weather chip, optional timer pills, Theme toggle & Admin PIN button |
| **Today / Calendar** | `44, 152` | `700 × 688` | **Extended downward** across the former Music card slot (`400 + 28 gap + 260 = 688px`) |
| **Tasks** | `772, 152` | `540 × 688` | Per-owner progress rings & counts (no coins/rewards); optional countdown footer |
| **Note Slip** | `1342, 182` | `228 × 270` (`-2.4°`) | Optional pinned sticky note beside Photo |
| **Photo (Immich)** | `1584, 156` *(or `1340, 152`)* | `292 × 376` (`1.6°`) *(or `536 × 380` when Note hidden)* | Tapping opens photo viewer / screensaver preview |
| **Bible Verse** | `1340, 560` | `536 × 280` | Replaced Remembrall slot; powered by `bible-verse-api` |
| **Dock** | `44, 868` | `1832 × 172` | **PAT removed;** buttons **centered** (`Calendar`, `Tasks`, `Notes`) |

Interactive preview: `/home/matt/vscode/smartCalendar/wall-home-mockup.html`

---

## 8. Non-Functional Requirements

- **Local-First & Privacy:** Zero telemetry/analytics; all primary state stored locally in SQLite (`bun:sqlite`).
- **Security & Network:**
  - Trusted-subnet guard on LAN-only wall controls (e.g., `SMARTCAL_WALL_NETS`).
  - Block untrusted proxy headers on wall APIs by default.
  - Keep family data, PIN hashes, OAuth secrets, API keys, `.env`, and coordinates out of git (`*.local.json`, `.env`, `var/`).
  - Admin PIN hashed (never plaintext) and rate-limited.
- **Deployment:** Run via Bun directly and Docker Compose (Raspberry Pi 4+ ARM64 compatible).
- **Backup & Durability:** Human-readable JSON export + SQLite snapshot/restore drill.
- **Performance:** Fast initial load and low CPU/RAM footprint on Raspberry Pi 4.
- **Code Quality:** TypeScript typechecking (`tsc --noEmit`), Vite production build, and focused tests for core modules and sync logic.
- **UI Conventions:** Semantic design tokens (no raw hex in component CSS), no `transition: background*` across theme swaps, HTML hit targets (never `<svg>` roots).

---

## 9. Technical Stack & Reuse Strategy

- **Strategy:** **Option B — Fresh Scaffold & Port**
  - Initialize a clean minimal codebase in `/home/matt/vscode/smartCalendar` and selectively port proven patterns/utilities from `/home/matt/vscode/the-burrow` (SQLite helpers, modular registry pattern, security guards, Google Calendar sync logic, export/restore helpers).
- **Stack:** Bun + TypeScript backend, SQLite (`bun:sqlite`), React 19 + Vite 7 + TypeScript frontend, modular registry (`server/modules/index.ts`).

---

## 10. Out of Scope / Explicitly Dropped Features

- **Music** (`music` / Music Assistant / speaker controls)
- **Voice Assistant** (`PAT` wake word, microphone, WebSocket feed)
- **Spaced Repetition / Remembrall** (`scriptorium` / FSRS-6.0)
- **Rewards / Currency** (coins, append-only ledger, reward shop, allowance)
- **Multi-user login accounts / profiles** (replaced by single Admin PIN + lightweight task owners)
- **Harry Potter theming and terminology**
- **Daily Burrow newspaper screensaver** (replaced by clean Immich photo cycling)
- *Deferred (Future, not MVP):* `grocery` (meals/shopping list), `map` (Home Assistant floorplan/devices)

---

## 11. Implementation-Time Inputs & Milestones

### Minor Inputs Needed During Build (Non-Blocking to Start)
1. **`bible-verse-api` contract:** Base URL / Docker service name, endpoint path, and response JSON shape.
2. **Remote mobile access topology:** Confirm VPN/Tailscale (recommended) vs. HTTPS reverse proxy with login gate for non-LAN traffic.
3. **Quick module tie-breakers:**
   - **Notes (`REQ-NOTE-02/03`):** Note Slip only for MVP, or include finger-drawn Note Board?
   - **Tasks (`REQ-TASK-04`):** Include built-in chore/kitchen timers in MVP?
   - **Weather (`REQ-WX-03`):** Open-Meteo only for MVP, or add US NWS alerts + radar right away?

### Milestones
- [x] Complete module audit and lock MVP (`P0`) scope
- [x] Lock reuse strategy (**Option B — Fresh Scaffold & Port**)
- [x] Produce interactive `1920×1080` HTML wall layout mockup (`wall-home-mockup.html`)
- [ ] Review/approve HTML mockup & confirm the 3 minor build-time inputs above
- [ ] Scaffold `/home/matt/vscode/smartCalendar` (Bun + SQLite + React 19 + Vite 7 + Git repo)
- [ ] Implement MVP modules (`calendar` + 2× Google sync, `tasks`, `notepad`, `weather`, `photos`/Immich + dimming, `bible_verse`, Admin PIN settings)
- [ ] Verify `tsc --noEmit`, production build, tests, and Raspberry Pi / Docker Compose deployment


