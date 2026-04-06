# Code Review Skill — Microfrontend Admin

## When to invoke

Invoke this skill when the user asks to review code, runs `/code-review`, or submits a pull request. It delegates to sub-skills for each review dimension.

## Sub-skills (delegate in order)

1. **code-review/conventions** — Coding style, naming, formatting consistency
2. **code-review/best-practices** — React patterns, TypeScript usage, Webpack MF best practices
3. **code-review/security** — Security surface area, localStorage, XSS, dependency hygiene
4. **code-review/test-coverage** — What to test, how to add coverage to this project

## Review targets

All 5 micro apps in this repo:
- `shell/` — Host shell (port 3000), React Router, lazy remote loading, ErrorBoundary
- `analytics/` — KPI stats + activity feed (port 3001)
- `users/` — User table with search (port 3002)
- `settings/` — Settings form (port 3003)
- `todos/` — localStorage-backed todo list (port 3004)

Plus shared configs: `webpack.config.js`, `tsconfig.json`, `package.json`

## Output format

For each issue found, emit:

```
[SEVERITY] <category>/<rule-id> — <file>:<line>
Description: ...
Recommendation: ...
```

Severity: `CRITICAL` | `HIGH` | `MEDIUM` | `LOW` | `INFO`

End with a summary:
- Total issues by severity
- Top 3 priorities to address
- A checklist the author can use to self-review before next PR

## Scope rules

- Do NOT block on missing tests — flag them in the summary but continue the review
- Do NOT require ESLint/Prettier if not yet installed (flag as `INFO`)
- Focus on real bugs, not style preferences
- When in doubt, flag as `MEDIUM` and explain both sides