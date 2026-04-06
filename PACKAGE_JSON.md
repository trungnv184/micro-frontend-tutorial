# Understanding `package.json` — Structure, Fields & Dependency Setup

---

## 1. Anatomy of a `package.json`

```json
{
  "name": "todos",                 // Package identity
  "version": "1.0.0",              // Semantic version
  "private": true,                  // Prevents accidental publish to npm
  "scripts": { ... },              // CLI shortcuts
  "dependencies": { ... },         // Required at runtime
  "devDependencies": { ... }       // Required only at build time
}
```

---

## 2. Field by Field

### `"name"` — Identity

```json
"name": "todos"
```

The npm registry uses this to identify your package. In a monorepo like this one, each app has its own `package.json` with its own name:

| App | `name` in `package.json` |
|---|---|
| Remote | `"todos"` |
| Host | `"shell"` |
| Root | `"microfrontend-admin"` |

---

### `"version"` — Semantic Versioning

```json
"version": "1.0.0"
```

Format: `MAJOR.MINOR.PATCH`

| Number | When to increment |
|---|---|
| `MAJOR` | Breaking changes |
| `MINOR` | New features (backward-compatible) |
| `PATCH` | Bug fixes (backward-compatible) |

In this project, version is primarily informational since all apps are `"private": true` — they are never published to npm.

---

### `"private"` — Publishing Guard

```json
"private": true
```

Setting this to `true` prevents `npm publish` from accidentally publishing this package to the public (or any) npm registry. **Always set `"private": true`** for apps and internal libraries — it's a safety net.

---

## 3. `dependencies` vs `devDependencies`

This is the most commonly misunderstood distinction.

### `dependencies` — Required at **runtime**

```json
"dependencies": {
  "react": "^18.2.0",
  "react-dom": "^18.2.0"
}
```

These packages are **imported in your source code** and are **required when the app runs in the browser**. Without them, the app crashes.

**When installing on a production server** (e.g. after `git clone` on a new machine):
```bash
npm install        # installs BOTH dependencies AND devDependencies
npm ci             # installs ONLY dependencies (faster, locked versions)
```

**On CI/CD / production deployment**, `devDependencies` are skipped:
```bash
npm install --production   # or npm ci --omit=dev
```

### `devDependencies` — Required at **build time only**

```json
"devDependencies": {
  "webpack": "^5.89.0",
  "ts-loader": "^9.5.0",
  "typescript": "^5.3.0"
}
```

These packages are only needed to **build** the app. Once the production bundle is generated, they are no longer needed. A production server only needs the bundled JS — not Webpack, TypeScript, or Babel.

```
Browser runs app
────────────────────
✅ react           ← needed (in dependencies)
✅ react-dom       ← needed (in dependencies)
❌ webpack         ← NOT needed (devDependency — stays on your machine)
❌ typescript      ← NOT needed (devDependency — compiled away at build time)
```

---

### `^` (Caret) — Version Range

```json
"react": "^18.2.0"
```

The `^` means: **"Accept any version from 18.2.0 up to, but not including, the next major version (19.0.0)"**. So `^18.2.0` matches `18.2.0`, `18.3.0`, `18.99.9`.

| Prefix | What it allows |
|---|---|
| `^18.2.0` | `18.2.0 ≤ x < 19.0.0` — **use this for most packages** |
| `~18.2.0` | `18.2.0 ≤ x < 18.3.0` — more conservative |
| `18.2.0` | Exact version only — locked |
| `*` | Any version — **never use in production** |

**Why use `^`?** It lets you get bug fixes and security patches automatically via `npm update`, while avoiding accidentally breaking your app with a major version bump.

---

## 4. `dependencies` Explained

### React and React DOM

```json
"dependencies": {
  "react": "^18.2.0",
  "react-dom": "^18.2.0"
}
```

| Package | Role |
|---|---|
| `react` | Core library — defines `useState`, `useEffect`, `Component`, `React.FC`, etc. |
| `react-dom` | Browser-specific rendering. Provides `createRoot` and renders React components to the actual DOM. |

> **Why both?** React core (`react`) is also used by React Native (mobile). `react-dom` is the browser-specific renderer. They are separate packages so the core stays platform-agnostic.

---

## 5. `devDependencies` Explained

### Bundler

```json
"webpack": "^5.89.0",
"webpack-cli": "^5.1.4",
"webpack-dev-server": "^4.15.1"
```

| Package | Role |
|---|---|
| `webpack` | The **bundler** — reads all JS/TS/CSS imports, resolves the dependency graph, and outputs optimized static files. |
| `webpack-cli` | The **command-line interface** for Webpack. `webpack --mode production` and `webpack serve` both use it. |
| `webpack-dev-server` | A **development HTTP server** with built-in HMR. Used by `npm start`. It runs Webpack in watch mode and serves files via an in-memory dev server on the configured port. |

**What happens when you run `npm start`?**

```bash
npm start
    ↓
Runs: webpack serve --mode development
    ↓
webpack-cli reads webpack.config.js
    ↓
webpack-dev-server spins up HTTP server on port 3004
    ↓
Webpack compiles everything in-memory
    ↓
Browser loads http://localhost:3004
```

---

### TypeScript

```json
"typescript": "^5.3.0",
"ts-loader": "^9.5.0",
"@types/react": "^18.2.0",
"@types/react-dom": "^18.2.0"
```

| Package | Role |
|---|---|
| `typescript` | The **TypeScript compiler** (`tsc`). `ts-loader` uses it internally to type-check and transpile `.ts` / `.tsx` files. |
| `ts-loader` | Webpack **loader** that calls the TypeScript compiler (`tsc`) as part of the build pipeline. |
| `@types/react` | **TypeScript type definitions** for the `react` package. React ships JS but not TypeScript types — `@types/*` packages fill that gap. |
| `@types/react-dom` | Same as above, for `react-dom`. |

> **Why separate `@types/*` packages?** The `react` package itself is plain JavaScript (`.js` files). TypeScript doesn't know the shape of `React.useState` or `React.FC` unless you install the community-maintained type definitions from DefinitelyTyped.

---

### Babel

```json
"@babel/core": "^7.23.0",
"@babel/preset-env": "^7.23.0",
"@babel/preset-react": "^7.22.0",
"babel-loader": "^9.1.3"
```

| Package | Role |
|---|---|
| `@babel/core` | The **Babel compiler** — the engine that transforms code. |
| `@babel/preset-env` | Preset that **auto-selects which JS transforms** to apply based on your target browsers. |
| `@babel/preset-react` | Preset that **transforms JSX syntax** into `React.createElement(...)` calls. |
| `babel-loader` | Webpack **loader** that runs Babel as part of the build pipeline. |

**Why both Babel and TypeScript?**

| Tool | Job |
|---|---|
| **TypeScript (`ts-loader`)** | Type-checks (disabled via `transpileOnly: true`) and transpiles `.ts` / `.tsx` → ES5+ JS. Handles type erasure automatically. |
| **Babel (`babel-loader`)** | Handles `.js` / `.jsx` files that TypeScript is not involved with. Also used by some projects as the transpiler for `.tsx` files instead of `ts-loader`. |

In this project:
- `.tsx` files → `ts-loader` (TypeScript handles JSX via `"jsx": "react-jsx"` in `tsconfig.json`)
- `.jsx` files → `babel-loader` (Babel handles JSX via `@babel/preset-react`)
- `.js` files → `babel-loader` (Babel handles modern JS via `@babel/preset-env`)

---

### CSS Loaders

```json
"css-loader": "^6.8.1",
"style-loader": "^3.3.3"
```

| Package | Role |
|---|---|
| `css-loader` | Reads CSS files, resolves `@import` and `url()`, returns CSS as a JavaScript string. |
| `style-loader` | Takes that string and injects it as a `<style>` tag in the browser's `<head>` at runtime. |

---

### HTML Plugin

```json
"html-webpack-plugin": "^5.5.3"
```

Automatically generates an `index.html` that references the bundled JS. Without it, you'd have to manually add `<script src="main.js">` to your HTML after every build.

---

## 6. `scripts` — CLI Shortcuts

```json
"scripts": {
  "start": "webpack serve --mode development",
  "build": "webpack --mode production"
}
```

`npm run` lets you run any script defined here. The two built-in scripts have shorthand:

```bash
npm start     # same as: npm run start
npm test      # same as: npm run test
```

| Script | What it runs | When to use |
|---|---|---|
| `npm start` | `webpack serve --mode development` | Local development with HMR |
| `npm run build` | `webpack --mode production` | Production build (outputs to `dist/`) |

---

## 7. Installing All Dependencies from Scratch

### Step 1 — Understanding the project structure

```
microfrontend-admin/          ← root workspace
├── package.json              ← runs all apps together (concurrently)
├── shell/                    ← host app (port 3000)
│   └── package.json
├── analytics/                ← remote app (port 3001)
│   └── package.json
├── users/                    ← remote app (port 3002)
│   └── package.json
├── settings/                 ← remote app (port 3003)
│   └── package.json
└── todos/                    ← remote app (port 3004)
    └── package.json
```

Each app has its **own `node_modules/`** and **own `package-lock.json`**. They are independent workspaces.

---

### Step 2 — Fresh install for a single app

```bash
# Navigate to the app
cd todos

# Install only that app's dependencies
npm install
```

This reads `todos/package.json`, downloads every package from npm, and places them in `todos/node_modules/`.

---

### Step 3 — Install all apps at once

```bash
# From the root, run the install:all script
npm run install:all
```

Which internally runs:
```bash
npm install --prefix shell
npm install --prefix analytics
npm install --prefix users
npm install --prefix settings
npm install --prefix todos
```

---

### Step 4 — Start everything with one command

```bash
# From the root
npm start
```

Runs `concurrently` which starts all 5 dev servers simultaneously:

```
concurrently running:
  shell:     http://localhost:3000
  analytics: http://localhost:3001
  users:     http://localhost:3002
  settings:  http://localhost:3003
  todos:     http://localhost:3004
```

---

### Step 5 — Production build (for deployment)

```bash
# Build all apps
npm run build --prefix todos
npm run build --prefix analytics
npm run build --prefix users
npm run build --prefix settings
npm run build --prefix shell
```

Each produces a `dist/` folder with minified, optimized output.

---

## 8. `package-lock.json` — Exact Dependency Versions

After running `npm install`, a `package-lock.json` file is generated automatically.

```
todos/node_modules/
├── .package-lock.json   ← records exact resolved versions
package-lock.json        ← only in root if using npm workspaces
```

### What it does

When you run `npm install` with a `package-lock.json` present, npm installs the **exact same versions** as when the lockfile was generated. This guarantees every developer and CI server gets bit-for-bit identical dependencies.

### When to update

```bash
# Update all packages to latest allowed by ^ range
npm update

# Update a specific package
npm update react

# Install latest matching ^ AND update lockfile
npm install react@latest
```

### When to ignore lockfiles in git

Never commit `node_modules/` — always ignore it:
```bash
# .gitignore
node_modules/
```

Commit `package-lock.json` — it's your reproducible build guarantee.

---

## 9. Common `npm` Commands Reference

```bash
# Install dependencies (reads package.json + package-lock.json)
npm install

# Install a new production dependency
npm install react-router-dom

# Install a new dev dependency
npm install --save-dev webpack-bundle-analyzer

# Uninstall a dependency
npm uninstall react-router-dom

# Run a script defined in package.json
npm run start
npm run build

# List installed packages
npm list

# List outdated packages
npm outdated

# Clean node_modules and reinstall fresh
rm -rf node_modules
npm install

# Clean cache (fixes weird install issues)
npm cache clean --force
```
