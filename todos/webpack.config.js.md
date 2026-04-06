# `webpack.config.js` — Line-by-Line Documentation

> File: `todos/webpack.config.js`
> Bundler: Webpack 5 with Module Federation
> Purpose: Build config for the **todos** remote micro-frontend app

---

## 1. Plugin Imports

```js
const HtmlWebpackPlugin = require("html-webpack-plugin");
const { ModuleFederationPlugin } = require("webpack").container;
```

| Line | What it does |
|---|---|
| `require("html-webpack-plugin")` | Imports the `HtmlWebpackPlugin`. It takes your HTML template and injects the final bundled JS/CSS into it automatically. |
| `require("webpack").container` | Accesses Webpack 5's **Container Plugins** — a set of extras that power Module Federation. `ModuleFederationPlugin` lives here. |
| `ModuleFederationPlugin` destructured | The plugin that turns this app into a **remote** (exposable to a host) or a **host** (consumes remotes). |

---

## 2. Root Config Object

```js
module.exports = {
  // ...
};
```

Webpack consumes this object as the build configuration. Everything below is a key inside it.

---

## 3. `entry`

```js
entry: "./src/index.ts",
```

| Concept | Detail |
|---|---|
| **Entry point** | Tells Webpack: "start here to discover the dependency graph." It begins at `./src/index.ts`. |
| **Why `index.ts`?** | In this project, `index.ts` does not mount React directly. It uses the **Async Import Bootstrap Pattern**: `import("./bootstrap")`. This defers the React mount call, which is required for Module Federation's shared singletons to work correctly. |

---

## 4. `mode`

```js
mode: "development",
```

| Value | Effect |
|---|---|
| `"development"` | Enables human-readable bundles, HMR, and dev-friendly errors. Minification is **off**. |
| `"production"` | Enables minification, tree-shaking, and optimization. Used in CI/CD builds. |

> **Note:** `npm start` uses `--mode development` via the `npm run start` script. The production build command (`npm run build`) uses `--mode production`.

---

## 5. `devServer`

```js
devServer: {
  port: 3004,
  hot: true,
},
```

| Property | Value | Purpose |
|---|---|---|
| `port` | `3004` | The todos app runs in isolation on port **3004**. The host shell (port 3000) will load it remotely from here. |
| `hot` | `true` | Enables **Hot Module Replacement** — when you save a file, Webpack swaps the changed module in the browser without a full page reload, preserving app state. |

---

## 6. `output`

```js
output: {
  publicPath: "auto",
},
```

| Property | Purpose |
|---|---|
| `publicPath: "auto"` | Tells Webpack to **automatically determine the public URL** of the output files at runtime. In development with `webpack-dev-server`, this resolves to `http://localhost:3004/`. The remote entry (`remoteEntry.js`) and all chunk files will be served from this base path. `auto` is the recommended value for Module Federation. |

---

## 7. `module`

This section defines **how Webpack transforms different file types** during the build.

```js
module: {
  rules: [
    // Rule 1 — TypeScript files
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
    // Rule 2 — JavaScript files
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
    // Rule 3 — CSS files
    {
      test: /\.css$/,
      use: ["style-loader", "css-loader"],
    },
  ],
},
```

---

### Rule 1 — TypeScript (`ts-loader`)

```js
{
  test: /\.tsx?$/,       // Matches .ts and .tsx files
  exclude: /node_modules/, // Skip everything in node_modules
  use: {
    loader: "ts-loader",  // Transpile TypeScript → JavaScript
    options: {
      transpileOnly: true, // Skip type errors, only transpile. Faster builds.
    },
  },
},
```

| Field | Meaning |
|---|---|
| `test: /\.tsx?$/` | Regex: matches `.ts` and `.tsx` (the `?` makes the second `x` optional). |
| `exclude: /node_modules/` | Don't try to compile third-party packages — they come pre-built. |
| `ts-loader` | The Webpack loader that runs the TypeScript compiler (`tsc`) as part of the build. |
| `transpileOnly: true` | **Skip type checking** at build time. TypeScript errors are only caught by running `tsc --noEmit` separately (which this project does for verification). This makes HMR significantly faster. |

---

### Rule 2 — JavaScript (`babel-loader`)

```js
{
  test: /\.jsx?$/,          // Matches .js and .jsx files
  exclude: /node_modules/,  // Skip third-party packages
  use: {
    loader: "babel-loader", // Transpile modern JS + JSX
    options: {
      presets: [
        "@babel/preset-react",  // JSX → createElement calls
        "@babel/preset-env",    // Modern JS → ES5 compatible output
      ],
    },
  },
},
```

| Preset | What it does |
|---|---|
| `@babel/preset-react` | Converts JSX syntax (`<div>...</div>`) into `React.createElement(...)` calls. Required for `.jsx` files. |
| `@babel/preset-env` | Converts modern JavaScript (ES2015+) into a target compatibility level. With no targets specified, it defaults to `> 0.5%, not dead, not ie 9-11`, which covers modern evergreen browsers. |

> **Note:** `.tsx` files go through `ts-loader` (which also handles JSX via TypeScript's built-in JSX transformer configured in `tsconfig.json`'s `"jsx": "react-jsx"`). The babel rule only fires for `.js` / `.jsx`.

---

### Rule 3 — CSS (`style-loader` + `css-loader`)

```js
{
  test: /\.css$/,
  use: ["style-loader", "css-loader"],
},
```

Webpack processes loaders **right to left** (the array order is reversed internally):

```
.css file
  → css-loader      (reads the CSS file, resolves @import and url())
  → style-loader    (injects the resulting CSS string into the DOM <style> tag)
```

| Loader | Role |
|---|---|
| `css-loader` | Reads the CSS file content, resolves `@import` and `url()` references, returns a JavaScript string. |
| `style-loader` | Takes that string and inserts it as a `<style>` element in the HTML `<head>` at runtime. |

---

## 8. `plugins`

```js
plugins: [
  new ModuleFederationPlugin({ ... }),
  new HtmlWebpackPlugin({ ... }),
],
```

Plugins run **after** modules are processed. They can modify the final bundle, inject HTML, or configure Module Federation.

---

### `ModuleFederationPlugin`

```js
new ModuleFederationPlugin({
  name: "todos",
  filename: "remoteEntry.js",
  exposes: {
    "./App": "./src/App.tsx",
  },
  shared: {
    react: { singleton: true, eager: true, requiredVersion: "^18.2.0" },
    "react-dom": { singleton: true, eager: true, requiredVersion: "^18.2.0" },
  },
}),
```

| Property | Value | Purpose |
|---|---|---|
| `name` | `"todos"` | The **unique name** of this container. Other apps (the host) will reference this name when loading modules from it. |
| `filename` | `"remoteEntry.js"` | The name of the **manifest file** that lists all exposed modules. The host consumes this file to know what this remote offers. Available at `http://localhost:3004/remoteEntry.js`. |
| `exposes` | `{ "./App": "./src/App.tsx" }` | Tells Webpack: "expose the `App` export from `./src/App.tsx` as the module path `todos/App`." The host can now `import("todos/App")`. |
| `shared` | `{ react, "react-dom", ... }` | Marks packages as **shared dependencies**. If the host already has them loaded, this remote will reuse the host's copy instead of bundling its own. This keeps bundles small and prevents duplicate React instances. |

#### `shared` config deep-dive

```js
shared: {
  react: { singleton: true, eager: true, requiredVersion: "^18.2.0" },
  "react-dom": { singleton: true, eager: true, requiredVersion: "^18.2.0" },
},
```

| Option | Meaning |
|---|---|
| `singleton: true` | Only **one** instance of this package is allowed across the whole app (host + all remotes). Prevents `Invalid hook call` errors. |
| `eager: true` | Load this shared package **without** waiting for a dynamic import. Required because the host shell loads synchronously at startup. Without `eager: true`, the shared modules would only load after a dynamic `import()` call, which is too late for the host. |
| `requiredVersion` | Declares a semver range. Webpack ensures all apps use a compatible version. Mismatches are warned or the version closest to all requirements is selected. |

---

### `HtmlWebpackPlugin`

```js
new HtmlWebpackPlugin({
  template: "./public/index.html",
}),
```

| Option | Purpose |
|---|---|
| `template` | Points to `./public/index.html`. `HtmlWebpackPlugin` reads this file and injects the final `<script src="main.js">` tag into it automatically. The output is a complete, deployable `index.html` in the `dist/` folder. |

---

## 9. `resolve`

```js
resolve: {
  extensions: [".tsx", ".ts", ".js", ".jsx"],
},
```

| Concept | Detail |
|---|---|
| **Purpose** | When Webpack encounters `import("./App")` without an extension, it tries each extension in order until one resolves. |
| **Order matters** | Webpack uses the first match. Listing `tsx` before `ts` ensures `.tsx` files are matched before plain `.ts` files. |
| **Result** | You can write `import App from "./App"` and Webpack automatically finds `./App.tsx`. No explicit extensions needed. |

---

## How It All Fits Together

```
webpack-dev-server starts on port 3004
        │
        ▼
  Entry: ./src/index.ts
        │  (dynamic import)
        ▼
  bootstrap.tsx → mounts <App /> into #root
        │
        ▼
  Webpack processes all imports:
    • .tsx  → ts-loader  (TypeScript + JSX)
    • .jsx  → babel-loader
    • .css  → css-loader + style-loader
    • node_modules → skipped
        │
        ▼
  ModuleFederationPlugin:
    • Bundles ./src/App.tsx as "todos/App"
    • Generates remoteEntry.js manifest
    • Shares react/react-dom singletons
        │
        ▼
  HtmlWebpackPlugin:
    • Reads ./public/index.html
    • Injects <script src="remoteEntry.js">
    • Writes final index.html to memory / dist
        │
        ▼
  Browser receives:
    • http://localhost:3004/              → index.html
    • http://localhost:3004/remoteEntry.js → manifest (exposed modules)
    • http://localhost:3000/todos         → host loads todos remotely
```
