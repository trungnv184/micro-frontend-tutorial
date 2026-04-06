# Code Review — Test Coverage

## Project context

This project has **zero tests** and **zero testing frameworks** installed. The STEERING.md explicitly marks this as a gap. The goal of this skill is to:

1. Identify what should be tested (and what currently is not)
2. Recommend a testing strategy tailored to this React + TypeScript + Webpack MF architecture
3. Provide actionable steps to add coverage incrementally

---

## What to test

### Tier 1 — Critical (no tests exist today)

| File | What to test | How |
|---|---|---|
| `todos/src/utils/todoUtils.ts` | `loadTodos` parses valid JSON, returns `[]` on null, returns `[]` on parse error. `saveTodos` stores correct JSON. `nextId` returns 1 for empty array, returns max+1 for non-empty. | Jest unit tests (no React needed) |
| `settings/src/App.tsx` | `update` function correctly creates new settings object. `handleSave` calls `e.preventDefault()` and sets `saved` true. Saved flag auto-resets after 2s. | React Testing Library |
| `shell/src/App.tsx` | `ErrorBoundary` catches thrown errors and renders fallback. Routes navigate correctly. `Navigate` redirects root to `/analytics`. | React Testing Library + MemoryRouter |

### Tier 2 — High value (improves confidence on refactors)

| File | What to test | How |
|---|---|---|
| `todos/src/App.tsx` | Adding a todo appends it. Toggling a todo updates `completed`. Deleting removes the item. Clear completed removes only completed todos. Input trims whitespace. | React Testing Library + userEvent |
| `analytics/src/App.tsx` | Stats grid renders all 4 stat cards. Activity list renders all 5 items. | Shallow render or RTL |

### Tier 3 — Nice to have

| File | What to test | How |
|---|---|---|
| Webpack `ModuleFederationPlugin` config | Verify `shared` block includes `react` and `react-dom` with `singleton: true`. This can be done with a simple Node.js test that loads the webpack config and inspects the plugins array. | Jest (non-browser) |
| `shell/src/types.d.ts` | Verify stub module declarations exist for all 4 remotes. | TypeScript declaration test or a small script |

---

## Recommended testing stack

```
Framework:     Vitest (faster than Jest, native ESM, same API)
UI testing:    @testing-library/react  (accessibility-first, closer to real usage than enzyme)
Type checking: @testing-library/jest-dom  (custom matchers: toBeInTheDocument, toHaveValue...)
Coverage:      @vitest/coverage-v8  (built into Vitest)
```

**Why Vitest over Jest?**
- Same API as Jest — migration path is trivial
- Faster (runs tests in parallel by default)
- Native ESM with no config for Vite-style projects
- `vitest` config is a single `vitest.config.ts` in each app
- Can run all 5 app tests from the root with workspace config

---

## Microfrontend-specific testing notes

### Unit tests — Safe to write, no special concerns
- `todoUtils.ts`: Pure functions, no React, no Webpack — standard unit test.
- Settings and todos component logic can be tested by rendering in isolation.

### Integration tests — Need special handling

When testing a component that imports a federated remote (e.g. shell/App.tsx imports `analytics/App`):
- **Do not** load the real remote — it won't exist in test environment
- **Mock** it: `jest.mock('analytics/App', () => () => <div data-testid="mock-analytics">Mock</div>)`
- This mirrors how webpack's `__mocks__` would work

When testing a remote app in isolation (e.g. `analytics/src/App.tsx`):
- It has no router context by default
- Wrap in `<BrowserRouter>` or `<MemoryRouter>` for NavLink to work
- The shell provides BrowserRouter; remotes should be tested as if they're standalone

### ErrorBoundary testing
```tsx
// Example: how to test the shell ErrorBoundary
const ThrowError = () => { throw new Error('test'); };

render(
  <ErrorBoundary>
    <ThrowError />
  </ErrorBoundary>
);

expect(screen.getByText('Failed to load micro app')).toBeInTheDocument();
```

---

## Coverage targets (recommended)

| Metric | Target | Rationale |
|---|---|---|
| Statements | 70% | Minimum viable coverage |
| Branches | 60% | Catches most branching bugs |
| Functions | 80% | Ensures all utils and handlers are exercised |
| Lines | 70% | Industry baseline for new projects |
| Files | 80% | Every non-trivial file should be tested |

**Current state: 0%** — add at least the Tier 1 tests before any new feature work.

---

## Step-by-step onboarding plan

### Step 1 — Install test deps in one app (todos, as a pilot)
```bash
cd todos
npm install --save-dev vitest @testing-library/react @testing-library/jest-dom
npm install --save-dev @vitest/coverage-v8  # for coverage
```

### Step 2 — Configure vitest
Create `todos/vitest.config.ts`:
```ts
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html'],
    },
  },
});
```

Create `todos/src/test/setup.ts`:
```ts
import '@testing-library/jest-dom';
```

### Step 3 — Add first tests
- `todos/src/test/todoUtils.test.ts` — unit tests for loadTodos, saveTodos, nextId
- `todos/src/test/App.test.tsx` — component tests for todos App

### Step 4 — Add npm script
In `todos/package.json`:
```json
"scripts": {
  "test": "vitest",
  "test:ci": "vitest run --reporter=junit --outputFile=test-results/junit.xml",
  "test:coverage": "vitest run --coverage"
}
```

### Step 5 — Run locally and iterate

### Step 6 — Extend to remaining apps (one at a time)
After todos is stable, repeat Steps 1–4 for: settings → shell → analytics → users.

---

## PR checklist for test coverage

Before merging any PR, verify:

- [ ] New functions have at least one unit test
- [ ] New components have at least one render test
- [ ] User interactions (click, input, keyboard) are tested with userEvent
- [ ] Error paths (catch blocks, validation, empty states) are tested
- [ ] Test file lives next to the file it tests: `src/utils/todoUtils.ts` → `src/utils/__tests__/todoUtils.test.ts`
- [ ] No `describe.skip` or `test.skip` left in submitted code
- [ ] Coverage output reviewed; no file drops below 50% coverage
- [ ] Tests pass in CI before merge (see CI config below)

---

## CI integration (GitHub Actions)

Once tests exist, add `.github/workflows/test.yml`:

```yaml
name: Tests
on: [push, pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    strategy:
      matrix:
        app: [todos, settings, analytics, users, shell]
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'npm'
      - run: npm ci
        working-directory: ${{ matrix.app }}
      - run: npm run test:ci
        working-directory: ${{ matrix.app }}
```

---

## Summary

| Gap | Severity | Action |
|---|---|---|
| No test framework | CRITICAL | Install Vitest + RTL in todos first |
| No unit tests for utils | HIGH | Test todoUtils.ts, settings update fn |
| No component tests | HIGH | Test todos, settings, ErrorBoundary |
| No coverage baseline | MEDIUM | Run coverage on first tests, set thresholds |
| No CI test job | HIGH | Add GitHub Actions workflow |
| No test file structure | MEDIUM | Establish `src/__tests__/` or `src/test/` convention |

## How to run

Read all `.ts`, `.tsx` files in `src/`. For each file, note: does it have a corresponding test file in `__tests__/` or `test/`? Report coverage gaps. Do not block on missing tests — flag them in the review summary.