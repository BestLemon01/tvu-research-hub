# Hướng dẫn Triển khai Production — TVU ResearchHub

Tài liệu này mô tả quy trình đưa **TVU ResearchHub** (`tvu-research-backend` Spring Boot 3.5.5 + React/Vite Frontend + PostgreSQL 16 + Nginx) lên máy chủ production thật.

---

## 1. Yêu cầu Hạ tầng tối thiểu

- **VPS / Server:** Ubuntu 22.04/24.04 LTS, tối thiểu 2 vCPU, 4 GB RAM, 30 GB SSD.
- **Tên miền + HTTPS:** 01 domain (ví dụ `research.tvu.edu.vn`) trỏ A/AAAA về IP máy chủ, có TLS/SSL (Caddy, Nginx + Certbot Let's Encrypt, hoặc Cloudflare Tunnel).
- **Phần mềm:**
  - *Cách A (Khuyên dùng):* Docker Engine 24+ & Docker Compose v2.
  - *Cách B (Không dùng Docker):* OpenJDK 17, Node.js 22 (build FE), PostgreSQL 16, Nginx.
- **Kết nối ra ngoài (Outbound):** Truy cập được endpoint LLM (`OPENAI_BASE_URL` hoặc Gemini) và `api.crossref.org` (nếu bật Crossref). Lưu ý: nếu AI gateway chạy qua Tailscale (`*.ts.net`), máy chủ production phải join cùng tailnet hoặc đổi sang gateway HTTPS công khai/nội bộ tương ứng.

---

## 2. Triển khai bằng Docker Compose (Cách A — Khuyên dùng)

### Bước 1: Tạo file biến môi trường `.env.prod`

```bash
cp .env.prod.example .env.prod
chmod 600 .env.prod
```

Điền đầy đủ các giá trị bắt buộc trong `.env.prod`:
- `TVU_DB_PASSWORD`: mật khẩu PostgreSQL mạnh (>= 24 ký tự).
- `TVU_JWT_SECRET`: sinh bằng `openssl rand -base64 48` (bắt buộc >= 32 byte; profile `prod` sẽ **từ chối khởi động** nếu giữ secret mặc định).
- `TVU_CORS_ALLOWED_ORIGINS`: đúng origin HTTPS của frontend (ví dụ `https://research.tvu.edu.vn`).
- `TVU_BOOTSTRAP_ADMIN_USER` & `TVU_BOOTSTRAP_ADMIN_PASS` (>= 10 ký tự): tạo tài khoản `EXECUTIVE_BOARD` đầu tiên khi database trống.
- `OPENAI_BASE_URL`, `OPENAI_API_KEY`, `OPENAI_MODEL` (hoặc `GEMINI_API_KEY`).

### Bước 2: Build và khởi chạy stack

```bash
docker compose --env-file .env.prod -f docker-compose.prod.yml up -d --build
```

Kiểm tra trạng thái các container đều `healthy`:

```bash
docker compose --env-file .env.prod -f docker-compose.prod.yml ps
docker compose --env-file .env.prod -f docker-compose.prod.yml logs -f backend
```

### Bước 3: Bọc HTTPS phía trước (Nginx Host + Certbot hoặc Caddy)

`docker-compose.prod.yml` mặc định lắng nghe tại `127.0.0.1:8080`. Đặt TLS terminator phía trước:

**Ví dụ Caddy (`/etc/caddy/Caddyfile`):**
```caddy
research.tvu.edu.vn {
    reverse_proxy 127.0.0.1:8080 {
        flush_interval -1
    }
}
```
*(Bắt buộc `flush_interval -1` trên Caddy hoặc `proxy_buffering off` trên Host Nginx để luồng SSE `/api/v1/events/stream` không bị buffer.)*

### Bước 4: Đổi mật khẩu admin và khóa bootstrap

1. Đăng nhập lần đầu bằng `TVU_BOOTSTRAP_ADMIN_USER` / `TVU_BOOTSTRAP_ADMIN_PASS`.
2. Gọi `POST /api/v1/auth/change-password` để đổi sang mật khẩu mới.
3. Xóa giá trị `TVU_BOOTSTRAP_ADMIN_PASS` trong `.env.prod`.
4. Sau khi bảng đã khởi tạo ổn định, có thể chuyển `TVU_JPA_DDL_AUTO=validate` trong `.env.prod`.

---

## 3. Triển khai trực tiếp trên Ubuntu không dùng Docker (Cách B)

1. **PostgreSQL 16:**
   ```sql
   CREATE USER tvu_app WITH PASSWORD '<STRONG_PASSWORD>';
   CREATE DATABASE tvu_research OWNER tvu_app;
   ```
2. **Backend JAR:**
   ```bash
   cd tvu-research-backend
   ./gradlew bootJar -x test
   sudo mkdir -p /opt/tvu-research && sudo cp build/libs/tvu-research-backend-1.0.0.jar /opt/tvu-research/app.jar
   ```
   Tạo systemd unit `/etc/systemd/system/tvu-research.service` với `EnvironmentFile=/etc/tvu-research/prod.env`, `SPRING_PROFILES_ACTIVE=prod`, và `ExecStart=/usr/bin/java -XX:MaxRAMPercentage=75.0 -jar /opt/tvu-research/app.jar`.
3. **Frontend static:**
   ```bash
   cd "ứng-dụng-ai-trong-quản-lý-và-công-bố-đề-tài-kh&cn-cấp-trường"
   npm ci && npm run lint && npm run build
   sudo cp -r dist/* /var/www/tvu-research/
   ```
4. **Nginx + Certbot:** Dùng `ứng-dụng-ai-trong-quản-lý-và-công-bố-đề-tài-kh&cn-cấp-trường/nginx.conf` + `security-headers.conf` (đổi `listen 8080;` thành `listen 80;`, `http://backend:8081` thành `http://127.0.0.1:8081`, và `root /var/www/tvu-research;`), sau đó chạy `sudo certbot --nginx -d research.tvu.edu.vn`.

---

## 4. Smoke Test sau triển khai

```bash
# 1. Health check (phải trả 200 UP)
curl -sf https://research.tvu.edu.vn/api/v1/health | jq .

# 2. Swagger phải bị tắt trên prod (401/404)
curl -s -o /dev/null -w "%{http_code}\n" https://research.tvu.edu.vn/swagger-ui.html

# 3. Kiểm tra đăng nhập + SSE keepalive
TOKEN=$(curl -sf -X POST https://research.tvu.edu.vn/api/v1/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"username":"admin.tvu","password":"<PASSWORD>"}' | jq -r '.data.token')
curl -N -H "Authorization: Bearer $TOKEN" https://research.tvu.edu.vn/api/v1/events/stream
```

---

## 5. Sao lưu & Rollback

### Backup PostgreSQL tự động hằng ngày (Cron)
```bash
# 02:00 sáng mỗi ngày, giữ 14 ngày
0 2 * * * docker exec tvu-research-postgres pg_dump -U tvu_app -Fc tvu_research > /var/backups/tvu/tvu_$(date +\%F).dump && find /var/backups/tvu -name "*.dump" -mtime +14 -delete
```

### Khôi phục (Restore)
```bash
docker compose --env-file .env.prod -f docker-compose.prod.yml stop backend
cat /var/backups/tvu/tvu_YYYY-MM-DD.dump | docker exec -i tvu-research-postgres pg_restore -U tvu_app -d tvu_research --clean --if-exists
docker compose --env-file .env.prod -f docker-compose.prod.yml start backend
```

---

## 6. Giới hạn hiện tại cần lưu ý khi mở rộng

- **Schema migration:** Hiện đang dùng JPA `ddl-auto: update` cho bản triển khai đầu tiên; trước khi sửa cấu trúc bảng trên production có dữ liệu thật, cần bổ sung **Flyway** (`V1__init.sql` trở đi) và đặt `TVU_JPA_DDL_AUTO=validate`.
- **Quản trị tài khoản nội bộ:** Hiện có đăng ký công khai cho vai trò `PI` (`POST /api/v1/auth/register`), bootstrap admin ban đầu (`EXECUTIVE_BOARD`) và tự đổi mật khẩu (`POST /api/v1/auth/change-password`). Nếu cần giao diện cấp/đổi vai trò cho `RESEARCH_MANAGER` / `JOURNAL_MANAGER` ngay trên UI (thay vì insert/update SQL), có thể bổ sung trang Admin User Management sau.
- **Lưu trữ file đính kèm nhị phân & Email:** File `.docx`/`.pdf` tải lên hiện được trích xuất văn bản vào DB (chưa lưu file nhị phân gốc lên S3/MinIO); chưa gắn SMTP gửi mail quên mật khẩu/thông báo phản biện.
- **Rate limit & SSE multi-node:** Đang chạy in-memory (phù hợp triển khai 1 node backend). Nếu scale ngang nhiều replica backend về sau, cần chuyển sang Redis cho rate limit + pub/sub SSE.
