# Build a Microfrontend App from Scratch — Step-by-Step Guide

> This guide walks you through building a complete **Webpack 5 Module Federation** microfrontend project from zero. By the end, you'll have a working shell host with multiple independently deployable remote apps.

---

## Overview

You'll build **4 apps** in total:

| App | Role | Port | What it does |
|---|---|---|---|
| `shell` | **Host** | 3000 | Sidebar nav + lazy-loads all remotes |
| `analytics` | **Remote** | 3001 | KPI dashboard with stat cards |
| `users` | **Remote** | 3002 | User table with search |
| `settings` | **Remote** | 3003 | Settings form |

```
Browser
│
└── Shell (3000) ── lazy() ──► Analytics (3001)
                        ── lazy() ──► Users (3002)
                        ── lazy() ──► Settings (3003)
```

---

## Prerequisites

- **Node.js** v18 or higher
- **npm** v9 or higher
- Basic knowledge of React and Webpack

---

## Step 1 — Project Root Setup

Create the project directory:

```bash
mkdir microfrontend-admin
cd microfrontend-admin
npm init -y
```

Install the dev tool for running all servers at once:

```bash
npm install --save-dev concurrently
```

Update `package.json` scripts:

```json
{
  "scripts": {
    "start": "concurrently \"npm start --prefix shell\" \"npm start --prefix analytics\" \"npm start --prefix users\" \"npm start --prefix settings\"",
    "install:all": "npm install --prefix shell && npm install --prefix analytics && npm install --prefix users && npm install --prefix settings"
  }
}
```

---

## Step 2 — Create All App Directories

```bash
mkdir shell analytics users settings
```

Each app will follow the same structure:

```
<app>/
├── public/
│   └── index.html
├── src/
│   ├── index.ts
│   ├── bootstrap.tsx
│   └── App.tsx
├── webpack.config.js
└── package.json
```

---

## Step 3 — Create the Shell (Host) App

### 3.1 — `shell/package.json`

```json
{
  "name": "shell",
  "version": "1.0.0",
  "scripts": {
    "start": "webpack serve --mode development",
    "build": "webpack --mode production"
  },
  "dependencies": {
    "react": "^18.2.0",
    "react-dom": "^18.2.0",
    "react-router-dom": "^6.20.0"
  },
  "devDependencies": {
    "@babel/core": "^7.23.0",
    "@babel/preset-env": "^7.23.0",
    "@babel/preset-react": "^7.22.0",
    "@babel/preset-typescript": "^7.23.0",
    "@types/react": "^18.2.0",
    "@types/react-dom": "^18.2.0",
    "babel-loader": "^9.1.3",
    "css-loader": "^6.8.1",
    "html-webpack-plugin": "^5.5.3",
    "style-loader": "^3.3.3",
    "ts-loader": "^9.5.0",
    "typescript": "^5.3.0",
    "webpack": "^5.89.0",
    "webpack-cli": "^5.1.4",
    "webpack-dev-server": "^4.15.1"
  }
}
```

### 3.2 — `shell/tsconfig.json`

```json
{
  "compilerOptions": {
    "target": "ES5",
    "lib": ["DOM", "DOM.Iterable", "ESNext"],
    "allowJs": true,
    "skipLibCheck": true,
    "esModuleInterop": true,
    "allowSyntheticDefaultImports": true,
    "strict": true,
    "forceConsistentCasingInFileNames": true,
    "noFallthroughCasesInSwitch": true,
    "module": "ESNext",
    "moduleResolution": "Node",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "react-jsx",
    "baseUrl": ".",
    "paths": {}
  },
  "include": ["src"],
  "exclude": ["node_modules", "dist"]
}
```

### 3.3 — `shell/webpack.config.js`

```js
const HtmlWebpackPlugin = require("html-webpack-plugin");
const { ModuleFederationPlugin } = require("webpack").container;

module.exports = {
  entry: "./src/index.ts",
  mode: "development",
  devServer: {
    port: 3000,
    historyApiFallback: true,
    hot: true,
  },
  output: {
    publicPath: "auto",
  },
  module: {
    rules: [
      {
        test: /\.tsx?$/,
        exclude: /node_modules/,
        use: {
          loader: "ts-loader",
          options: {
            transpileOnly: true,
          },
        },
      },
      {
        test: /\.jsx?$/,
        exclude: /node_modules/,
        use: {
          loader: "babel-loader",
          options: {
            presets: ["@babel/preset-react", "@babel/preset-env"],
          },
        },
      },
      {
        test: /\.css$/,
        use: ["style-loader", "css-loader"],
      },
    ],
  },
  plugins: [
    new ModuleFederationPlugin({
      name: "shell",
      remotes: {
        analytics: "analytics@http://localhost:3001/remoteEntry.js",
        users:     "users@http://localhost:3002/remoteEntry.js",
        settings:  "settings@http://localhost:3003/remoteEntry.js",
      },
      shared: {
        react:       { singleton: true, eager: true, requiredVersion: "^18.2.0" },
        "react-dom":  { singleton: true, eager: true, requiredVersion: "^18.2.0" },
      },
    }),
    new HtmlWebpackPlugin({
      template: "./public/index.html",
    }),
  ],
  resolve: {
    extensions: [".tsx", ".ts", ".js", ".jsx"],
  },
};
```

> **Key point:** The `remotes` block tells Webpack where to find the federated modules at runtime. `shared` makes React a singleton — all apps share the same React instance.

### 3.4 — `shell/public/index.html`

```html
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Admin Portal</title>
  </head>
  <body>
    <div id="root"></div>
  </body>
</html>
```

### 3.5 — `shell/src/index.ts`

```ts
// Dynamic import is REQUIRED for Module Federation
// Never use a static import for bootstrap.tsx
import("./bootstrap");
```

### 3.6 — `shell/src/bootstrap.tsx`

```tsx
import React from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";

const root = createRoot(document.getElementById("root") as HTMLElement);
root.render(
  <BrowserRouter>
    <App />
  </BrowserRouter>
);
```

> **Why two files?** Module Federation loads bundles asynchronously. The `index.ts` entry point loads `bootstrap.tsx` dynamically so Webpack can properly split the chunks.

### 3.7 — `shell/src/types.d.ts`

TypeScript doesn't know about modules loaded at runtime by Webpack. Declare stub types so the compiler doesn't complain:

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

> Add a new entry here every time you add a new remote.

### 3.8 — `shell/src/App.tsx`

```tsx
import React, { Suspense, lazy, Component, ReactNode } from "react";
import { Routes, Route, NavLink, Navigate } from "react-router-dom";
import "./styles.css";

// Lazy-load federated remote modules
const AnalyticsApp = lazy(() => import("analytics/App"));
const UsersApp     = lazy(() => import("users/App"));
const SettingsApp  = lazy(() => import("settings/App"));

interface RemoteWrapperProps {
  children: ReactNode;
}

const RemoteWrapper: React.FC<RemoteWrapperProps> = ({ children }) => (
  <Suspense fallback={<div className="loading">Loading...</div>}>
    <ErrorBoundary>{children}</ErrorBoundary>
  </Suspense>
);

interface ErrorBoundaryState {
  hasError: boolean;
}

class ErrorBoundary extends Component<{ children?: ReactNode }, ErrorBoundaryState> {
  constructor(props: {}) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="error-state">
          <h3>Failed to load micro app</h3>
          <p>Make sure the remote application is running.</p>
        </div>
      );
    }
    return this.props.children;
  }
}

const App: React.FC = () => (
  <div className="admin-layout">
    <aside className="sidebar">
      <div className="sidebar-header">
        <h1>Admin Portal</h1>
        <span className="badge">MFE Demo</span>
      </div>

      <nav className="sidebar-nav">
        <NavLink
          to="/analytics"
          className={({ isActive }) => (isActive ? "nav-link active" : "nav-link")}
        >
          Analytics
        </NavLink>
        <NavLink
          to="/users"
          className={({ isActive }) => (isActive ? "nav-link active" : "nav-link")}
        >
          Users
        </NavLink>
        <NavLink
          to="/settings"
          className={({ isActive }) => (isActive ? "nav-link active" : "nav-link")}
        >
          Settings
        </NavLink>
      </nav>
    </aside>

    <main className="main-content">
      <Routes>
        <Route path="/" element={<Navigate to="/analytics" replace />} />
        <Route
          path="/analytics"
          element={<RemoteWrapper><AnalyticsApp /></RemoteWrapper>}
        />
        <Route
          path="/users"
          element={<RemoteWrapper><UsersApp /></RemoteWrapper>}
        />
        <Route
          path="/settings"
          element={<RemoteWrapper><SettingsApp /></RemoteWrapper>}
        />
      </Routes>
    </main>
  </div>
);

export default App;
```

### 3.9 — `shell/src/styles.css`

```css
* { margin: 0; padding: 0; box-sizing: border-box; }

body {
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  background: #f5f6fa;
  color: #2d3436;
}

.admin-layout {
  display: flex;
  height: 100vh;
}

/* Sidebar */
.sidebar {
  width: 240px;
  background: #2d3436;
  color: #fff;
  display: flex;
  flex-direction: column;
  padding: 24px 0;
  flex-shrink: 0;
}

.sidebar-header {
  padding: 0 20px 24px;
  border-bottom: 1px solid #444;
}

.sidebar-header h1 { font-size: 18px; margin-bottom: 4px; }
.badge {
  background: #6c5ce7;
  color: #fff;
  font-size: 10px;
  padding: 2px 8px;
  border-radius: 10px;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.sidebar-nav {
  display: flex;
  flex-direction: column;
  padding: 16px 0;
  flex: 1;
}

.nav-link {
  padding: 12px 20px;
  color: #b2bec3;
  text-decoration: none;
  transition: all 0.2s;
  font-size: 14px;
}

.nav-link:hover { color: #fff; background: #3d3d3d; }
.nav-link.active { color: #fff; background: #6c5ce7; }

/* Main content */
.main-content { flex: 1; overflow-y: auto; padding: 32px; }

/* States */
.loading {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  font-size: 16px;
  color: #636e72;
}

.error-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  color: #d63031;
}
.error-state h3 { margin-bottom: 8px; }
.error-state p  { font-size: 14px; color: #636e72; }
```

---

## Step 4 — Create a Remote App Template

Every remote follows the same pattern. We'll build **3 remotes**: analytics, users, settings.

### 4.1 — Remote `package.json` (copy to each remote)

```json
{
  "name": "<app>-app",
  "version": "1.0.0",
  "scripts": {
    "start": "webpack serve --mode development",
    "build": "webpack --mode production"
  },
  "dependencies": {
    "react": "^18.2.0",
    "react-dom": "^18.2.0"
  },
  "devDependencies": {
    "@babel/core": "^7.23.0",
    "@babel/preset-env": "^7.23.0",
    "@babel/preset-react": "^7.22.0",
    "@babel/preset-typescript": "^7.23.0",
    "@types/react": "^18.2.0",
    "@types/react-dom": "^18.2.0",
    "babel-loader": "^9.1.3",
    "css-loader": "^6.8.1",
    "html-webpack-plugin": "^5.5.3",
    "style-loader": "^3.3.3",
    "ts-loader": "^9.5.0",
    "typescript": "^5.3.0",
    "webpack": "^5.89.0",
    "webpack-cli": "^5.1.4",
    "webpack-dev-server": "^4.15.1"
  }
}
```

### 4.2 — Remote `tsconfig.json` (copy to each remote)

```json
{
  "compilerOptions": {
    "target": "ES5",
    "lib": ["DOM", "DOM.Iterable", "ESNext"],
    "allowJs": true,
    "skipLibCheck": true,
    "esModuleInterop": true,
    "allowSyntheticDefaultImports": true,
    "strict": true,
    "forceConsistentCasingInFileNames": true,
    "noFallthroughCasesInSwitch": true,
    "module": "ESNext",
    "moduleResolution": "Node",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "react-jsx",
    "baseUrl": ".",
    "paths": {}
  },
  "include": ["src"],
  "exclude": ["node_modules", "dist"]
}
```

### 4.3 — Remote `webpack.config.js` — `analytics` (port 3001)

```js
const HtmlWebpackPlugin = require("html-webpack-plugin");
const { ModuleFederationPlugin } = require("webpack").container;

module.exports = {
  entry: "./src/index.ts",
  mode: "development",
  devServer: {
    port: 3001,
    hot: true,
  },
  output: {
    publicPath: "auto",
  },
  module: {
    rules: [
      {
        test: /\.tsx?$/,
        exclude: /node_modules/,
        use: {
          loader: "ts-loader",
          options: { transpileOnly: true },
        },
      },
      {
        test: /\.jsx?$/,
        exclude: /node_modules/,
        use: {
          loader: "babel-loader",
          options: {
            presets: ["@babel/preset-react", "@babel/preset-env"],
          },
        },
      },
      {
        test: /\.css$/,
        use: ["style-loader", "css-loader"],
      },
    ],
  },
  plugins: [
    new ModuleFederationPlugin({
      name: "analytics",
      filename: "remoteEntry.js",            // ← manifest file name
      exposes: { "./App": "./src/App.tsx" }, // ← what the host imports
      shared: {
        react:      { singleton: true, eager: true, requiredVersion: "^18.2.0" },
        "react-dom": { singleton: true, eager: true, requiredVersion: "^18.2.0" },
      },
    }),
    new HtmlWebpackPlugin({
      template: "./public/index.html",
    }),
  ],
  resolve: {
    extensions: [".tsx", ".ts", ".js", ".jsx"],
  },
};
```

### 4.4 — Remote `webpack.config.js` — `users` (port 3002)

Same as above, change:
- `devServer.port: 3002`
- `name: "users"`
- `exposes: { "./App": "./src/App.tsx" }`

### 4.5 — Remote `webpack.config.js` — `settings` (port 3003)

Same as above, change:
- `devServer.port: 3003`
- `name: "settings"`
- `exposes: { "./App": "./src/App.tsx" }`

### 4.6 — Remote `public/index.html` (copy to each remote)

```html
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>App</title>
  </head>
  <body>
    <div id="root"></div>
  </body>
</html>
```

---

## Step 5 — Build Each Remote App

### 5.1 — `analytics/src/index.ts`

```ts
import("./bootstrap");
```

### 5.2 — `analytics/src/bootstrap.tsx`

```tsx
import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App";

const root = createRoot(document.getElementById("root") as HTMLElement);
root.render(<App />);
```

### 5.3 — `analytics/src/App.tsx`

```tsx
import React from "react";
import "./styles.css";

interface StatItem {
  label: string;
  value: string;
  change: string;
  up: boolean;
}

interface ActivityItem {
  id: number;
  text: string;
  time: string;
}

const stats: StatItem[] = [
  { label: "Total Users",    value: "12,584", change: "+8.2%",  up: true  },
  { label: "Revenue",        value: "$84,231", change: "+12.5%", up: true  },
  { label: "Active Sessions",value: "3,847",  change: "-3.1%",  up: false },
  { label: "Conversion",    value: "3.24%",  change: "+0.8%",  up: true  },
];

const activities: ActivityItem[] = [
  { id: 1, text: "New user registered",           time: "2 min ago"   },
  { id: 2, text: "Payment received — $299",        time: "14 min ago"  },
  { id: 3, text: "Report exported",                time: "1 hour ago"  },
  { id: 4, text: "New subscription started",       time: "2 hours ago" },
  { id: 5, text: "Password reset requested",       time: "3 hours ago" },
];

const App: React.FC = () => (
  <div className="analytics">
    <h2>Analytics Dashboard</h2>

    <div className="stats-grid">
      {stats.map((s) => (
        <div key={s.label} className="stat-card">
          <div className="stat-label">{s.label}</div>
          <div className="stat-value">{s.value}</div>
          <div className={`stat-change ${s.up ? "up" : "down"}`}>
            {s.up ? "▲" : "▼"} {s.change}
          </div>
        </div>
      ))}
    </div>

    <div className="activity-section">
      <h3>Recent Activity</h3>
      <ul className="activity-list">
        {activities.map((a) => (
          <li key={a.id} className="activity-item">
            <span className="activity-text">{a.text}</span>
            <span className="activity-time">{a.time}</span>
          </li>
        ))}
      </ul>
    </div>
  </div>
);

export default App;
```

### 5.4 — `analytics/src/styles.css`

```css
.analytics { max-width: 900px; }

.analytics h2 { margin-bottom: 24px; font-size: 22px; color: #2d3436; }

.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 16px;
  margin-bottom: 32px;
}

.stat-card {
  background: #fff;
  border: 1px solid #e9ecef;
  border-radius: 8px;
  padding: 20px;
}

.stat-label  { font-size: 12px; color: #636e72; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 8px; }
.stat-value  { font-size: 28px; font-weight: 700; color: #2d3436; margin-bottom: 4px; }
.stat-change { font-size: 13px; font-weight: 600; }
.stat-change.up   { color: #00b894; }
.stat-change.down { color: #d63031; }

.activity-section h3 { margin-bottom: 12px; font-size: 16px; }

.activity-list {
  list-style: none;
  background: #fff;
  border: 1px solid #e9ecef;
  border-radius: 8px;
  overflow: hidden;
}

.activity-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 14px 20px;
  border-bottom: 1px solid #f1f2f6;
}
.activity-item:last-child { border-bottom: none; }

.activity-text { font-size: 14px; color: #2d3436; }
.activity-time { font-size: 12px; color: #b2bec3; }
```

### 5.5 — `users/src/App.tsx`

```tsx
import React, { useState, ChangeEvent } from "react";
import "./styles.css";

type UserRole  = "Admin" | "Editor" | "Viewer";
type UserStatus = "Active" | "Inactive";

interface User {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  status: UserStatus;
}

const initialUsers: User[] = [
  { id: 1, name: "Alice Johnson",  email: "alice@example.com",  role: "Admin",  status: "Active"   },
  { id: 2, name: "Bob Smith",      email: "bob@example.com",      role: "Editor", status: "Active"   },
  { id: 3, name: "Carol Williams", email: "carol@example.com",    role: "Viewer", status: "Inactive" },
  { id: 4, name: "David Brown",    email: "david@example.com",    role: "Editor", status: "Active"   },
  { id: 5, name: "Eva Davis",      email: "eva@example.com",      role: "Viewer", status: "Active"   },
];

const roleClass: Record<UserRole, string> = {
  Admin:  "role-admin",
  Editor: "role-editor",
  Viewer: "role-viewer",
};

const App: React.FC = () => {
  const [users, setUsers]   = useState<User[]>(initialUsers);
  const [search, setSearch] = useState<string>("");

  const toggle = (id: number): void => {
    setUsers((prev) =>
      prev.map((u) =>
        u.id === id
          ? { ...u, status: u.status === "Active" ? "Inactive" : "Active" }
          : u
      )
    );
  };

  const filtered = users.filter(
    (u) =>
      u.name.toLowerCase().includes(search.toLowerCase()) ||
      u.email.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="users">
      <h2>Users</h2>

      <input
        type="text"
        className="search-bar"
        placeholder="Search by name or email..."
        value={search}
        onChange={(e: ChangeEvent<HTMLInputElement>) => setSearch(e.target.value)}
      />

      <table className="users-table">
        <thead>
          <tr>
            <th>Name</th>
            <th>Email</th>
            <th>Role</th>
            <th>Status</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          {filtered.map((u) => (
            <tr key={u.id}>
              <td>{u.name}</td>
              <td>{u.email}</td>
              <td><span className={`badge ${roleClass[u.role]}`}>{u.role}</span></td>
              <td><span className={`status ${u.status.toLowerCase()}`}>{u.status}</span></td>
              <td>
                <button
                  className={`toggle-btn ${u.status.toLowerCase()}`}
                  onClick={() => toggle(u.id)}
                >
                  {u.status === "Active" ? "Deactivate" : "Activate"}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default App;
```

### 5.6 — `users/src/styles.css`

```css
.users { max-width: 900px; }

.users h2 { margin-bottom: 20px; font-size: 22px; }

.search-bar {
  width: 100%;
  padding: 10px 16px;
  border: 1px solid #dfe6e9;
  border-radius: 6px;
  font-size: 14px;
  margin-bottom: 20px;
  outline: none;
}
.search-bar:focus { border-color: #6c5ce7; }

.users-table {
  width: 100%;
  border-collapse: collapse;
  background: #fff;
  border-radius: 8px;
  overflow: hidden;
  border: 1px solid #e9ecef;
}

.users-table th, .users-table td {
  padding: 12px 16px;
  text-align: left;
  font-size: 14px;
}

.users-table th { background: #f8f9fa; font-size: 12px; text-transform: uppercase; color: #636e72; letter-spacing: 0.5px; }
.users-table tr:not(:last-child) td { border-bottom: 1px solid #f1f2f6; }

/* Badges */
.badge { padding: 2px 10px; border-radius: 12px; font-size: 12px; font-weight: 600; }
.role-admin  { background: #e8daef; color: #6c5ce7; }
.role-editor { background: #dfe6e9; color: #0984e3; }
.role-viewer { background: #f1f2f6; color: #636e72; }

.status { padding: 2px 10px; border-radius: 12px; font-size: 12px; font-weight: 600; }
.status.active   { background: #d4edda; color: #00b894; }
.status.inactive { background: #f8d7da; color: #d63031; }

/* Toggle button */
.toggle-btn {
  padding: 5px 14px;
  border: none;
  border-radius: 5px;
  font-size: 12px;
  cursor: pointer;
  transition: opacity 0.2s;
}
.toggle-btn:hover { opacity: 0.8; }
.toggle-btn.active   { background: #ffeaa7; color: #d63031; }
.toggle-btn.inactive { background: #d4edda; color: #00b894; }
```

### 5.7 — `settings/src/App.tsx`

```tsx
import React, { useState, ChangeEvent, FormEvent } from "react";
import "./styles.css";

type Language  = "en" | "es" | "fr" | "vi";
type Timezone  = "UTC" | "EST" | "PST" | "ICT";

interface Settings {
  siteName: string;
  language: Language;
  darkMode: boolean;
  emailNotifications: boolean;
  pushNotifications: boolean;
  timezone: Timezone;
}

const App: React.FC = () => {
  const [settings, setSettings] = useState<Settings>({
    siteName: "Admin Portal",
    language: "en",
    darkMode: false,
    emailNotifications: true,
    pushNotifications: false,
    timezone: "UTC",
  });
  const [saved, setSaved] = useState<boolean>(false);

  const update = <K extends keyof Settings>(key: K, value: Settings[K]): void => {
    setSettings((prev) => ({ ...prev, [key]: value }));
    setSaved(false);
  };

  const handleSave = (e: FormEvent<HTMLFormElement>): void => {
    e.preventDefault();
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="settings">
      <h2>Settings</h2>

      <form onSubmit={handleSave} className="settings-form">

        <div className="form-group">
          <label>Site Name</label>
          <input
            type="text"
            value={settings.siteName}
            onChange={(e: ChangeEvent<HTMLInputElement>) => update("siteName", e.target.value)}
          />
        </div>

        <div className="form-group">
          <label>Language</label>
          <select
            value={settings.language}
            onChange={(e: ChangeEvent<HTMLSelectElement>) => update("language", e.target.value as Language)}
          >
            <option value="en">English</option>
            <option value="es">Spanish</option>
            <option value="fr">French</option>
            <option value="vi">Vietnamese</option>
          </select>
        </div>

        <div className="form-group">
          <label>Timezone</label>
          <select
            value={settings.timezone}
            onChange={(e: ChangeEvent<HTMLSelectElement>) => update("timezone", e.target.value as Timezone)}
          >
            <option value="UTC">UTC</option>
            <option value="EST">Eastern Time</option>
            <option value="PST">Pacific Time</option>
            <option value="ICT">Indochina Time</option>
          </select>
        </div>

        <div className="toggle-row">
          <label>Dark Mode</label>
          <input
            type="checkbox"
            checked={settings.darkMode}
            onChange={(e: ChangeEvent<HTMLInputElement>) => update("darkMode", e.target.checked)}
          />
        </div>

        <div className="toggle-row">
          <label>Email Notifications</label>
          <input
            type="checkbox"
            checked={settings.emailNotifications}
            onChange={(e: ChangeEvent<HTMLInputElement>) => update("emailNotifications", e.target.checked)}
          />
        </div>

        <div className="toggle-row">
          <label>Push Notifications</label>
          <input
            type="checkbox"
            checked={settings.pushNotifications}
            onChange={(e: ChangeEvent<HTMLInputElement>) => update("pushNotifications", e.target.checked)}
          />
        </div>

        <button type="submit" className="save-btn">
          {saved ? "Saved!" : "Save Settings"}
        </button>

      </form>
    </div>
  );
};

export default App;
```

### 5.8 — `settings/src/styles.css`

```css
.settings { max-width: 600px; }

.settings h2 { margin-bottom: 24px; font-size: 22px; }

.settings-form {
  background: #fff;
  border: 1px solid #e9ecef;
  border-radius: 8px;
  padding: 28px;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.form-group label { font-size: 13px; font-weight: 600; color: #2d3436; }

.form-group input[type="text"],
.form-group select {
  padding: 9px 12px;
  border: 1px solid #dfe6e9;
  border-radius: 6px;
  font-size: 14px;
  outline: none;
}
.form-group input:focus,
.form-group select:focus { border-color: #6c5ce7; }

.toggle-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 0;
  border-top: 1px solid #f1f2f6;
}
.toggle-row label { font-size: 14px; color: #2d3436; }

.toggle-row input[type="checkbox"] {
  width: 40px;
  height: 22px;
  accent-color: #6c5ce7;
  cursor: pointer;
}

.save-btn {
  padding: 11px 24px;
  background: #6c5ce7;
  color: #fff;
  border: none;
  border-radius: 6px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  align-self: flex-start;
  transition: background 0.2s;
}
.save-btn:hover { background: #5b4bc4; }
```

### 5.9 — Remote bootstrap & index files (copy to each remote)

**`users/src/index.ts`** and **`settings/src/index.ts`**:
```ts
import("./bootstrap");
```

**`users/src/bootstrap.tsx`** and **`settings/src/bootstrap.tsx`**:
```tsx
import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App";

const root = createRoot(document.getElementById("root") as HTMLElement);
root.render(<App />);
```

---

## Step 6 — Install All Dependencies

```bash
# From the project root
npm run install:all
```

Or manually:
```bash
cd shell      && npm install
cd analytics  && npm install
cd users      && npm install
cd settings   && npm install
```

---

## Step 7 — Start Everything

```bash
npm start
```

All 4 apps will start simultaneously:

| App | URL |
|---|---|
| Shell | http://localhost:3000 |
| Analytics | http://localhost:3001 |
| Users | http://localhost:3002 |
| Settings | http://localhost:3003 |

Open **http://localhost:3000** — you'll see the admin portal with the sidebar. Clicking nav links lazy-loads the corresponding remote app.

---

## Key Concepts Summary

### How Module Federation Works

```
Shell webpack.config.js
  remotes: {
    analytics: "analytics@http://localhost:3001/remoteEntry.js"
           │               │
           │               └── Hosted by analytics' webpack dev server
           └── "analytics" is the name defined in analytics/webpack.config.js
```

When the shell navigates to `/analytics`:
1. `React.lazy()` triggers `import("analytics/App")`
2. Webpack fetches `http://localhost:3001/remoteEntry.js`
3. Webpack loads `analytics`'s `App` component from its bundle
4. React renders it inside the shell's layout

### Why `eager: true` on shared React?

Without `eager: true`, React is only loaded when a remote is first navigated to — causing a flash. With `eager: true`, React loads upfront, so remotes appear instantly.

### Why `singleton: true`?

Without it, each remote would bundle its own copy of React, tripling the bundle size. `singleton: true` makes all apps share a single React instance.

### Why `types.d.ts`?

Webpack resolves `import("analytics/App")` at runtime. TypeScript can't know what that resolves to at compile time, so `types.d.ts` provides a compile-time stub for type checking.

---

## Troubleshooting

### "Module not found: Error: Can't resolve 'analytics/App'"

Make sure the remote is running (check its webpack dev server is up on its port). If running in production, check that `remoteEntry.js` is accessible at the configured URL.

### Port already in use

```bash
lsof -ti :3000 | xargs kill -9
lsof -ti :3001 | xargs kill -9
lsof -ti :3002 | xargs kill -9
lsof -ti :3003 | xargs kill -9
```

### TypeScript errors on federated imports

Make sure the remote stub is added to `shell/src/types.d.ts` and the file is included in the `include` array of `shell/tsconfig.json`.

### Remote builds but shell shows blank

Check the browser console for errors. Common causes:
- Remote's webpack dev server is not running
- CORS blocking the `remoteEntry.js` fetch (add `headers` to webpack devServer config if needed)
