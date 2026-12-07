import { useEffect, useState, type CSSProperties, type FormEvent } from 'react';
import { apiClient } from '../services/apiClient';
import type { HealthStatus, SimulatedAccount } from '../types/academic';

interface LoginViewProps {
  sessionNotice?: string | null;
  onAuthenticated: (user: SimulatedAccount) => void;
  onEnterSandbox?: () => void;
}

function ArrowGlyph() {
  return (
    <svg
      className="m-arrow"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      aria-hidden="true"
    >
      <path d="M3 8h10M9.5 4.5L13 8l-3.5 3.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function LoginView({ sessionNotice, onAuthenticated, onEnterSandbox }: LoginViewProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  const [regUsername, setRegUsername] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regFullName, setRegFullName] = useState('');
  const [regUnit, setRegUnit] = useState('');
  const [regLecturerCode, setRegLecturerCode] = useState('');

  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    apiClient
      .getHealth()
      .then(setHealth)
      .catch(() => setHealth(null));
  }, []);

  const handleLoginSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccessMsg(null);
    try {
      const res = await apiClient.login(username.trim(), password);
      onAuthenticated(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Đăng nhập thất bại.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccessMsg(null);
    try {
      const created = await apiClient.register({
        username: regUsername.trim(),
        password: regPassword,
        fullName: regFullName.trim(),
        unit: regUnit.trim(),
        lecturerCode: regLecturerCode.trim() || undefined,
      });
      setUsername(created.username ?? regUsername.trim());
      setPassword('');
      setRegPassword('');
      setMode('login');
      setSuccessMsg(
        `Đăng ký thành công tài khoản "${created.username ?? regUsername.trim()}". Đăng nhập để tiếp tục.`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Đăng ký tài khoản thất bại.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[100svh] flex flex-col bg-[var(--g-main)] text-[var(--ink)]">
      <a href="#login-main" className="skip-link">
        Chuyển đến biểu mẫu đăng nhập
      </a>

      <header className="h-[68px] border-b border-[var(--line)] bg-[var(--g-main)] shrink-0">
        <div className="wrap-hero h-full flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              aria-hidden="true"
              className="shrink-0 text-[var(--ink)]"
            >
              <path d="M3.5 6.5C3.5 5.67 4.17 5 5 5h6.5v14H5c-.83 0-1.5-.67-1.5-1.5v-11Z" />
              <path d="M20.5 6.5C20.5 5.67 19.83 5 19 5h-6.5v14H19c.83 0 1.5-.67 1.5-1.5v-11Z" />
            </svg>
            <div className="truncate text-[15px]">
              <span className="font-medium text-[var(--ink)] sm:hidden">ĐH Trưng Vương</span>
              <span className="hidden sm:inline font-medium text-[var(--ink)]">
                Trường Đại học Trưng Vương
              </span>
              <span className="hidden md:inline text-[14px] text-[var(--muted)]">
                {' '}
                · Phòng KH,CN&ĐMST &amp; Tạp chí Khoa học
              </span>
            </div>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <span className="hidden sm:inline-flex items-center gap-2 text-[13px] text-[var(--muted)]">
              <span
                className={
                  health ? 'status-dot status-dot--ink' : 'status-dot status-dot--open'
                }
                aria-hidden="true"
              />
              <span>{health ? 'Máy chủ sẵn sàng' : 'Đang kết nối máy chủ'}</span>
            </span>

            {onEnterSandbox && (
              <button
                type="button"
                onClick={onEnterSandbox}
                className="btn-secondary"
                title="Mở môi trường dùng thử độc lập với dữ liệu mẫu"
              >
                <span>Môi trường trải nghiệm</span>
                <ArrowGlyph />
              </button>
            )}
          </div>
        </div>
      </header>

      <main id="login-main" className="flex-1 flex items-center py-8 lg:py-10">
        <div className="wrap-hero">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
            {/* Left column: editorial heading + accessible 48px form */}
            <div className="lg:col-span-5" data-enter="">
              <p className="text-[14px] text-[var(--muted)] mb-3">
                Cổng nghiệp vụ nghiên cứu &amp; xuất bản nội bộ
              </p>
              <h1 className="font-editorial text-[24px] sm:text-[30px] leading-[1.25] text-[var(--ink)]">
                QUẢN LÝ VÀ CÔNG BỐ ĐỀ TÀI KHOA HỌC, CÔNG NGHỆ CẤP TRƯỜNG TẠI TRƯỜNG ĐẠI HỌC TRƯNG VƯƠNG
              </h1>
              <p className="mt-3 text-[16px] leading-[1.55] text-[var(--ink)]">
                Theo dõi 07 giai đoạn QĐ 402, phản biện kín 12 bước Tạp chí Khoa học và thẩm định
                bảng giờ chuẩn QĐ 287 xuất HEMIS.
              </p>

              <div
                className="mt-6 border-b border-[var(--line)] flex items-center gap-6"
                role="tablist"
                aria-label="Chọn hình thức truy cập"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'login'}
                  onClick={() => {
                    setMode('login');
                    setError(null);
                  }}
                  className={`tab-underline ${mode === 'login' ? 'tab-underline--active' : ''}`}
                >
                  Đăng nhập cán bộ
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'register'}
                  onClick={() => {
                    setMode('register');
                    setError(null);
                    setSuccessMsg(null);
                  }}
                  className={`tab-underline ${mode === 'register' ? 'tab-underline--active' : ''}`}
                >
                  Đăng ký giảng viên
                </button>
              </div>

              {sessionNotice && !error && (
                <div role="alert" className="mt-4 callout-ledger callout-ledger--danger">
                  {sessionNotice}
                </div>
              )}

              {successMsg && (
                <div role="status" className="mt-4 callout-ledger callout-ledger--action">
                  {successMsg}
                </div>
              )}

              {error && (
                <div role="alert" className="mt-4 callout-ledger callout-ledger--danger">
                  {error}
                </div>
              )}

              {mode === 'login' ? (
                <form onSubmit={handleLoginSubmit} className="mt-5 space-y-4">
                  <div>
                    <label htmlFor="login-username" className="field-label">
                      Tên đăng nhập
                    </label>
                    <input
                      id="login-username"
                      type="text"
                      autoComplete="username"
                      required
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      className="field-input field-input-lg"
                      placeholder="bgh"
                    />
                  </div>

                  <div>
                    <label htmlFor="login-password" className="field-label">
                      Mật khẩu
                    </label>
                    <input
                      id="login-password"
                      type="password"
                      autoComplete="current-password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="field-input field-input-lg"
                      placeholder="Nhập mật khẩu"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="btn-primary btn-primary-lg w-full"
                  >
                    <span>{loading ? 'Đang xác thực...' : 'Đăng nhập vào cổng'}</span>
                    {!loading && <ArrowGlyph />}
                  </button>

                  <p className="text-[13px] text-[var(--muted)] leading-relaxed pt-1">
                    Cán bộ Phòng KH,CN&ĐMST, Tòa soạn và Ban Giám hiệu dùng tài khoản do Quản trị hệ
                    thống cấp.
                  </p>
                </form>
              ) : (
                <form onSubmit={handleRegisterSubmit} className="mt-5 space-y-3.5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label htmlFor="reg-username" className="field-label">
                        Tên đăng nhập *
                      </label>
                      <input
                        id="reg-username"
                        type="text"
                        required
                        minLength={3}
                        pattern="^[a-zA-Z0-9._-]+$"
                        value={regUsername}
                        onChange={(e) => setRegUsername(e.target.value)}
                        className="field-input field-input-lg"
                        placeholder="an.nv"
                      />
                    </div>
                    <div>
                      <label htmlFor="reg-code" className="field-label">
                        Mã giảng viên
                      </label>
                      <input
                        id="reg-code"
                        type="text"
                        value={regLecturerCode}
                        onChange={(e) => setRegLecturerCode(e.target.value)}
                        className="field-input field-input-lg font-mono"
                        placeholder="GV-CNTT-012"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="reg-fullname" className="field-label">
                      Họ và tên (kèm học hàm / học vị) *
                    </label>
                    <input
                      id="reg-fullname"
                      type="text"
                      required
                      value={regFullName}
                      onChange={(e) => setRegFullName(e.target.value)}
                      className="field-input field-input-lg"
                      placeholder="ThS. Nguyễn Văn An"
                    />
                  </div>

                  <div>
                    <label htmlFor="reg-unit" className="field-label">
                      Khoa / Đơn vị công tác *
                    </label>
                    <input
                      id="reg-unit"
                      type="text"
                      required
                      value={regUnit}
                      onChange={(e) => setRegUnit(e.target.value)}
                      className="field-input field-input-lg"
                      placeholder="Khoa Công nghệ Thông tin"
                    />
                  </div>

                  <div>
                    <label htmlFor="reg-password" className="field-label">
                      Mật khẩu (tối thiểu 8 ký tự) *
                    </label>
                    <input
                      id="reg-password"
                      type="password"
                      required
                      minLength={8}
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      className="field-input field-input-lg"
                      placeholder="Nhập mật khẩu"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="btn-primary btn-primary-lg w-full"
                  >
                    <span>{loading ? 'Đang tạo tài khoản...' : 'Tạo tài khoản giảng viên'}</span>
                    {!loading && <ArrowGlyph />}
                  </button>
                </form>
              )}
            </div>

            {/* Right column: lit calm stone panel holding live HTML app-frame dossier */}
            <div
              className="lg:col-span-6 lg:col-start-7"
              data-enter=""
              style={{ '--enter-d': '70ms' } as CSSProperties}
            >
              <div className="relative rounded-[14px] bg-[var(--brand-100)] bg-[radial-gradient(circle_at_18%_12%,var(--brand-50)_0%,transparent_62%)] border border-[var(--line)] overflow-hidden pt-6 pl-6 sm:pt-9 sm:pl-9 min-h-[380px] lg:min-h-[470px]">
                <div
                  role="img"
                  aria-label="Hồ sơ thẩm định đề tài QĐ 402 và liên thông mã DOI Tạp chí"
                  className="bg-white border-t border-l border-[var(--line-strong)] rounded-tl-[10px] p-5 sm:p-6 min-w-[320px] sm:min-w-[480px]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] text-[var(--muted)]">
                    <span className="font-mono text-[var(--ink)] font-medium">
                      TVU-2026-01 · Giai đoạn 06/07: Nghiệm thu
                    </span>
                    <span className="font-mono tabular-nums text-[var(--ink)]">
                      240.0 giờ QĐ 287
                    </span>
                  </div>

                  <div className="font-editorial text-[21px] sm:text-[23px] text-[var(--ink)] mt-2.5 leading-[1.2]">
                    Ứng dụng học máy dự báo nguy cơ bỏ học sớm của sinh viên năm nhất
                  </div>
                  <div className="text-[13px] text-[var(--muted)] mt-1.5">
                    Chủ nhiệm: Nguyễn Văn Một · Khoa Công nghệ Thông tin
                  </div>

                  <div className="mt-5 border-t border-[var(--line)] divide-y divide-[var(--line)] text-[14px]">
                    <div className="py-3 flex items-center justify-between gap-4">
                      <span className="text-[var(--ink)]">01. Thuyết minh &amp; Dự toán QĐ 402</span>
                      <span className="inline-flex items-center gap-2 text-[13px] text-[var(--ink)] shrink-0">
                        <span className="status-dot status-dot--ink" aria-hidden="true" />
                        Đạt 7/7 mục
                      </span>
                    </div>

                    <div className="py-3 flex items-center justify-between gap-4">
                      <span className="text-[var(--ink)]">02. Hội đồng nghiệm thu cấp trường</span>
                      <span className="font-mono text-[13px] text-[var(--ink)] shrink-0">
                        Xuất sắc · QĐ-NT-2026/08
                      </span>
                    </div>

                    <div className="py-3 pl-3 -ml-3 border-l-2 border-l-[var(--action)] bg-[var(--brand-500)]/[0.03] flex items-center justify-between gap-4">
                      <span className="font-medium text-[var(--ink)]">
                        03. Liên thông Tạp chí (Chiều 2)
                      </span>
                      <span className="font-mono text-[13px] text-[var(--action)] font-medium shrink-0">
                        DOI 10.64223/tvu-j.2026.04.014
                      </span>
                    </div>

                    <div className="py-3 flex items-center justify-between gap-4">
                      <span className="text-[var(--ink)]">04. Bảng kê HEMIS Sheet NV &amp; BBKH</span>
                      <span className="inline-flex items-center gap-2 text-[13px] text-[var(--ink)] shrink-0">
                        <span className="status-dot status-dot--ink" aria-hidden="true" />
                        Đã thẩm định
                      </span>
                    </div>

                    <div className="py-3 flex items-center justify-between gap-4 text-[var(--muted)]">
                      <span>05. Nhật ký thẩm định &amp; Lưu trữ hồ sơ gốc</span>
                      <span className="font-mono text-[13px] shrink-0">Phòng KH,CN&ĐMST</span>
                    </div>
                  </div>
                </div>

                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-[var(--brand-100)] to-transparent"
                />
              </div>
            </div>
          </div>
        </div>
      </main>

      <footer className="border-t border-[var(--line)] py-4 text-[13px] text-[var(--muted)] shrink-0">
        <div className="wrap-hero flex flex-wrap items-center justify-between gap-2">
          <span>© 2026 Trường Đại học Trưng Vương</span>
          <span>Quy chế QĐ 402 · Tạp chí Khoa học 12 bước · QĐ 287 &amp; HEMIS</span>
        </div>
      </footer>
    </div>
  );
}
