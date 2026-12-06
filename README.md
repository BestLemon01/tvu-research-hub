# TVU ResearchHub — Hệ thống Quản lý & Công bố Đề tài KH&CN tích hợp AI Control Plane

Hệ thống full-stack quản lý toàn vòng đời đề tài KH&CN cấp trường (QĐ 402), tòa soạn Tạp chí khoa học 12 bước (phản biện kín, COI, kiểm tra DOI Crossref), quy đổi giờ NCKH (QĐ 287) & xuất dữ liệu HEMIS, tích hợp AI Control Plane (PiiGuard, dry-run proposal, MCP JSON-RPC) và chế độ **Demo Sandbox** cô lập.

## Kiến trúc
- **Backend**: Spring Boot 3.5.5 (Java 17), Spring Security JWT HS256, JPA/Hibernate, PostgreSQL 16 (prod) / H2 (local & test), Apache POI & PDFBox, SSE Realtime.
- **Frontend**: React 19, Vite 8, TypeScript (`strict: true`), Tailwind CSS, Nginx non-root + CSP.
- **CI/CD & Container Registry**: GitHub Actions tự động chạy test -> build & push Docker images lên **GHCR** (`ghcr.io/bestlemon01/tvu-research-hub-backend` và `ghcr.io/bestlemon01/tvu-research-hub-frontend`) -> triển khai lên AWS Lightsail.

## Triển khai Production
Xem hướng dẫn chi tiết tại [DEPLOY_PROD.md](./DEPLOY_PROD.md) và mẫu cấu hình [.env.prod.example](./.env.prod.example).
