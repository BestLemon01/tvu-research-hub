# TVU ResearchHub Enterprise Backend

Enterprise Spring Boot 3.5.5 (Java 17+ / JDK 21 compatible) backend for Trung Vuong University Research Management (QĐ 402), 12-Step Journal Editorial Workflow, QĐ 287 & HEMIS Conversion, and Guardrailed AI Orchestration.

## Architecture Highlights

- **Layered Modular Monolith (`com.tvu.research`):** `config`, `security`, `entity`, `repository`, `dto`, `exception`, `util`, `service` (`I*Service` + `impl`), `controller`.
- **Persistence:** Embedded H2 file database (`./data/tvu_research.mv.db`) in `MODE=PostgreSQL` with PostgreSQL JDBC driver included for drop-in migration via `TVU_DB_URL` / `TVU_DB_DRIVER`.
- **Security & RBAC:** Stateless Spring Security 6 Lambda DSL + JJWT `0.12.6` (`HS256` >= 256-bit key), BCrypt passwords, `JwtAuthenticationEntryPoint` (401 JSON at Servlet Filter boundary), `CustomAccessDeniedHandler` (403 JSON), `RequestCorrelationFilter` (MDC `requestId` + `X-Request-Id` header), `AiRateLimitFilter` (429 JSON), `@PreAuthorize` across 4 university roles (`PI`, `RESEARCH_MANAGER`, `JOURNAL_MANAGER`, `EXECUTIVE_BOARD`), and resource-ownership checks for `PI`.
- **AI Control Plane:**
  - Deterministic business logic runs exclusively in Java (`Qd287CalculatorUtil`, `CoiCheckerUtil`, `CsvExportUtil`, `CrossrefServiceImpl`, dynamic `LocalDate` deadline/step tracking).
  - `PiiGuardUtil` redacts emails, Vietnamese phone numbers, CCCD/CMND, and labeled bank IDs before external LLM requests and flags prompt-injection patterns.
  - Single structured JSON LLM call validated with Jackson before persistence; failed/malformed outputs return `502` and log `FAILED` in `ai_runs` without mutating domain state.
  - `dry_run -> AiProposalEntity (PENDING) -> human confirm` workflow + JSON-RPC 2.0 MCP endpoint (`/api/v1/mcp`).
  - Document upload parser (`DocumentExtractServiceImpl`) supporting `.docx` (Apache POI), `.pdf` (PDFBox), `.txt`, `.md`, and `.csv`.

## Quick Start

### 1. Run Backend (Windows PowerShell)

Copy `.env.example` to `.env` (already gitignored and auto-loaded via `spring.config.import: optional:file:.env[.properties]`) to configure an OpenAI-compatible provider (`OPENAI_BASE_URL`, `OPENAI_API_KEY`, `OPENAI_MODEL`) or Gemini (`GEMINI_API_KEY`, `GEMINI_MODEL`). Priority in `TVU_AI_MODE=auto`: OpenAI-compatible -> Gemini -> deterministic `StubAiGateway`.

```powershell
$env:JAVA_HOME = "C:\Program Files\Microsoft\jdk-17.0.20.101-hotspot"
cd "c:\QuanNewData\Pj cua me\tvu-research-backend"
.\gradlew.bat bootRun
```

- API Base URL: `http://localhost:8081/api/v1` (configurable via `SERVER_PORT`, avoids port 8080 conflicts with local Apache/httpd)
- Swagger UI: `http://localhost:8081/swagger-ui.html`
- Health Check: `http://localhost:8081/api/v1/health`

### 2. Run Existing React Frontend (proxied to `:8081`)

```powershell
cd "c:\QuanNewData\Pj cua me\ứng-dụng-ai-trong-quản-lý-và-công-bố-đề-tài-kh&cn-cấp-trường"
npm run dev
```

Frontend runs at `http://localhost:3000` and proxies `/api/**` to `http://localhost:8081`.

### 3. Run Automated Tests

```powershell
$env:JAVA_HOME = "C:\Program Files\Microsoft\jdk-17.0.20.101-hotspot"
cd "c:\QuanNewData\Pj cua me\tvu-research-backend"
.\gradlew.bat clean test
```

## Seeded Accounts (Password: `Tvu@2026!`)

| Username | Role | Full Name | Unit |
|---|---|---|---|
| `nghi.nt` | `PI` | ThS. Nguyễn Thanh Nghị | Khoa Luật |
| `son.nq` | `RESEARCH_MANAGER` | PGS. TS Ngô Quang Sơn | Phòng KHCN-ĐMST |
| `mai.dtt` | `JOURNAL_MANAGER` | ThS. Đặng Thị Thanh Mai | Tòa soạn Tạp chí ĐH Trưng Vương |
| `oanh.nh` | `EXECUTIVE_BOARD` | TS. Nguyễn Huy Oanh | Ban Giám hiệu |
