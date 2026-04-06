# Code Review — Best Practices

## Project context

Webpack 5 Module Federation microfrontend: one host shell + 4 independently deployed remotes. All React 18.2.0, TypeScript strict, Webpack 5.

## React & TypeScript best practices

### Hooks

```
[HIGH] react/hooks- exhaustive-deps — every useCallback/useEffect dependency array must include all referenced values
[HIGH] react-hooks/rules-of-hooks — never call hooks inside loops, conditions, or nested functions
[MEDIUM] react-hooks/rules-of-hooks — avoid calling hooks from regular functions (not an issue in this project yet)
```

**Check `todos/src/App.tsx`:**
- `handleAdd` correctly depends on `inputValue` ✓
- `handleKeyDown` correctly depends on `handleAdd` ✓
- `handleToggle`, `handleDelete`, `handleClearCompleted` have correct empty deps ✓

### State management

```
[MEDIUM] react/state-usememo — computed values derived from state (activeTodos, completedTodos) recalculate on every render; memoize with useMemo if the list grows large
[MEDIUM] react/state-minimal — avoid storing derived data in state; compute on render (current approach is fine for small lists)
```

### Error handling

```
[HIGH] react/error-boundaries — shell/App.tsx has a class ErrorBoundary with getDerivedStateFromError ✓
[HIGH] react/error-boundaries — remote apps have no ErrorBoundary of their own; if a remote throws during render, it propagates to the shell boundary
[MEDIUM] react/error-boundaries — ErrorBoundary.render returns a plain div; consider adding a retry button
```

### Module Federation — React patterns

```
[HIGH] mfe/shared-react — ModuleFederationPlugin.shared must specify singleton: true for react and react-dom to prevent multiple React instances. Check all 5 webpack.config.js files.
[HIGH] mfe/shared-react — eager: true is required so React loads synchronously before remotes try to use it
[HIGH] mfe/shared-react — requiredVersion should pin a major.minor range (^18.2.0) not a caret-only loose range
[HIGH] mfe/bootstrap-pattern — index.ts must dynamically import bootstrap.tsx (not do createRoot directly); this is required by the MF async chunking system
[HIGH] mfe/exposes — each remote must expose exactly one entry: "./App" → "./src/App.tsx"
[HIGH] mfe/remotes — shell must specify the full remote URL (http://localhost:PORT/remoteEntry.js); hardcoded localhost is fine for dev but must be env-driven in prod
[MEDIUM] mfe/type-stubs — shell/src/types.d.ts should declare stub modules for each remote (e.g. declare module "analytics/App") so TypeScript can type-check without loading the remote
[MEDIUM] mfe/lazy — React.lazy is used correctly for all 4 remotes in shell/App.tsx ✓
```

### Webpack build quality

```
[MEDIUM] webpack/mode — all webpack.config.js files hardcode mode: "development"; a production build config is missing
[HIGH] webpack/ts-typecheck — transpileOnly: true disables type checking; for CI use tsc --noEmit in a separate step
[MEDIUM] webpack/fork-ts-checker — add fork-ts-checker-webpack-plugin for parallel type checking in builds
[MEDIUM] webpack/output-clean — output.clean: true should be set for production builds to avoid stale artifacts
[LOW] webpack/source-maps — devtool: "source-map" or "eval-source-map" for dev; omit for prod
```

### Performance

```
[MEDIUM] perf/re-renders — settings/App.tsx calls setSaved inside handleSave without debouncing; rapid submissions can queue multiple saves. A debounce or disabled state on the button would help.
[LOW] perf/lazy-components — shell/App.tsx uses React.lazy for all remotes ✓; no unnecessary synchronous imports found
[LOW] perf/memoization — analytics App.tsx uses static arrays (stats, recentActivity) defined outside the component — no re-creation on each render ✓
```

### TypeScript strictness

```
[MEDIUM] types/any — scan for any explicit `: any` annotations; this project uses strict: true but ts-loader transpileOnly skips these checks
[HIGH] types/exhaustive-switch — all switch statements should have a default case or exhaustive type checking (noFallthroughCasesInSwitch is already on)
[MEDIUM] types/explicit-return — exported functions should have explicit return types for documentation and API clarity
```

## Common issues to flag

1. **Remote URL hardcoding** — `http://localhost:3001` in webpack configs is a dev-only pattern. Flag if seen without a note about env var replacement for prod.
2. **Missing `react-router-dom` in shared MF deps** — shell has react-router-dom as a direct dependency; remotes do not. This is correct for this architecture (shell owns routing) but document the constraint.
3. **No production webpack config** — all apps build in development mode only.
4. **Missing `output.clean`** — webpack output directory may accumulate stale files between builds.

## How to run

Read every `.ts` and `.tsx` file. For webpack configs, read all 5 `webpack.config.js` files. Report each finding with file:line:context.
