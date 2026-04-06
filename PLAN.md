# Plan: Add a Todo App as a Module Federation Remote

> **Status:** Planned — awaiting approval

## Context

The `microfrontend-admin/` project is a Webpack 5 Module Federation micro frontend with 4 apps:
- `shell/` (port 3000) — host, React Router v6, lazy-loads remotes
- `analytics/` (port 3001) — remote
- `users/` (port 3002) — remote
- `settings/` (port 3003) — remote

The goal is to add a **new `todos/` remote** at port 3004, expose `./App`, integrate it into the shell, and wire it into the root `npm start` script. Todos persist to `localStorage`.

---

## Implementation Steps

### 1. Create `todos/` remote app

New directory: `todos/`

#### `todos/package.json`
```json
{
  "name": "todos",
  "version": "1.0.0",
  "private": true,
  "scripts": {
    "start": "webpack serve --mode development",
    "build": "webpack --mode production"
  },
  "dependencies": {
    "react": "^18.2.0",
    "react-dom": "^18.2.0"
  },
  "devDependencies": {
    "@types/react": "^18.2.0",
    "@types/react-dom": "^18.2.0",
    "html-webpack-plugin": "^5.5.0",
    "ts-loader": "^9.4.0",
    "typescript": "^5.0.0",
    "webpack": "^5.88.0",
    "webpack-cli": "^5.1.0",
    "webpack-dev-server": "^4.15.0"
  }
}
```

#### `todos/tsconfig.json`
Identical structure to existing remotes — `target: ES2020`, `jsx: react-jsx`, `strict: true`, `module: ESNext`.

#### `todos/webpack.config.js`
- `ModuleFederationPlugin` — `name: "todos"`, `filename: "remoteEntry.js"`, exposes `"./App": "./src/App"`
- `shared`: `react` + `react-dom` singleton (same config as existing remotes)
- `devServer.port: 3004`, `publicPath: "auto"`
- `html-webpack-plugin` with template `./public/index.html`

#### `todos/public/index.html`
Minimal HTML shell (`<div id="root"></div>`).

#### `todos/src/index.ts`
```ts
import("./bootstrap");
```

#### `todos/src/bootstrap.tsx`
Creates `createRoot` on `#root`, renders `<App />` inside `<React.StrictMode>`.

#### `todos/src/App.tsx`
Full todo list component:
- State: `todos: Todo[]` (localStorage-backed via `useEffect`)
- Interface: `Todo { id: number; text: string; completed: boolean }`
- Actions: add, toggle, delete, clear-completed
- Storage key: `"mfe_todos_items"` (prefixed to avoid collisions)
- `useCallback` on all handlers
- CSS classes match the existing admin portal aesthetic

#### `todos/src/styles.css`
Plain CSS matching existing app styles — blue primary buttons, card-based list items, strike-through for completed todos.

---

### 2. Shell integration (3 files)

| File | Change |
|---|---|
| `shell/webpack.config.js` | Add `todos: "todos@http://localhost:3004/remoteEntry.js"` to `remotes` |
| `shell/src/types.d.ts` | Add `declare module "todos/App";` |
| `shell/src/App.tsx` | Add `lazy(() => import("todos/App"))`, `<NavLink to="/todos">`, and `<Route path="/todos">` |

---

### 3. Root `package.json`

Update `start` script to include `"npm run start --prefix todos"`:
```json
"start": "concurrently \"npm run start --prefix shell\" \"npm run start --prefix analytics\" \"npm run start --prefix users\" \"npm run start --prefix settings\" \"npm run start --prefix todos\""
```

---

## File Summary

| File | Action |
|---|---|
| `todos/package.json` | Create |
| `todos/tsconfig.json` | Create |
| `todos/webpack.config.js` | Create |
| `todos/public/index.html` | Create |
| `todos/src/index.ts` | Create |
| `todos/src/bootstrap.tsx` | Create |
| `todos/src/App.tsx` | Create |
| `todos/src/styles.css` | Create |
| `shell/webpack.config.js` | Edit — add `todos` remote |
| `shell/src/types.d.ts` | Edit — add `declare module` |
| `shell/src/App.tsx` | Edit — add lazy, NavLink, Route |
| `package.json` | Edit — add todos to start script |

---

## Verification

1. `npm install --prefix todos`
2. `npm start` from project root — all 5 dev servers start without error
3. `curl -s http://localhost:3004/remoteEntry.js | head -3` — returns webpack container JS
4. Open `http://localhost:3000`, click **Todos** — app renders without errors
5. Add/toggle/delete a todo — all actions work
6. Refresh page — todos persist via localStorage
7. `cd todos && npx tsc --noEmit` — zero TypeScript errors
8. Edit `todos/src/App.tsx`, save — HMR reloads within ~2s
