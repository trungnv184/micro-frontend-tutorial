# Code Review — Coding Conventions

## Project context

- **Language:** TypeScript (strict mode) across all 5 apps
- **JSX transform:** `react-jsx` — no `import React from "react"` needed in `.tsx` files
- **Style:** Plain CSS, scoped class prefixes (e.g. `.todos`, `.analytics`, `.settings-app`)
- **Build:** Webpack 5 with `ts-loader` + `babel-loader`; `transpileOnly: true` in dev
- **No ESLint / Prettier installed** — flag absence as `INFO`

## Conventions to check

### TypeScript

| Rule | Good | Bad |
|---|---|---|
| Strict mode is on | `strict: true` in tsconfig | Implicit `any`, unchecked strictness |
| `React.FC` usage | `const App: React.FC = () =>` | Inconsistent: some files use it, others use plain arrow `const App = () =>` |
| Named imports | `import { useState } from "react"` | `import React from "react"` (unless using `React.Something`) |
| Type imports | `import type { Todo } from "..."` | `import { Todo } from "..."` (runtime vs compile-time) |
| Typed event handlers | `ChangeEvent<HTMLInputElement>` | `any` for event params |
| Explicit return types for utils | `export const loadTodos = (): Todo[] =>` | Inferred-only return types on exported fns |

### React component patterns

| Rule | Notes |
|---|---|
| Functional components only | No class components (except the ErrorBoundary — document why) |
| `useCallback` for handlers passed as props | Check todos/App.tsx — handlers are already `useCallback`'d ✓ |
| Inline arrow functions in JSX | Flag if >3 inline fns per component (extract to named vars or hooks) |
| `key` prop | Must be stable and unique; array index is ok only when items are never reordered/deleted |
| `htmlFor` on `<label>` | Not `for` attribute — accessibility |

### Naming conventions

```
Component files: PascalCase — App.tsx, ErrorBoundary.tsx
Util files:      camelCase — todoUtils.ts, apiClient.ts
CSS class names:  kebab-case with app prefix — .todos-input, .stat-card
Interfaces:       PascalCase, no "I" prefix — Todo, UserProfile, Settings
Constants:        SCREAMING_SNAKE_CASE if truly global — STORAGE_KEY in todoUtils ✓
```

### File structure

- `src/index.ts` — dynamic import bootstrap (MF requirement)
- `src/bootstrap.tsx` — `createRoot().render()`
- `src/App.tsx` — only component exported; drives the whole app
- `src/utils/` — pure utility functions (optional)
- `src/types.ts` or `src/types.d.ts` — shared interfaces (optional)

Flag if any app has logic split across multiple files with no clear structure.

### Webpack config conventions

- `mode: "development"` only — flag absence of a separate prod config
- `transpileOnly: true` acceptable in dev; add `fork-ts-checker-webpack-plugin` for background type checking in prod
- `ModuleFederationPlugin.shared` must use `singleton: true, eager: true` for React
- Remote URLs in `shell/webpack.config.js` must use `localhost` in dev but should be environment-variable driven for prod

### CSS

- Class prefixes match the app name (`.todos-*`, `.analytics-*`, `.settings-app-*`)
- No `!important` flags
- No inline styles except dynamic values

## How to run

Scan all `.ts`, `.tsx`, `.js` files and `.css` files in the 5 apps. Report each violation with file:line.

## Known deviations in this codebase

- `shell/src/App.tsx` uses `React.FC`; other apps use plain arrow `const App = () =>` — flag inconsistency as `MEDIUM`
- `analytics/src/App.tsx` uses index `i` as key for activity list — acceptable (static data, never reordered)
- `webpack.config.js` uses CommonJS `require()` in an ESM-era project — acceptable but note it
