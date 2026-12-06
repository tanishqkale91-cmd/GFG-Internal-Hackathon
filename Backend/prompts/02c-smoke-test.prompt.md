# Slice 02c: End-to-end smoke script

- Slice id: 02c-smoke-test
- Branch: feature/backend-smoke
- Depends on: 02b merged into develop
- Report to write: reports/02c-smoke-test.report.md (see AGENTS.md > Reporting)

## Task
Add scripts/smoke.mjs (Node built-in fetch, no new dependencies) that runs the whole backend flow against http://localhost:PORT (PORT from env, default 8000): login as the seeded dispatcher, register a requester and log in, create an emergency as the requester, list vehicles as the dispatcher, assign the nearest available ambulance, PATCH the emergency to completed, and confirm the vehicle is available again. Print PASS/FAIL per step and exit non-zero on the first failure. Add npm script "smoke". Do not change any existing source file.

## Acceptance criteria
1. With seeded users and vehicles and the server running, npm run smoke prints PASS for every step and exits 0.
2. With the server stopped, it exits non-zero with a clear message.

## Report extras
- Paste the full smoke output for both cases.
