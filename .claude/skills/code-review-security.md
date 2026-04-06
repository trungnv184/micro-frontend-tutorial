# Code Review — Security

## Project context

This is a client-side React microfrontend admin app. There is no backend, no authentication, and no server-side rendering. Security concerns are primarily: XSS, localStorage exposure, dependency supply chain, and Module Federation remote integrity.

## Severity framework

| Rating | Definition |
|---|---|
| CRITICAL | Actively exploitable — data exfiltration, injection, or remote code execution |
| HIGH | Significant risk if exploited in production |
| MEDIUM | Defensive improvement; exploitable only under specific conditions |
| LOW | Hardening / hygiene — not a current exploit path |
| INFO | Observational, no immediate risk |

---

## localStorage (todos app)

```
[CRITICAL] storage/localstorage-no-sensitive-data — localStorage is shared across all origins on the same browser. Do NOT store PII, tokens, credentials, or session data in localStorage.
  File: todos/src/utils/todoUtils.ts:7
  Context: STORAGE_KEY = 'mfe_todos_items'
  Finding: Storing todo items in localStorage is acceptable for non-sensitive data.
  Status: OK for this use case.

[CRITICAL] storage/localstorage-xss — localStorage data is serialized with JSON.stringify and deserialized with JSON.parse. A single XSS on the page can read all localStorage.
  File: todos/src/utils/todoUtils.ts:13-17
  Finding: loadTodos catches JSON.parse errors and returns []. This prevents crashes but does not prevent XSS if malicious content is rendered.
  Status: OK for dev data; flag if todos gain any user-generated rich content.

[INFO] storage/localstorage-quota — No quota check exists. Very large todo lists may throw QuotaExceededError silently.
  Recommendation: wrap saveTodos in try/catch that handles QuotaExceededError specifically.
```

**Current verdict:** localStorage usage is appropriate for this non-sensitive demo. No action required.

---

## XSS — React's built-in protection

```
[HIGH] xss/no-dangerouslysetinnerhtml — Scan all .tsx files for dangerouslySetInnerHTML.
  Finding: None found across all 5 apps. ✓

[HIGH] xss/default-escape — React escapes all content by default in JSX expressions {value}. Ensure no .innerHTML usage or dangerouslySetInnerHTML is introduced.
  Files to scan: all .tsx files

[MEDIUM] xss/user-content — todos App.tsx renders {todo.text} directly. React escapes this by default. If markdown rendering or innerHTML usage is ever added, flag it immediately.
  File: todos/src/App.tsx:90, 117
```

---

## Module Federation — Remote integrity

```
[HIGH] mfe/remote-url-trust — The shell trusts remoteEntry.js from http://localhost:3001-3004. In production, these remotes must be served over HTTPS and from trusted domains only.
  File: shell/webpack.config.js:47-50
  Finding: Remote URLs are hardcoded as http://localhost:PORT/remoteEntry.js
  Risk: A man-in-the-middle could inject arbitrary code into the remoteEntry.js, which then runs as the application's origin.
  Recommendation: In production, use Subresource Integrity (SRI) hashes on the script tags loading remoteEntry.js, or serve remotes from the same origin behind a CDN with strict CSP headers.
  Severity: CRITICAL in production, LOW in trusted dev environment.

[HIGH] mfe/remote-url-config — Remote URLs must be environment-variable driven, never hardcoded.
  File: shell/webpack.config.js:47-50
  Recommendation: Change to:
    analytics: \`\${process.env.ANALYTICS_REMOTE_URL}/remoteEntry.js\`
    And validate against an allowlist in production.
```

---

## Dependency supply chain

```
[HIGH] supply/no-new-deps — Any new dependency addition should be audited. Check for: unmaintained packages (last publish >2 years), malicious packages (typosquatting), excessive permissions.
  No new deps currently added.

[INFO] supply/known-cves — Run: npm audit (or npm audit --audit-level=high) across all 5 apps periodically.
  Action: Flag if any HIGH or CRITICAL CVEs are reported.

[MEDIUM] supply/lockfile — package-lock.json should exist and be committed for all 5 apps. Verify this is the case.
  Check: each app directory
```

---

## Content Security Policy (CSP)

```
[MEDIUM] csp/none — No CSP header is configured. In production, add a CSP that:
  - Restricts script-src to self and trusted CDN origins
  - Prevents inline scripts (or use nonce/sha for allowed ones)
  - Prevents object-src and worker-src from untrusted sources
  - Prevents frame-src from untrusted remote origins (MF remotes)
  Example (dev, very permissive — tighten for prod):
    Content-Security-Policy: default-src 'self'; script-src 'self' 'unsafe-eval'; frame-src http://localhost:*

[MEDIUM] csp/mf-remotes — When deploying MF remotes in production, frame-src or child-src must explicitly list the trusted remote origins, or the browser will block loading them.
```

---

## React-specific hardening

```
[LOW] react/no-refs — No refs found. ✓ (ref usage is rarely needed in this project)
[LOW] react/default-props — No default props used (React removed them in functional components with TS; no concern here)
[INFO] react/ssr-considerations — No SSR in this project; React's XSS protections via JSX are the only defense. This is fine for a pure client-side app.
```

---

## No backend = no typical server-side risks

These do not apply to this project:
- SQL injection (no DB)
- CSRF (no state-changing server requests)
- Rate limiting (no API)
- Authentication/authorization bypass (no auth)

## Summary findings

| Severity | Count | Top issue |
|---|---|---|
| CRITICAL | 0 | None in current state |
| HIGH | 4 | Remote URL trust, MITM on remoteEntry.js, no SRI, hardcoded localhost |
| MEDIUM | 5 | localStorage quota, CSP missing, no audit lockfile, frame-src |
| LOW | 1 | No refs/abuses found |
| INFO | 3 | Observational notes |

## Top 3 actions before production

1. **Environment-variable driven remote URLs + SRI hashes** — Cannot deploy with hardcoded `localhost` or no integrity check.
2. **Add CSP headers** — Configure at the CDN/reverse proxy level.
3. **Run `npm audit --audit-level=high` across all 5 apps** — Establish a security baseline.

## How to run

Scan all `.ts`, `.tsx`, `.js` files. For webpack configs, specifically check `shell/webpack.config.js` remotes block. For dependency security, assume `npm audit` has been run and check for HIGH/CRITICAL findings.
