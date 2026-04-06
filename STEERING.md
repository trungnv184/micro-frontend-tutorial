# Microfrontend Admin Dashboard — Steering Document

> **Project:** `microfrontend-admin`
> **Type:** Webpack 5 Module Federation Demo / Reference Implementation
> **Status:** Active Development
> **Last Updated:** March 2026

---

## 1. Project Overview

**Purpose**

`microfrontend-admin` is a demonstration and reference implementation of a **Webpack 5 Module Federation** microfrontend architecture. It simulates a real-world **Admin Dashboard Portal** where independently developed, separately deployable "micro apps" are dynamically loaded into a single shell (host) application at runtime — without shared build artifacts or monorepo tooling.

**Goals**

- Demonstrate the **Host/Remote** microfrontend pattern in production-grade Webpack 5
- Enable **independent development and deployment** of each micro app
- Share a **single React instance** (singleton) across all remotes to avoid duplicate bundle bloat
- Serve as a **playground** for teams evaluating Module Federation before committing to it

**Non-Goals**

- This is not a production admin system — it has no backend, database, authentication, or CI/CD pipeline
- It does not use a state management library or a component library

---

## 2. Architecture

### 2.1 High-Level Diagram

```
                    ┌─────────────────────────────────────────────┐
                    │                 BROWSER                     │
                    │                                             │
  ┌─────────────────▼─────────────────┐                          │
  │            SHELL (Port 3000)        │  ← Host / Shell App     │
  │                                     │                          │
  │   <Sidebar>                         │                          │
  │     /analytics  → lazy() ──────────┼───► analytics (3001)    │
  │     /users      → lazy() ──────────┼───► users     (3002)    │
  │     /settings   → lazy() ──────────┼───► settings  (3003)    │
  │   </Sidebar>                        │                          │
  │                                     │                          │
  │   <ErrorBoundary>                   │                          │
  │     <Suspense fallback={<Loader/>}> │                          │
  │       <RemoteApp />                 │                          │
  │     </Suspense>                     │                          │
  │   </ErrorBoundary>                  │                          │
  └─────────────────────────────────────┘                          │
                    │                                             │
                    │   Shared React Singleton (react/react-dom)   │
                    └─────────────────────────────────────────────┘
```

### 2.2 Module Federation Roles

| App | Role | Port | Exposes | Consumes |
|-----|------|------|---------|---------|
| `shell` | **Host** | 3000 | — | `analytics`, `users`, `settings` |
| `analytics` | **Remote** | 3001 | `./App` | Shared React |
| `users` | **Remote** | 3002 | `./App` | Shared React |
| `settings` | **Remote** | 3003 | `./App` | Shared React |

### 2.3 Key Architecture Decisions

| Decision | Rationale |
|---|---|
| **Host/Remote split** | The shell owns routing and layout; remotes only provide their App component |
| **React singletons** (`singleton: true`) | Prevents duplicate React trees, reduces bundle size, ensures consistent state |
| **Lazy loading remotes** | Remotes are loaded on demand; shell ships minimal JS on initial load |
| **Bootstrap async pattern** | Required for MF async loading — `index.ts` dynamically imports `bootstrap.tsx` |
| **Class component ErrorBoundary** | Catches and gracefully handles remote load failures without crashing the shell |
| **TypeScript throughout** | Full type safety across all 4 apps; MF remotes declared via `types.d.ts` |
| **ts-loader with transpileOnly** | Fast development builds; type checking is handled separately by `tsc --noEmit` |
| **No shared state management** | Each micro app owns its local state; cross-app communication is out of scope |

### 2.4 Cross-App Communication

> **Not implemented.** Module Federation does not natively support cross-app state sharing. If needed, the recommended approaches are:
> - **URL params / query strings** (simplest)
> - **Custom event bus** (e.g., `EventEmitter`)
> - **Shared state via `shared` config** (read-only singleton objects)
> - **LocalStorage / sessionStorage** (last resort)

---

## 3. Directory Structure

```
microfrontend-admin/
├── STEERING.md              ← This document
├── README.md                ← Developer & user guide
├── package.json              ← Root: runs all 4 apps concurrently
│
├── shell/                    ← 🏠 HOST application
│   ├── tsconfig.json         ← TypeScript config (strict mode)
│   ├── webpack.config.js     ← MF: defines remotes to consume
│   ├── public/index.html
│   └── src/
│       ├── index.ts          ← Dynamic import of bootstrap.tsx
│       ├── bootstrap.tsx     ← createRoot().render()
│       ├── App.tsx           ← Sidebar layout + lazy() remote imports
│       ├── ErrorBoundary.tsx ← ErrorBoundary embedded in App.tsx
│       ├── types.d.ts        ← Type declarations for federated remote modules
│       └── styles.css        ← Dark sidebar, layout, nav styles
│
├── analytics/                ← 📊 Remote micro app
│   ├── tsconfig.json
│   ├── webpack.config.js     ← MF: exposes ./App
│   ├── public/index.html
│   └── src/
│       ├── index.ts
│       ├── bootstrap.tsx
│       ├── App.tsx           ← KPI stat cards + activity feed
│       └── styles.css
│
├── users/                    ← 👥 Remote micro app
│   ├── tsconfig.json
│   ├── webpack.config.js     ← MF: exposes ./App
│   ├── public/index.html
│   └── src/
│       ├── index.ts
│       ├── bootstrap.tsx
│       ├── App.tsx           ← User table, search, role/status badges, toggle
│       └── styles.css
│
└── settings/                 ← ⚙️ Remote micro app
    ├── tsconfig.json
    ├── webpack.config.js     ← MF: exposes ./App
    ├── public/index.html
    └── src/
        ├── index.ts
        ├── bootstrap.tsx
        ├── App.tsx           ← Settings form: inputs, dropdowns, toggles, save
        └── styles.css
```

---

## 4. Tech Stack

| Category | Technology | Version |
|---|---|---|
| UI Framework | React | 18.2.0 |
| Bundler | Webpack | 5 |
| Module Federation | `webpack.container.ModuleFederationPlugin` | (Webpack 5 built-in) |
| Routing | React Router DOM | 6.20 |
| TypeScript | TypeScript | 5.3 |
| Type Transpilation | `ts-loader` + `@babel/preset-typescript` | — |
| CSS | Plain CSS (style-loader + css-loader) | — |
| Dev Orchestration | `concurrently` | Latest |
| Pattern | Module Federation — Host/Remote (Browser) | — |

> **No:** State management library, component library, backend, database.

---

## 5. Feature Overview

### Shell
| Feature | Description |
|---|---|
| Dark sidebar navigation | Nav links to `/analytics`, `/users`, `/settings` |
| Active route highlighting | `NavLink` with active class styling |
| Root redirect | `/` → `/analytics` |
| Remote lazy loading | `React.lazy()` + `<Suspense>` per route |
| Error boundary | Class component catches failed remote loads |
| Footer | Shows which port each service runs on |

### Analytics (`/analytics`)
| Feature | Description |
|---|---|
| 4 KPI stat cards | Total Users, Revenue, Active Sessions, Conversion Rate |
| Trend indicator | % change per metric (green = up, red = down) |
| Recent activity feed | 5 hardcoded timestamped events |
| Scoped CSS | All selectors prefixed with `.analytics` |

### Users (`/users`)
| Feature | Description |
|---|---|
| User table | 5 hardcoded users (name, email, role, status) |
| Live search | Filters by name or email via `useState` |
| Role badges | Admin (purple), Editor (blue), Viewer (gray) |
| Status badges | Active (green), Inactive (red) |
| Toggle status | Activate/deactivate user via local state |

### Settings (`/settings`)
| Feature | Description |
|---|---|
| Site name input | Text field for site title |
| Language dropdown | English, Spanish, French, Vietnamese |
| Timezone dropdown | UTC, EST, PST, ICT |
| Toggle switches | Dark Mode, Email Notifications, Push Notifications |
| Save feedback | 2-second "Saved!" confirmation |

---

## 6. Module Federation Configuration

### Host — `shell/webpack.config.js`

```js
new ModuleFederationPlugin({
  name: "shell",
  remotes: {
    analytics: "analytics@http://localhost:3001/remoteEntry.js",
    users:     "users@http://localhost:3002/remoteEntry.js",
    settings:  "settings@http://localhost:3003/remoteEntry.js",
  },
  shared: {
    react: { singleton: true, eager: true, requiredVersion: "^18.2.0" },
    "react-dom": { singleton: true, eager: true, requiredVersion: "^18.2.0" },
  },
})
```

### Remote — `analytics/webpack.config.js` (identical pattern for `users` and `settings`)

```js
new ModuleFederationPlugin({
  name: "analytics",
  filename: "remoteEntry.js",           // the shareable manifest
  exposes: { "./App": "./src/App.tsx" }, // TypeScript file extension
  shared: {
    react: { singleton: true, eager: true, requiredVersion: "^18.2.0" },
    "react-dom": { singleton: true, eager: true, requiredVersion: "^18.2.0" },
  },
})
```

### Lazy Loading in the Shell (`App.tsx`)

```tsx
const AnalyticsApp = lazy(() => import("analytics/App"));
const UsersApp     = lazy(() => import("users/App"));
const SettingsApp  = lazy(() => import("settings/App"));
```

### TypeScript Remote Module Declarations (`shell/src/types.d.ts`)

TypeScript doesn't know about MF runtime modules — stub them explicitly:

```ts
declare module "analytics/App" {
  import { ComponentType } from "react";
  const AnalyticsApp: ComponentType;
  export default AnalyticsApp;
}

declare module "users/App" {
  import { ComponentType } from "react";
  const UsersApp: ComponentType;
  export default UsersApp;
}

declare module "settings/App" {
  import { ComponentType } from "react";
  const SettingsApp: ComponentType;
  export default SettingsApp;
}
```

---

## 7. Development Workflow

### 7.1 Prerequisites

- Node.js (v18+ recommended)
- npm

### 7.2 Running the Project

```bash
# From the project root — installs all dependencies in all 4 apps
npm run install:all

# Start all 4 apps concurrently
npm start
```

| App | URL |
|---|---|
| Shell (Host) | http://localhost:3000 |
| Analytics (Remote) | http://localhost:3001 |
| Users (Remote) | http://localhost:3002 |
| Settings (Remote) | http://localhost:3003 |

### 7.3 Type Checking

Run TypeScript checks for all 4 apps:

```bash
# Check a specific app
cd <app> && npx tsc --noEmit

# All apps
cd shell    && npx tsc --noEmit
cd analytics && npx tsc --noEmit
cd users    && npx tsc --noEmit
cd settings && npx tsc --noEmit
```

### 7.4 Developing a Remote Independently

Each remote can be developed in isolation:

```bash
cd analytics
npm install
npm start          # Runs on its port, serves its own index.html
```

The `remoteEntry.js` is available at `http://localhost:3001/remoteEntry.js` for the shell to consume.

### 7.5 Adding a New Micro App

1. **Create the directory** and initialize:
   ```bash
   mkdir reports && cd reports
   npm init -y
   ```

2. **Install dependencies** (copy from an existing remote's `package.json`):
   ```bash
   npm install react react-dom
   npm install --save-dev \
     webpack webpack-cli webpack-dev-server \
     html-webpack-plugin css-loader style-loader \
     ts-loader typescript \
     @babel/core @babel/preset-react @babel/preset-env @babel/preset-typescript \
     @types/react @types/react-dom
   ```

3. **Configure `ModuleFederationPlugin`** in `webpack.config.js`:
   ```js
   new ModuleFederationPlugin({
     name: "reports",
     filename: "remoteEntry.js",
     exposes: { "./App": "./src/App.tsx" },
     shared: {
       react: { singleton: true, eager: true, requiredVersion: "^18.2.0" },
       "react-dom": { singleton: true, eager: true, requiredVersion: "^18.2.0" },
     },
   })
   ```

4. **Add to shell's `types.d.ts`** so TypeScript knows about the remote:
   ```ts
   declare module "reports/App" {
     import { ComponentType } from "react";
     const ReportsApp: ComponentType;
     export default ReportsApp;
   }
   ```

5. **Register the remote** in `shell/webpack.config.js`:
   ```js
   remotes: {
     // ...existing remotes...
     reports: "reports@http://localhost:3004/remoteEntry.js",
   }
   ```

6. **Add the route** in `shell/src/App.tsx`:
   ```tsx
   const ReportsApp = lazy(() => import("reports/App"));
   // ... in JSX:
   <Route path="/reports" element={<RemoteWrapper><ReportsApp /></RemoteWrapper>} />
   ```

7. **Add a NavLink** in the sidebar.

8. **Add the dev script** to root `package.json`:
   ```json
   "start": "concurrently \"npm start --prefix shell\" \"npm start --prefix analytics\" \"npm start --prefix users\" \"npm start --prefix settings\" \"npm start --prefix reports\""
   ```

---

## 8. TypeScript Configuration

Each app has its own `tsconfig.json`. Key options:

```json
{
  "compilerOptions": {
    "target": "ES5",
    "jsx": "react-jsx",
    "strict": true,
    "esModuleInterop": true,
    "allowSyntheticDefaultImports": true,
    "moduleResolution": "Node",
    "isolatedModules": true,
    "skipLibCheck": true
  },
  "include": ["src"],
  "exclude": ["node_modules", "dist"]
}
```

> **Note:** `allowJs: true` is intentionally omitted to enforce strict TypeScript across the codebase.

---

## 9. Deployment Strategy

> **Not implemented in the current codebase.** The following describes the recommended production deployment path.

### 9.1 Build Each Micro App

```bash
# In each app directory
npm run build
```

This produces a `dist/` folder:
- `remoteEntry.js` — the federated module manifest
- `static/` — the micro app's JS/CSS bundles

### 9.2 Serve Remotes from CDN / Static Host

Host each remote's `remoteEntry.js` and `static/` on a CDN (S3 + CloudFront, Azure Blob Storage, Nginx).

### 9.3 Update Host's Remote URLs

In production, update `shell/webpack.config.js`:

```js
remotes: {
  analytics: "analytics@https://cdn.example.com/analytics/remoteEntry.js",
  users:     "users@https://cdn.example.com/users/remoteEntry.js",
  settings:  "settings@https://cdn.example.com/settings/remoteEntry.js",
}
```

### 9.4 Independent Deployment

- Trigger a build for app `X`
- Upload `dist/` to its CDN origin
- **No rebuild of the shell is required** — the shell picks up the new `remoteEntry.js` at runtime

---

## 10. Known Limitations

| Limitation | Status | Mitigation |
|---|---|---|
| No TypeScript | ✅ **Resolved** — TypeScript added to all 4 apps | — |
| No shared state management | 🔴 Not addressed | Custom event bus or URL params |
| No backend/database | 🔴 Not addressed | Add REST/GraphQL API per micro app |
| No authentication/authorization | 🔴 Not addressed | Add auth layer (e.g., Auth0, Cognito) |
| No CI/CD pipeline | 🔴 Not addressed | Add GitHub Actions or similar |
| No testing | 🔴 Not addressed | Add Jest + React Testing Library |
| `remoteEntry.js` fetched at runtime | 🔴 By design | HTTP/2, CDN caching, preload hints |
| Shared React singletons | 🔴 By design | All remotes must use the same React version |

---

## 11. Future Considerations

The following enhancements would move this project toward production readiness:

- [x] **TypeScript** — Added to all apps (ts-loader, tsconfig.json, types.d.ts for MF remotes)
- [ ] **Shared design system** — Extract buttons, inputs, badges into a `ui-components` shared remote
- [ ] **Shared hooks** — Extract `useAuth`, `useTheme` into a `shared-hooks` remote
- [ ] **Unit & Integration Tests** — Add Jest + React Testing Library to all apps
- [ ] **End-to-End Tests** — Add Playwright for cross-app integration tests
- [ ] **Performance monitoring** — Add Webpack Bundle Analyzer per app
- [ ] **Shared API client** — Extract `fetch` wrappers into a shared utility
- [ ] **Remote version negotiation** — Use `ModuleFederationPlugin`'s built-in version compatibility features
- [ ] **Monorepo setup** — Consider Nx or Turborepo to manage shared code and consistent tooling
- [ ] **Feature flags** — Toggle remote visibility without redeploying the shell
- [ ] **Microfrontend composition layer** — Tools like `single-spa` can coordinate remotes that don't share a host

---

## 12. Glossary

| Term | Definition |
|---|---|
| **Module Federation** | A Webpack 5 feature that allows a web app to dynamically load code from another build at runtime |
| **Host (Shell)** | The main application that consumes and renders remote micro apps |
| **Remote** | A separately built application that exposes one or more modules for the host to consume |
| **remoteEntry.js** | A manifest file generated by Webpack that lists what a remote exposes |
| **Singleton shared** | A shared dependency (e.g., React) that all apps use the same instance of |
| **Bootstrap pattern** | The 2-file async pattern (`index.ts` + `bootstrap.tsx`) required for MF loading |
| **types.d.ts** | A TypeScript declaration file that stubs federated remote modules so TS compiler can resolve them |
| **Microfrontend** | An architectural style where independently deployable frontend apps compose a larger application |

---

*This document is the single source of truth for architectural and project decisions. Update this document before making any significant changes to the architecture or tech stack.*
