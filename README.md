# CES Entitlements UI (`ces-entitlements-ui`)

Frontend Single Page Application for the Central Entitlement Service (CES) proof of concept.

## Prerequisites

- **Node.js:** `22.14` LTS (or newer `22.x` LTS)
- **Backend API:** `../backend-ces` running on `http://localhost:8080`

## Local Development

```bash
npm install
npm run dev
```

- Runs Vite dev server at `http://localhost:5173`.
- Proxies `/api/*` requests to `http://localhost:8080`.
- Check Entitlement is available from a directory row and the edit form. It submits a
  non-mutating simulation; changing the account resolves its channel from the entitlement API.

## Quality Checks

```bash
npm run lint
npm run typecheck
npm test
```

- `npm run lint`: Runs ESLint (`typescript-eslint`, `react-hooks`, `jsx-a11y`) and Prettier format checks.
- `npm run typecheck`: Runs `tsc --noEmit` in strict mode.
- `npm test`: Runs Vitest + React Testing Library + MSW tests with V8 coverage thresholds (>= 80%).
