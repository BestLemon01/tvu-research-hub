# TVU ResearchHub REST API Contract (`/api/v1`)

All JSON responses follow `ApiResponse<T>`:
```json
{
  "status": 200,
  "success": true,
  "message": "...",
  "data": {},
  "requestId": "...",
  "timestamp": "2026-12-05T15:00:00Z"
}
```

## Authentication & Health
- `GET /api/v1/health` — Public health, AI provider/model (`openai-compatible` / `gemini` / `stub`), and `demoMode` flag.
- `GET /api/v1/auth/demo-accounts` — Public list of seeded demonstration accounts (no passwords).
- `POST /api/v1/auth/login` — Returns `{ token, tokenType: "Bearer", expiresInMs, user }`.
- `POST /api/v1/auth/register` — Public self-registration restricted strictly to `PI` role.
- `GET /api/v1/auth/me` — Authenticated user profile and server-computed permission map.

## QĐ 402 Research Projects
- `GET /api/v1/research-projects?mineOnly=false` — Any authenticated role (`PI` strictly isolated to own projects server-side).
- `GET /api/v1/research-projects/{id}` — Any authenticated role (`PI` receives `403` for other PIs' projects).
- `POST /api/v1/research-projects` — `PI`, `RESEARCH_MANAGER`.
- `PUT /api/v1/research-projects/{id}` — Owning `PI` or `RESEARCH_MANAGER` (dossier revision loop after TMP-04).
- `PATCH /api/v1/research-projects/{id}/checklist/{itemCode}` — `RESEARCH_MANAGER` only.
- `POST /api/v1/research-projects/{id}/advance-stage` — `RESEARCH_MANAGER` only (strict 1-stage state machine).
- `POST /api/v1/research-projects/{id}/request-revision` — `RESEARCH_MANAGER` only (Form TMP-04).
- `POST /api/v1/research-projects/{id}/sync-to-journal` — `RESEARCH_MANAGER` only; requires `stage >= NGHIEM_THU` and blocks duplicate syncs.

## 12-Step Journal & Reviewers
- `GET /api/v1/manuscripts` — Any authenticated role.
- `GET /api/v1/reviewers` — Any authenticated role.
- `POST /api/v1/manuscripts` — `PI`, `JOURNAL_MANAGER`.
- `PUT /api/v1/manuscripts/{id}` — Owning `PI` or `JOURNAL_MANAGER` (update Title EN / content).
- `PATCH /api/v1/manuscripts/{id}/step` — `JOURNAL_MANAGER` only (blocks skipping steps such as `1 -> 12`).
- `POST /api/v1/manuscripts/{id}/assign-reviewer` — `JOURNAL_MANAGER` only (enforces `CoiCheckerUtil`: hard-blocks author self-review, requires `acknowledgeCoiWarning=true` for same-unit warnings).
- `POST /api/v1/manuscripts/{id}/publish-doi` — `JOURNAL_MANAGER` only; requires `step >= 10`; transactional Chiều 2 sync updates linked project and upserts QĐ 287 output in `CHO_THAM_DINH` status.
- `GET /api/v1/manuscripts/verify-doi?doi=...` — Any authenticated role (Crossref REST API lookup).

## QĐ 287 & HEMIS
- `GET /api/v1/research-outputs` — Any authenticated role.
- `POST /api/v1/research-outputs` — `PI`, `RESEARCH_MANAGER` (hours computed deterministically on server).
- `POST /api/v1/research-outputs/{id}/approve` — `RESEARCH_MANAGER` only.
- `GET /api/v1/research-outputs/export-csv?sheet=BBKH|NV` — `RESEARCH_MANAGER`, `EXECUTIVE_BOARD` (UTF-8 BOM + CSV Formula Injection defense).

## Dashboard, AI Control Plane, Proposals, Audit & MCP
- `GET /api/v1/dashboard/summary` — `RESEARCH_MANAGER`, `JOURNAL_MANAGER`, `EXECUTIVE_BOARD`.
- `POST /api/v1/ai/analyze` — Role & ownership guarded; runs `PiiGuardUtil`, single validated JSON call, persists `ai_runs`, stages `PENDING` `ai_proposals`.
- `POST /api/v1/ai/extract-document` — `multipart/form-data` extraction for `.docx`, `.pdf`, `.txt`, `.md`, `.csv`.
- `GET /api/v1/ai/runs` — `RESEARCH_MANAGER`, `JOURNAL_MANAGER`, `EXECUTIVE_BOARD`.
- `GET /api/v1/ai-proposals` — `RESEARCH_MANAGER`, `JOURNAL_MANAGER`, `EXECUTIVE_BOARD`.
- `POST /api/v1/ai-proposals/{id}/confirm` — Module-authorized approver (`RESEARCH_MANAGER` for `QD402`, `JOURNAL_MANAGER` for `JOURNAL`).
- `POST /api/v1/ai-proposals/{id}/reject` — Module-authorized approver.
- `GET /api/v1/audit-logs` — `RESEARCH_MANAGER`, `JOURNAL_MANAGER`, `EXECUTIVE_BOARD`.
- `POST /api/v1/mcp` — JSON-RPC 2.0 `tools/list` and `tools/call` (`crossref.verify_doi`, `journal.check_coi`, `qd402.precheck_dry_run`).
