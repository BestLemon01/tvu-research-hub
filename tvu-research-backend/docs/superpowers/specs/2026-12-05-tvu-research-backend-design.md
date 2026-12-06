# TVU ResearchHub Enterprise Backend — Design Specification

**Date:** 2026-12-05
**Location:** `c:\QuanNewData\Pj cua me\tvu-research-backend`
**Frontend Reused:** `c:\QuanNewData\Pj cua me\ứng-dụng-ai-trong-quản-lý-và-công-bố-đề-tài-kh&cn-cấp-trường`

---

## 1. Intent & Context

Replace the stateless Google AI Studio Express proxy (`server.ts`) and browser-only `useState` mock data with a production-structured **Spring Boot 3.5.5** enterprise backend that reuses the existing React frontend with minimal surgical wiring.

The design combines:
- **Enterprise conventions from `cbrn-system-backend`:** Swagger/OpenAPI 3.0 Bearer JWT configuration, centralized `RoleConstants`, `BaseAuditEntity` with soft-delete metadata, `GlobalExceptionHandler`, comprehensive `MockMvc` security and workflow integration tests, Apache POI document support, and H2 (`MODE=PostgreSQL`) + PostgreSQL portability.
- **Technical standards from `rikkei-master-flow` (Course 141 Spring Boot RESTful API):** Gradle Wrapper (`9.5.1`), Spring Data JPA repositories, strict DTO/Entity separation, unified `ApiResponse<T>`, Lombok `@Slf4j` + MDC `requestId` structured logging, Spring Security 6 Lambda DSL + JJWT `0.12.6`, and Servlet-boundary `JwtAuthenticationEntryPoint` (401 JSON) + `CustomAccessDeniedHandler` (403 JSON).
- **Explicit non-student style:** Production-oriented enterprise documentation, clean modular naming, and complete verification (no homework constraints such as `no commit` or omitting README/contracts).

---

## 2. Goals, Non-Goals & Anti-Goals

### Goals
1. Persistent relational storage (H2 file mode `./data/tvu_research` in `MODE=PostgreSQL`; PostgreSQL driver ready for drop-in switch).
2. Real stateless JWT authentication (BCrypt passwords, JJWT 0.12.6 HS256 >= 256-bit secret) and server-enforced RBAC for 4 university roles (`PI`, `RESEARCH_MANAGER`, `JOURNAL_MANAGER`, `EXECUTIVE_BOARD`) plus resource ownership checks for `PI`.
3. Strict AI control plane:
   - Deterministic business rules (QĐ 287 hour calculation, deadline/overdue math, COI detection, Crossref DOI verification, HEMIS CSV generation) execute exclusively in Java code, never delegated to an LLM.
   - Server-owned data context: backend reads DB records directly for AI analysis instead of trusting client-constructed rules or dashboard snapshots.
   - `PiiGuardService` masks phone numbers, emails, citizen IDs (CCCD/CMND), and bank account numbers before any external LLM request and logs redaction metrics.
   - Single structured JSON LLM call validated with Jackson + Bean Validation (eliminating duplicate parallel calls and silent error swallowing).
   - `dry_run -> AiProposalEntity (PENDING) -> human confirm` workflow so AI cannot mutate domain state directly.
   - Immutable `AiRunEntity` + `AuditLogEntity` trails and `IAiGateway` abstraction (`GeminiAiGatewayImpl` + `StubAiGatewayImpl`) for deterministic automated testing.
4. Real `.docx` (Apache POI), `.pdf` (Apache PDFBox), `.txt`, and `.md` document text extraction on upload.
5. Lightweight JSON-RPC MCP endpoint (`/api/v1/mcp`) exposing `tools/list` and `tools/call` (`crossref.verify_doi`, `qd402.precheck_dry_run`, `journal.check_coi`) to align with the competition architecture slides without unstable SDK dependencies.
6. Automated JUnit 5 + `MockMvc` test suite proving RBAC, state machines, transactional 2-way sync, CSV formula-injection defense, PII guard, and AI error/injection resilience.

### Non-Goals
- Live integration with an external OJS production server (represented cleanly as an internal workflow/adapter boundary).
- Microservices split (Eureka/Kafka/Redis) — intentionally a clean Modular Monolith for 12-hour delivery reliability.
- TTS audio synthesis endpoint (`/api/ai/tts`) — omitted from required backend scope to keep focus on core workflows and security.

### Anti-Goals
- Never allow AI output to directly modify projects, manuscripts, or QĐ 287 approval states without an authorized human confirmation call.
- Never leak `passwordHash`, raw stack traces, or unmasked PII to API responses or external LLM APIs.
- Never allow frontend role switching to bypass real JWT authentication and backend `@PreAuthorize` enforcement.

---

## 3. Architecture & Approaches Considered

| Approach | Summary | Decision |
|---|---|---|
| **Java Modular Monolith (Selected)** | Spring Boot 3.5.5, Gradle 9.5.1 Wrapper, Java 17 (runs on default PATH JDK 17 and IntelliJ JDK 21), H2 File (`MODE=PostgreSQL`), JPA, Spring Security 6 + JJWT 0.12.6, `RestClient` for Gemini & Crossref. | **Selected.** Zero native/Docker setup friction, leverages cached Gradle 9.5.1 + Spring Boot 3.5.5 artifacts on host, clean enterprise layers, fits 12h deadline with full test coverage. |
| **Spring AI + Local PostgreSQL** | Same as above plus `spring-ai` starters and local Postgres install. | **Rejected.** No Docker/Postgres installed on host; Spring AI version churn risks 3–4h dependency debugging inside a 12h window. |
| **Node.js / Express Rewrite** | Keep Node 24 + `node:sqlite`. | **Rejected.** User explicitly chose Java backend following `cbrn-system-backend` + Rikkei Spring Boot standards. |

---

## 4. Technical Design

### 4.1 Package Structure (`com.tvu.research`)
```text
tvu-research-backend/
├── build.gradle
├── settings.gradle
├── gradlew / gradlew.bat / gradle/wrapper/
├── src/main/java/com/tvu/research/
│   ├── TvuResearchApplication.java
│   ├── config/
│   │   ├── AiProperties.java
│   │   ├── DataInitializer.java
│   │   ├── OpenApiConfig.java
│   │   └── SecurityConfig.java
│   ├── security/
│   │   ├── AiRateLimitFilter.java
│   │   ├── CustomAccessDeniedHandler.java
│   │   ├── JwtAuthenticationEntryPoint.java
│   │   ├── JwtAuthenticationFilter.java
│   │   ├── JwtTokenProvider.java
│   │   ├── RequestCorrelationFilter.java
│   │   ├── RoleConstants.java
│   │   └── UserPrincipal.java
│   ├── entity/
│   │   ├── BaseAuditEntity.java
│   │   ├── enums/ (UserRole, Qd402Stage, ChecklistStatus, Qd287Category, AuthorRole, HemisSheet, OutputStatus, AiTaskType, ProposalStatus, AiRunStatus)
│   │   ├── UserEntity.java
│   │   ├── ResearchProjectEntity.java
│   │   ├── ProjectChecklistItemEntity.java
│   │   ├── JournalManuscriptEntity.java
│   │   ├── ReviewerEntity.java
│   │   ├── ResearchOutputEntity.java
│   │   ├── AuditLogEntity.java
│   │   ├── AiRunEntity.java
│   │   └── AiProposalEntity.java
│   ├── repository/
│   │   ├── UserRepository.java
│   │   ├── ResearchProjectRepository.java
│   │   ├── JournalManuscriptRepository.java
│   │   ├── ReviewerRepository.java
│   │   ├── ResearchOutputRepository.java
│   │   ├── AuditLogRepository.java
│   │   ├── AiRunRepository.java
│   │   └── AiProposalRepository.java
│   ├── dto/
│   │   ├── ApiResponse.java
│   │   ├── PageMetadata.java
│   │   ├── request/ (...)
│   │   └── response/ (...)
│   ├── exception/
│   │   ├── ApiException.java
│   │   ├── ResourceNotFoundException.java
│   │   ├── BusinessRuleException.java
│   │   ├── AiGatewayException.java
│   │   └── GlobalExceptionHandler.java
│   ├── util/
│   │   ├── CoiCheckerUtil.java
│   │   ├── CsvExportUtil.java
│   │   ├── PiiGuardUtil.java
│   │   └── Qd287CalculatorUtil.java
│   ├── service/
│   │   ├── IAuthService.java / impl/AuthServiceImpl.java
│   │   ├── IProjectService.java / impl/ProjectServiceImpl.java
│   │   ├── IJournalService.java / impl/JournalServiceImpl.java
│   │   ├── IQd287HemisService.java / impl/Qd287HemisServiceImpl.java
│   │   ├── IDashboardService.java / impl/DashboardServiceImpl.java
│   │   ├── IAuditService.java / impl/AuditServiceImpl.java
│   │   ├── IDocumentExtractService.java / impl/DocumentExtractServiceImpl.java
│   │   ├── ICrossrefService.java / impl/CrossrefServiceImpl.java
│   │   ├── IAiGateway.java / impl/GeminiAiGatewayImpl.java / impl/StubAiGatewayImpl.java
│   │   ├── IAiOrchestratorService.java / impl/AiOrchestratorServiceImpl.java
│   │   ├── IAiProposalService.java / impl/AiProposalServiceImpl.java
│   │   └── IMcpService.java / impl/McpServiceImpl.java
│   └── controller/
│       ├── AuthController.java
│       ├── ResearchProjectController.java
│       ├── JournalManuscriptController.java
│       ├── Qd287HemisController.java
│       ├── DashboardController.java
│       ├── AiController.java
│       ├── AiProposalController.java
│       ├── AuditController.java
│       └── McpController.java
└── src/main/resources/
    ├── application.yml
    └── logback-spring.xml
```

### 4.2 Role & Permission Matrix (Server-Enforced)
| Capability / Endpoint | `PI` | `RESEARCH_MANAGER` | `JOURNAL_MANAGER` | `EXECUTIVE_BOARD` |
|---|---|---|---|---|
| `POST /api/v1/auth/login`, `GET /api/v1/auth/me` | Yes | Yes | Yes | Yes |
| `GET /api/v1/research-projects` | Own + optional read-only list | All | All (read) | All (read) |
| `POST /api/v1/research-projects` | Yes (owner = self) | Yes | No (403) | No (403) |
| `POST /api/v1/research-projects/{id}/advance-stage`, `/request-revision` | No (403) | Yes | No (403) | No (403) |
| `POST /api/v1/research-projects/{id}/sync-to-journal` (Chiều 1, requires `stage >= NGHIEM_THU`) | No (403) | Yes | No (403) | No (403) |
| `POST /api/v1/manuscripts` | Yes (owner = self) | No (403) | Yes | No (403) |
| `PATCH /api/v1/manuscripts/{id}/step`, `POST .../assign-reviewer`, `POST .../publish-doi` (Chiều 2) | No (403) | No (403) | Yes | No (403) |
| `POST /api/v1/research-outputs` | Yes (status `CHO_THAM_DINH`) | Yes | No (403) | No (403) |
| `POST /api/v1/research-outputs/{id}/approve` | No (403) | Yes | No (403) | No (403) |
| `GET /api/v1/research-outputs/export-csv` | No (403) | Yes | No (403) | Yes |
| `GET /api/v1/dashboard/summary` | No (403) | Yes | Yes | Yes |
| `POST /api/v1/ai/analyze` (`qd402_review`, `journal_triage`, `qd287_hemis`, `exec_dashboard`) | Own project/manuscript & own QĐ 287 only; `exec_dashboard` -> 403 | All | `journal_triage` only; `exec_dashboard` -> 403 | `exec_dashboard` only |
| `POST /api/v1/ai-proposals/{id}/confirm` / `/reject` | No (403) | QĐ 402 & QĐ 287 proposals | Journal proposals | No (403) |
| `GET /api/v1/audit-logs`, `GET /api/v1/ai/runs` | No (403) | Yes | Yes | Yes |

### 4.3 Domain Invariants (Zero-Bug Rules)
1. **QĐ 402 State Machine:** Transitions advance strictly one step at a time (`TIEP_NHAN -> XET_DUYET -> GIAO_NHIEM_VU -> THEO_DOI_TIEN_DO -> NGHIEM_THU -> HOAN_THIEN -> LUU_TRU`). Chiều 1 sync requires `stage` in `{NGHIEM_THU, HOAN_THIEN, LUU_TRU}` and rejects duplicate syncs.
2. **Journal 12-Step State Machine:** Normal progression allows `currentStep + 1` or stepping back for revision (`step 7/8/9 -> 8` or `currentStep - 1`). Jumping from step 1 to step 12 is rejected (`400`). Publishing DOI requires `step >= 10`.
3. **COI Engine (`CoiCheckerUtil`):** Strips academic titles (`GS.`, `PGS.`, `TS.`, `ThS.`, `KS.`, `CN.`), normalizes Vietnamese Unicode (NFC, case-insensitive, collapsed whitespace). Flags `HARD_BLOCK` if reviewer name matches any author in `manuscript.authors` (split by `,`, `;`, `và`), `HIGH_WARNING` if same TVU faculty/unit, `MEDIUM_NOTE` if internal TVU reviewer.
4. **Two-Way Sync Chiều 2 (`@Transactional`):** Updates manuscript to step 12 with DOI/volume/year; if linked to a project, updates project `publishedDoi`, `publishedCitation`, checklist `c6 = DAT`, and sets `LUU_TRU` only if all mandatory items or publication gate met (otherwise moves to `HOAN_THIEN` with note); creates or updates `ResearchOutputEntity` keyed by `sourceManuscriptId` with `status = CHO_THAM_DINH` (never auto-approved), resolved real `lecturerCode` (matching `UserEntity` by fullName when available, else stable slug), and accurate author count (splitting `,` / `;`).
5. **QĐ 287 Calculator (`Qd287CalculatorUtil`):** `n == 1 -> base`; `n >= 2 -> (role == DONG_TAC_GIA ? 0 : base/3) + (base * 2 / 3) / n`, rounded half-up to 1 decimal place using `BigDecimal`.
6. **CSV Formula Injection (`CsvExportUtil`):** Prepends `'` if trimmed cell starts with `=`, `+`, `-`, `@`, `\t`, or `\r`, then RFC 4180 quotes and prepends UTF-8 BOM `\uFEFF`.
7. **Dynamic Dates:** `daysUntilDeadline = ChronoUnit.DAYS.between(LocalDate.now(), project.deadlineDate)` and `daysInCurrentStep = ChronoUnit.DAYS.between(manuscript.stepUpdatedAt, LocalDate.now())`.

### 4.4 Frontend Integration Contract
- Vite proxies `/api/v1/**` to `http://localhost:8080`.
- `src/services/apiClient.ts` stores JWT token in `sessionStorage`, sends `Authorization: Bearer <token>`, handles `401` by returning to login.
- Top bar / Login modal supports real username/password login plus 4 quick-login buttons for demo accounts that invoke `POST /api/v1/auth/login` (preserving real JWT + RBAC behavior).
- Single AI endpoint replaces parallel double calls, uses `AbortController` on selection changes, displays PII-redaction badge and structured JSON/Markdown tabs from a single validated response, and adds `.docx`/`.pdf` upload via `POST /api/v1/ai/extract-document`.
