# TVU ResearchHub Enterprise Backend Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a production-structured Spring Boot 3.5.5 Java backend (`tvu-research-backend`) with real JWT RBAC, H2/PostgreSQL persistence, deterministic domain engines, strict AI guardrails (`PiiGuard`, `dry_run -> confirm`, `AiRun` audit, Crossref DOI verification, MCP JSON-RPC), full automated `MockMvc` tests, and wire the existing React frontend to it.

**Architecture:** Modular Monolith under `com.tvu.research` using Spring Boot 3.5.5, Gradle 9.5.1 Wrapper, Spring Data JPA, Spring Security 6 Lambda DSL + JJWT 0.12.6, Lombok `@Slf4j` + MDC correlation IDs, unified `ApiResponse<T>`, `@RestControllerAdvice`, and a testable `IAiGateway` abstraction (`GeminiAiGatewayImpl` + `StubAiGatewayImpl`).

**Tech Stack:** Java 17 (compatible with JDK 21), Spring Boot 3.5.5, Gradle 9.5.1, H2 (`MODE=PostgreSQL`) + PostgreSQL driver, JJWT 0.12.6, SpringDoc OpenAPI 2.8.x, Apache POI (`poi-ooxml`), Apache PDFBox, JUnit 5 + `MockMvc`, React 19 + Vite (existing FE).

**Spec:** `c:\QuanNewData\Pj cua me\tvu-research-backend\docs\superpowers\specs\2026-12-05-tvu-research-backend-design.md`

## Global Constraints

- Project root: `c:\QuanNewData\Pj cua me\tvu-research-backend` (no Vietnamese diacritics or `&` in path).
- Java compatibility: `Java 17` (`sourceCompatibility = '17'`, runs with default PATH JDK 17 and IntelliJ JDK 21).
- Gradle Wrapper: `9.5.1` copied from `C:\QuanNewData\NEW PJ\course-management-system`.
- API prefix: `/api/v1`, plural `kebab-case` nouns, `camelCase` JSON, ISO 8601 timestamps, `snake_case` DB columns.
- Security: BCrypt passwords, JJWT 0.12.6 HS256 >= 32-byte key, `JwtAuthenticationEntryPoint` (401 JSON) + `CustomAccessDeniedHandler` (403 JSON), zero `@Entity` exposed directly in REST responses.
- Enterprise style: clean production Java/TypeScript, Lombok `@Slf4j`, no AI fluff or student-homework hacks.

## Review Focus

1. **Expired / tampered JWT at Servlet Filter boundary:** Must return HTTP 401 with `ApiResponse` JSON (not HTML or 500) before reaching controllers -> pinned in Task 2 `AuthAndSecurityTest`.
2. **PI accessing or mutating another lecturer's project or calling privileged endpoints:** Must return HTTP 403 even with a valid JWT -> pinned in Task 2 & Task 4 tests.
3. **Malformed JSON or prompt-injection text from LLM / user:** Must never corrupt DB or return 500 stack trace; logs `FAILED` in `ai_runs` and returns structured `502` or flags injection cleanly -> pinned in Task 5 `AiGuardrailAndMcpTest`.
4. **Two-way sync Chiều 2 with semicolon-separated authors or duplicate clicks:** Must compute author count cleanly, avoid duplicate `ResearchOutputEntity` rows, keep `status = CHO_THAM_DINH`, and roll back atomically on failure -> pinned in Task 4 `ProjectJournalAndSyncWorkflowTest`.
5. **CSV Formula Injection in HEMIS export (`=CMD(...)`, `+1+1`, `@SUM`):** Must neutralize leading formula characters while keeping UTF-8 BOM valid for Vietnamese Excel -> pinned in Task 3 `DomainAndSecurityUtilTest`.

---

### Task 1: Project Scaffold, Gradle Wrapper, Core Config & Unified Response Layer

**Files:**
- Create: `tvu-research-backend/settings.gradle`, `tvu-research-backend/build.gradle`, `tvu-research-backend/gradlew`, `tvu-research-backend/gradlew.bat`, `tvu-research-backend/gradle/wrapper/*`
- Create: `tvu-research-backend/src/main/resources/application.yml`, `tvu-research-backend/src/main/resources/logback-spring.xml`, `tvu-research-backend/src/test/resources/application-test.yml`
- Create: `tvu-research-backend/src/main/java/com/tvu/research/TvuResearchApplication.java`
- Create: `tvu-research-backend/src/main/java/com/tvu/research/entity/BaseAuditEntity.java`
- Create: `tvu-research-backend/src/main/java/com/tvu/research/dto/ApiResponse.java`, `tvu-research-backend/src/main/java/com/tvu/research/dto/PageMetadata.java`
- Create: `tvu-research-backend/src/main/java/com/tvu/research/exception/ApiException.java`, `ResourceNotFoundException.java`, `BusinessRuleException.java`, `AiGatewayException.java`, `GlobalExceptionHandler.java`
- Create: `tvu-research-backend/src/main/java/com/tvu/research/config/OpenApiConfig.java`, `AiProperties.java`
- Test: `tvu-research-backend/src/test/java/com/tvu/research/TvuResearchApplicationTests.java`

**Interfaces:**
- Produces: `ApiResponse<T>` (`ok(T)`, `ok(String, T)`, `ok(String, T, PageMetadata)`, `error(int, String, Object)`), `BaseAuditEntity`, `GlobalExceptionHandler`, `AiProperties`.

- [ ] **Step 1:** Copy Gradle Wrapper files from `C:\QuanNewData\NEW PJ\course-management-system` and create `settings.gradle`, `build.gradle`, `application.yml`, `application-test.yml`, `logback-spring.xml`.
- [ ] **Step 2:** Create `TvuResearchApplication`, `BaseAuditEntity`, `ApiResponse`, `PageMetadata`, custom exceptions, `GlobalExceptionHandler`, `OpenApiConfig`, `AiProperties`, and `TvuResearchApplicationTests` (`contextLoads` + `/api/v1/health`).
- [ ] **Step 3:** Run `.\gradlew.bat test --tests com.tvu.research.TvuResearchApplicationTests` and verify `BUILD SUCCESSFUL`.

---

### Task 2: Real JWT Auth, Servlet-Boundary Handlers, RBAC & Seed Users

**Files:**
- Create: `tvu-research-backend/src/main/java/com/tvu/research/entity/enums/UserRole.java`
- Create: `tvu-research-backend/src/main/java/com/tvu/research/entity/UserEntity.java`
- Create: `tvu-research-backend/src/main/java/com/tvu/research/repository/UserRepository.java`
- Create: `tvu-research-backend/src/main/java/com/tvu/research/security/RoleConstants.java`, `UserPrincipal.java`, `JwtTokenProvider.java`, `JwtAuthenticationFilter.java`, `JwtAuthenticationEntryPoint.java`, `CustomAccessDeniedHandler.java`, `RequestCorrelationFilter.java`, `AiRateLimitFilter.java`
- Create: `tvu-research-backend/src/main/java/com/tvu/research/config/SecurityConfig.java`, `DataInitializer.java`
- Create: `tvu-research-backend/src/main/java/com/tvu/research/dto/request/LoginRequest.java`, `RegisterRequest.java`
- Create: `tvu-research-backend/src/main/java/com/tvu/research/dto/response/AuthResponse.java`, `UserProfileResponse.java`
- Create: `tvu-research-backend/src/main/java/com/tvu/research/service/IAuthService.java`, `impl/AuthServiceImpl.java`
- Create: `tvu-research-backend/src/main/java/com/tvu/research/controller/AuthController.java`
- Test: `tvu-research-backend/src/test/java/com/tvu/research/AuthAndSecurityTest.java`

**Interfaces:**
- Consumes: `ApiResponse`, `GlobalExceptionHandler`, `BaseAuditEntity`.
- Produces: `RoleConstants`, `UserPrincipal`, `JwtTokenProvider`, `IAuthService` (`login`, `register`, `getCurrentProfile`, `listDemoAccounts`), `POST /api/v1/auth/login`, `POST /api/v1/auth/register`, `GET /api/v1/auth/me`, `GET /api/v1/auth/demo-accounts`.

- [ ] **Step 1:** Write `AuthAndSecurityTest` covering: login success + JWT issue for all 4 seeded roles, wrong password -> 401 JSON, missing/malformed/expired JWT on `/api/v1/auth/me` -> 401 JSON from `JwtAuthenticationEntryPoint`, public registration blocking privileged role escalation (`EXECUTIVE_BOARD`/`RESEARCH_MANAGER` -> 400), and verifying `"password"` / `"passwordHash"` never appears in JSON.
- [ ] **Step 2:** Implement entities, repository, security filters/handlers, `SecurityConfig` (Lambda DSL), `AuthServiceImpl`, `AuthController`, and `DataInitializer`.
- [ ] **Step 3:** Run `.\gradlew.bat test --tests com.tvu.research.AuthAndSecurityTest` and verify all tests pass.

---

### Task 3: Deterministic Domain Engines, Document Extraction, PII Guard & Crossref Client

**Files:**
- Create: `tvu-research-backend/src/main/java/com/tvu/research/entity/enums/Qd287Category.java`, `AuthorRole.java`, `HemisSheet.java`, `OutputStatus.java`
- Create: `tvu-research-backend/src/main/java/com/tvu/research/util/Qd287CalculatorUtil.java`, `CoiCheckerUtil.java`, `CsvExportUtil.java`, `PiiGuardUtil.java`
- Create: `tvu-research-backend/src/main/java/com/tvu/research/service/IDocumentExtractService.java`, `impl/DocumentExtractServiceImpl.java`
- Create: `tvu-research-backend/src/main/java/com/tvu/research/service/ICrossrefService.java`, `impl/CrossrefServiceImpl.java`
- Test: `tvu-research-backend/src/test/java/com/tvu/research/DomainAndSecurityUtilTest.java`

**Interfaces:**
- Produces:
  - `Qd287CalculatorUtil.calculateHours(Qd287Category, int totalAuthors, AuthorRole) -> BigDecimal`
  - `Qd287CalculatorUtil.countAuthors(String authorsText) -> int`
  - `CoiCheckerUtil.evaluate(String manuscriptAuthors, String manuscriptAffiliation, String reviewerName, String reviewerUnit, boolean internalTvu) -> CoiResult`
  - `CsvExportUtil.escapeCsvCell(Object) -> String`, `CsvExportUtil.buildHemisCsv(HemisSheet, List<HemisRow>) -> byte[]`
  - `PiiGuardUtil.sanitize(String rawText) -> PiiSanitizationResult` (masked text, redaction counts by type, prompt-injection flag)
  - `IDocumentExtractService.extractText(MultipartFile) -> ExtractedDocument` (`.docx`, `.pdf`, `.txt`, `.md`)
  - `ICrossrefService.verifyDoi(String doi) -> CrossrefVerificationResult`

- [ ] **Step 1:** Write `DomainAndSecurityUtilTest` covering: QĐ 287 single/multi-author/co-author calculations; `countAuthors` with `,`, `;`, `và`; COI hard-block when reviewer title prefix (`TS.`, `PGS.TS.`) is omitted in manuscript authors; CSV formula injection (`=CMD`, `+1`, `-2`, `@SUM`) neutralization + UTF-8 BOM; PII guard masking phone/email/CCCD + prompt-injection detection; `.docx` extraction using Apache POI in-memory `XWPFDocument` and `.pdf` extraction using PDFBox `PDDocument`.
- [ ] **Step 2:** Implement utilities and services.
- [ ] **Step 3:** Run `.\gradlew.bat test --tests com.tvu.research.DomainAndSecurityUtilTest` and verify PASS.

---

### Task 4: Core Domain Persistence, State Machines, Transactional 2-Way Sync, Dashboard & Audit

**Files:**
- Create: `entity/enums/Qd402Stage.java`, `ChecklistStatus.java`
- Create: `entity/ResearchProjectEntity.java`, `ProjectChecklistItemEntity.java`, `JournalManuscriptEntity.java`, `ReviewerEntity.java`, `ResearchOutputEntity.java`, `AuditLogEntity.java`
- Create: `repository/ResearchProjectRepository.java`, `JournalManuscriptRepository.java`, `ReviewerRepository.java`, `ResearchOutputRepository.java`, `AuditLogRepository.java`
- Create: `dto/request/*` and `dto/response/*` for Projects, Manuscripts, Reviewers, Outputs, Dashboard, Audit
- Create: `service/IAuditService.java`, `IProjectService.java`, `IJournalService.java`, `IQd287HemisService.java`, `IDashboardService.java` and `service/impl/*`
- Create: `controller/ResearchProjectController.java`, `JournalManuscriptController.java`, `Qd287HemisController.java`, `DashboardController.java`, `AuditController.java`
- Modify: `config/DataInitializer.java` (seed realistic TVU projects, manuscripts, reviewers, outputs, audit logs with relative dates from `LocalDate.now()`)
- Test: `tvu-research-backend/src/test/java/com/tvu/research/ProjectJournalAndSyncWorkflowTest.java`

**Interfaces:**
- Consumes: Task 2 security/auth, Task 3 deterministic utils.
- Produces: Full CRUD + state-transition REST APIs under `/api/v1/research-projects`, `/api/v1/manuscripts`, `/api/v1/research-outputs`, `/api/v1/dashboard`, `/api/v1/audit-logs`, plus `IAuditService.record(...)`.

- [ ] **Step 1:** Write `ProjectJournalAndSyncWorkflowTest` covering:
  - `PI` creating own project succeeds (`200`), `PI` approving stage or syncing Chiều 1 returns `403`, `PI` viewing dashboard/audit returns `403`.
  - `RESEARCH_MANAGER` attempting Chiều 1 sync on `TIEP_NHAN` project fails (`400`), advancing step-by-step to `NGHIEM_THU` and syncing succeeds (`200`), duplicate Chiều 1 fails (`400`).
  - `JOURNAL_MANAGER` attempting step jump `1 -> 12` fails (`400`), assigning author as reviewer (COI hard block) fails (`400`), valid external reviewer succeeds (`200`), publishing DOI at step 10 triggers `@Transactional` Chiều 2 updating linked project + creating `ResearchOutputEntity` with `status = CHO_THAM_DINH` (NOT `DA_THAM_DINH`), and re-syncing does not create duplicate rows.
  - `RESEARCH_MANAGER` approving `ResearchOutputEntity` transitions to `DA_THAM_DINH` and records `AuditLogEntity`; `GET /api/v1/research-outputs/export-csv?sheet=BBKH` returns BOM-prefixed CSV for `RESEARCH_MANAGER`/`EXECUTIVE_BOARD` and `403` for `PI`/`JOURNAL_MANAGER`.
- [ ] **Step 2:** Implement entities, repositories, DTOs, services, controllers, and seed data.
- [ ] **Step 3:** Run `.\gradlew.bat test --tests com.tvu.research.ProjectJournalAndSyncWorkflowTest` and verify PASS.

---

### Task 5: Controlled AI Orchestrator, Proposals (`dry_run -> confirm`), AI Runs Audit & MCP Endpoint

**Files:**
- Create: `entity/enums/AiTaskType.java`, `AiRunStatus.java`, `ProposalStatus.java`
- Create: `entity/AiRunEntity.java`, `AiProposalEntity.java`
- Create: `repository/AiRunRepository.java`, `AiProposalRepository.java`
- Create: `dto/request/AiAnalyzeRequest.java`, `ProposalDecisionRequest.java`, `McpRequest.java`
- Create: `dto/response/AiAnalysisResponse.java`, `AiRunResponse.java`, `AiProposalResponse.java`, `McpResponse.java`
- Create: `service/IAiGateway.java`, `impl/GeminiAiGatewayImpl.java`, `impl/StubAiGatewayImpl.java`
- Create: `service/IAiOrchestratorService.java`, `impl/AiOrchestratorServiceImpl.java`
- Create: `service/IAiProposalService.java`, `impl/AiProposalServiceImpl.java`
- Create: `service/IMcpService.java`, `impl/McpServiceImpl.java`
- Create: `controller/AiController.java`, `AiProposalController.java`, `McpController.java`
- Test: `tvu-research-backend/src/test/java/com/tvu/research/AiGuardrailAndMcpTest.java`

**Interfaces:**
- Consumes: Task 2 `UserPrincipal`/`AiRateLimitFilter`, Task 3 `PiiGuardUtil`/`IDocumentExtractService`/`ICrossrefService`/`Qd287CalculatorUtil`/`CoiCheckerUtil`, Task 4 repositories & services.
- Produces:
  - `POST /api/v1/ai/analyze` (single validated JSON + Markdown report, server-built context, PII redaction metadata, `aiRunId`, optional `proposalId`)
  - `POST /api/v1/ai/extract-document` (`multipart/form-data` `.docx`/`.pdf`/`.txt`/`.md`)
  - `GET /api/v1/ai/runs`
  - `GET /api/v1/ai-proposals`, `POST /api/v1/ai-proposals/{id}/confirm`, `POST /api/v1/ai-proposals/{id}/reject`
  - `POST /api/v1/mcp` (`tools/list`, `tools/call`: `crossref.verify_doi`, `qd402.precheck_dry_run`, `journal.check_coi`)

- [ ] **Step 1:** Write `AiGuardrailAndMcpTest` covering:
  - Running `qd402_review` with PII (phone + email + CCCD) masks all PII before calling `IAiGateway`, persists `AiRunEntity` with `piiMaskedCount >= 3`, creates `PENDING` `AiProposalEntity`, and does NOT mutate `ResearchProjectEntity` until `RESEARCH_MANAGER` confirms the proposal.
  - `PI` attempting to run `exec_dashboard` or confirm a proposal returns `403`.
  - Simulated malformed JSON from `IAiGateway` returns `502` JSON, persists `AiRunStatus.FAILED`, and leaves domain data untouched.
  - Prompt-injection text in input flags `promptInjectionDetected = true` in metadata and does not bypass deterministic calculations (`qd287_hemis` uses server calculator values).
  - `/api/v1/mcp` `tools/list` returns registered tools; `tools/call` `journal.check_coi` and `qd402.precheck_dry_run` return structured deterministic/dry-run results.
- [ ] **Step 2:** Implement AI entities, repositories, gateways (`GeminiAiGatewayImpl` + `StubAiGatewayImpl`), orchestrator, proposals, MCP service, and controllers.
- [ ] **Step 3:** Run `.\gradlew.bat test --tests com.tvu.research.AiGuardrailAndMcpTest` and verify PASS.

---

### Task 6: Wire Existing React Frontend to Java Backend

**Files:**
- Modify: `ứng-dụng-ai-trong-quản-lý-và-công-bố-đề-tài-kh&cn-cấp-trường/vite.config.ts` (add proxy `/api/v1 -> http://localhost:8080`)
- Create: `ứng-dụng-ai-trong-quản-lý-và-công-bố-đề-tài-kh&cn-cấp-trường/src/services/apiClient.ts`
- Modify: `ứng-dụng-ai-trong-quản-lý-và-công-bố-đề-tài-kh&cn-cấp-trường/src/services/aiClient.ts` (single `/api/v1/ai/analyze` call with `AbortSignal`, `.docx`/`.pdf` upload via `/api/v1/ai/extract-document`, proposal confirm/reject, Crossref DOI verify)
- Create: `ứng-dụng-ai-trong-quản-lý-và-công-bố-đề-tài-kh&cn-cấp-trường/src/components/LoginView.tsx` (real JWT login form + 4 quick-login buttons calling `POST /api/v1/auth/login`)
- Modify: `ứng-dụng-ai-trong-quản-lý-và-công-bố-đề-tài-kh&cn-cấp-trường/src/App.tsx` (replace `useState(INITIAL_*)` with backend API hydration & mutations, handle session/logout)
- Modify: `QD402ModuleView.tsx`, `JournalModuleView.tsx`, `QD287HemisView.tsx`, `ExecutiveDashboardView.tsx`, `AIGovernanceView.tsx`, `AIReportPanel.tsx`, `DemoControllerBar.tsx` (remove parallel double LLM calls, add `AbortController`, support `.docx`/`.pdf` upload, display PII redaction badge & `AiProposal` confirm/reject + `AiRuns` table, fix `DemoControllerBar` stale `isPaused` closure and graceful non-TTS fallback)

**Interfaces:**
- Consumes: Task 2–5 `/api/v1/**` REST endpoints.
- Produces: Fully working React SPA backed by `tvu-research-backend` with zero in-memory-only mutations.

- [ ] **Step 1:** Configure Vite proxy and create `apiClient.ts` + updated `aiClient.ts` + `LoginView.tsx`.
- [ ] **Step 2:** Wire `App.tsx` and the 6 view components to backend endpoints while keeping the existing clean UI layout intact.
- [ ] **Step 3:** Run `npm install` (if needed) and `npm run lint` + `npm run build` in the FE folder to verify 0 TypeScript/Vite errors.

---

### Task 7: Full Verification, Live Smoke Test & Enterprise Documentation

**Files:**
- Create: `tvu-research-backend/README.md`
- Create: `tvu-research-backend/API_CONTRACT.md`

- [ ] **Step 1:** Run full backend test suite `.\gradlew.bat clean test` and verify 100% tests pass.
- [ ] **Step 2:** Start `tvu-research-backend` locally, verify `/swagger-ui.html`, `/api/v1/health`, `/api/v1/auth/login`, `/api/v1/mcp` live responses, and verify FE `npm run build` passes cleanly.
- [ ] **Step 3:** Write concise `README.md` and `API_CONTRACT.md` matching actual verified endpoints and commands.
