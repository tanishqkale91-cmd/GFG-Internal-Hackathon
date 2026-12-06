# prompts/: Codex task files

Run in this order. One slice = one branch off develop = one PR into develop.

| Order | File | Branch | Needs |
|---|---|---|---|
| 1 | 01a-foundation.prompt.md | feature/backend-foundation | none |
| 2 | 01b-auth.prompt.md | feature/backend-auth | 01a merged |
| 3 | 02a-emergency.prompt.md | feature/emergency-management | 01a, 01b merged |
| 4 | 02b-vehicle-dispatch.prompt.md | feature/vehicle-dispatch | 02a merged |
| 5 | 02c-smoke-test.prompt.md | feature/backend-smoke | 02b merged |

How to run a slice:
1. git checkout develop && git pull && git checkout -b <branch>
2. Tell Codex: "Read AGENTS.md and prompts/<file> and do the task."
3. Check that reports/<slice-id>.report.md exists, then send it to Claude for review before merging.
