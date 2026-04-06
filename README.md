# Microfrontend Admin Dashboard

A **Webpack 5 Module Federation** microfrontend demo — four independently developed React apps dynamically loaded into a single shell at runtime.

- **Shell** — Host app (sidebar, routing, error boundary)
- **Analytics** — KPI dashboard with stat cards and activity feed
- **Users** — User table with live search and status toggle
- **Settings** — Settings form with inputs, dropdowns, and toggles

---

## Quick Start

### 1. Install dependencies

```bash
npm run install:all
```

> This installs all 4 apps. Alternatively, `npm install` in each subdirectory.

### 2. Start all apps

```bash
npm start
```

| App | URL |
|---|---|
| **Shell (Host)** | http://localhost:3000 |
| **Analytics** | http://localhost:3001 |
| **Users** | http://localhost:3002 |
| **Settings** | http://localhost:3003 |

The shell redirects `/` → `/analytics`. Navigate using the sidebar.

---

## Project Structure

```
microfrontend-admin/
│
├── shell/              # 🏠 Host — sidebar, routing, error boundary
│   ├── src/
│   │   ├── App.tsx            # Main layout + lazy-loaded routes
│   │   ├── bootstrap.tsx      # createRoot().render()
│   │   ├── index.ts           # Dynamic import of bootstrap.tsx
│   │   ├── types.d.ts         # TS declarations for federated remotes
│   │   └── styles.css
│   ├── webpack.config.js       # Consumes analytics/users/settings remotes
│   └── tsconfig.json
│
├── analytics/          # 📊 Remote — KPI stats + activity feed
├── users/              # 👥 Remote — user table + search + toggle
├── settings/           # ⚙️ Remote — settings form + save feedback
│
├── STEERING.md         # Architecture decisions & glossary
└── README.md           # This file
```

---

## The 4 Apps

### Shell (`shell/`)
The host application. Provides:
- Dark sidebar with navigation links
- `React.lazy()` + `<Suspense>` to load remotes on demand
- `ErrorBoundary` class component — if a remote fails to load, the shell stays up
- Redirect from `/` → `/analytics`

### Analytics (`analytics/`)
- **4 KPI stat cards** — Total Users, Revenue, Active Sessions, Conversion Rate
- **Trend indicator** — % change per metric (green = up, red = down)
- **Recent Activity feed** — 5 hardcoded timestamped events

### Users (`users/`)
- **User table** — 5 hardcoded users (name, email, role, status)
- **Live search** — filters by name or email as you type
- **Role badges** — Admin (purple), Editor (blue), Viewer (gray)
- **Status toggle** — Activate / Deactivate button updates local state

### Settings (`settings/`)
- **Site Name** — text input
- **Language** — dropdown (English, Spanish, French, Vietnamese)
- **Timezone** — dropdown (UTC, EST, PST, ICT)
- **Toggles** — Dark Mode, Email Notifications, Push Notifications
- **Save button** — shows "Saved!" confirmation for 2 seconds

---

## TypeScript

All 4 apps are written in TypeScript. Key types:

```ts
// analytics/src/App.tsx
interface StatItem {
  label: string;
  value: string;
  change: string;
  up: boolean;
}

// users/src/App.tsx
type UserRole  = "Admin" | "Editor" | "Viewer";
type UserStatus = "Active" | "Inactive";
interface User { id: number; name: string; email: string; role: UserRole; status: UserStatus; }

// settings/src/App.tsx
type Language  = "en" | "es" | "fr" | "vi";
type Timezone  = "UTC" | "EST" | "PST" | "ICT";
interface Settings { siteName: string; language: Language; darkMode: boolean; ... }
```

### Type Checking

```bash
cd <app> && npx tsc --noEmit
```

---

## Developing a Remote Independently

Any remote can run in isolation without the shell:

```bash
cd analytics
npm install
npm start   # → http://localhost:3001
```

Its `remoteEntry.js` is served at `http://localhost:3001/remoteEntry.js` — ready to be consumed by any host configured to point at it.

---

## Adding a New Micro App

See **STEERING.md → Section 7.5** for the full 8-step guide. High-level steps:

1. Create the directory and `package.json`
2. Install React + Webpack + TypeScript dependencies
3. Configure `ModuleFederationPlugin` with `exposes: { "./App": "./src/App.tsx" }`
4. Add remote to `shell/webpack.config.js` under `remotes`
5. Add remote stub to `shell/src/types.d.ts`
6. Add `lazy()` import and `<Route>` in `shell/src/App.tsx`
7. Add a `<NavLink>` in the sidebar
8. Add the dev script to root `package.json`

---

## Deployment

Build each app independently:

```bash
cd analytics && npm run build   # → analytics/dist/
cd users    && npm run build   # → users/dist/
cd settings && npm run build   # → settings/dist/
```

Upload each `dist/` to a CDN. Update remote URLs in `shell/webpack.config.js` to point to CDN origins. **The shell does NOT need to be rebuilt** when a remote is updated — it fetches the new `remoteEntry.js` at runtime.

---

## Documentation

| Document | Purpose |
|---|---|
| `README.md` | Developer & user guide (this file) |
| `STEERING.md` | Architecture decisions, glossary, future roadmap |

---

## Tech Stack

| | |
|---|---|
| UI Framework | React 18.2.0 |
| Bundler | Webpack 5 |
| Module Federation | `webpack.container.ModuleFederationPlugin` |
| Routing | React Router DOM 6.20 |
| Language | TypeScript 5.3 |
| Transpilation | `ts-loader` + `@babel/preset-typescript` |
| CSS | Plain CSS |
| Dev Orchestration | `concurrently` |
