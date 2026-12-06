import { useEffect, useState } from 'react';
import { Activity, CheckCircle2, FlaskConical, Lock, LogIn, ShieldCheck, UserPlus } from 'lucide-react';
import { apiClient } from '../services/apiClient';
import type { HealthStatus, SimulatedAccount } from '../types/academic';

interface LoginViewProps {
  onAuthenticated: (user: SimulatedAccount) => void;
  onEnterSandbox?: () => void;
}

export function LoginView({ onAuthenticated, onEnterSandbox }: LoginViewProps) {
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

  const handleLoginSubmit = async (e: React.FormEvent) => {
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

  const handleRegisterSubmit = async (e: React.FormEvent) => {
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
        `Đăng ký thành công tài khoản giảng viên "${created.username ?? regUsername.trim()}". Vui lòng đăng nhập.`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Đăng ký tài khoản thất bại.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] relative flex items-center justify-center p-4 sm:p-6">
      {onEnterSandbox && (
        <button
          type="button"
          onClick={onEnterSandbox}
          className="fixed top-4 right-4 z-20 inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-amber-900 bg-amber-50 border border-amber-300 rounded-lg hover:bg-amber-100 shadow-xs transition-colors"
          title="Mở môi trường Demo Sandbox cô lập (không ảnh hưởng dữ liệu thật)"
        >
          <FlaskConical className="w-3.5 h-3.5 text-amber-700" />
          <span>Demo Sandbox</span>
        </button>
      )}
      <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="lg:col-span-5 bg-[#1E3A8A] text-white p-8 flex flex-col justify-between gap-8">
          <div className="space-y-4">
            <div className="flex items-center gap-2.5">
              <svg width="30" height="30" viewBox="0 0 28 28" fill="none" aria-hidden="true">
                <rect width="28" height="28" rx="6" fill="white" fillOpacity="0.14" />
                <path d="M7 9.5C7 8.67 7.67 8 8.5 8H13.5V20H8.5C7.67 20 7 19.33 7 18.5V9.5Z" stroke="white" strokeWidth="1.6" />
                <path d="M21 9.5C21 8.67 20.33 8 19.5 8H14.5V20H19.5C20.33 20 21 19.33 21 18.5V9.5Z" stroke="white" strokeWidth="1.6" />
              </svg>
              <span className="text-xs font-semibold tracking-wide text-blue-100 uppercase">
                Trường ĐH Trưng Vương
              </span>
            </div>

            <div>
              <h1 className="text-2xl font-bold tracking-tight leading-snug">
                TVU ResearchHub
              </h1>
              <p className="text-xs text-blue-100/90 mt-2 leading-relaxed">
                Hệ thống Quản lý Đề tài KH&amp;CN (QĐ 402), Tòa soạn Tạp chí 12 bước, Quy đổi giờ NCKH (QĐ 287) và Xuất dữ liệu HEMIS tích hợp AI Control Plane.
              </p>
            </div>

            <ul className="space-y-2 pt-2 text-xs text-blue-100/90">
              <li className="flex items-center gap-2">
                <ShieldCheck className="w-3.5 h-3.5 text-blue-200 shrink-0" />
                <span>Xác thực JWT HS256 &amp; phân quyền chặt theo vai trò</span>
              </li>
              <li className="flex items-center gap-2">
                <ShieldCheck className="w-3.5 h-3.5 text-blue-200 shrink-0" />
                <span>Che PII tự động, kiểm soát đề xuất AI &amp; nhật ký phê duyệt</span>
              </li>
              <li className="flex items-center gap-2">
                <ShieldCheck className="w-3.5 h-3.5 text-blue-200 shrink-0" />
                <span>Liên thông 2 chiều Đề tài ↔ Tạp chí ↔ QĐ 287/HEMIS</span>
              </li>
            </ul>
          </div>

          <div className="text-[11px] text-blue-200 space-y-1 border-t border-white/15 pt-4">
            <div className="flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
              <span className="truncate">
                {health
                  ? `Hệ thống trực tuyến · DB: ${health.database || health.status}`
                  : 'Đang kết nối máy chủ API...'}
              </span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 p-8 space-y-5">
          <div className="flex items-center justify-between gap-3 border-b border-slate-200 pb-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                {mode === 'login' ? 'Đăng nhập hệ thống' : 'Đăng ký tài khoản Giảng viên'}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {mode === 'login'
                  ? 'Sử dụng tài khoản cán bộ / giảng viên được cấp để truy cập hệ thống.'
                  : 'Tài khoản tự đăng ký được cấp vai trò Chủ nhiệm đề tài (PI).'}
              </p>
            </div>
          </div>

          <div className="inline-flex rounded-lg bg-slate-100 p-1 text-xs font-medium">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`px-3 py-1.5 rounded-md transition-colors ${
                mode === 'login'
                  ? 'bg-white text-slate-900 shadow-xs font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Đăng nhập
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
                setSuccessMsg(null);
              }}
              className={`px-3 py-1.5 rounded-md transition-colors ${
                mode === 'register'
                  ? 'bg-white text-slate-900 shadow-xs font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Đăng ký Giảng viên (PI)
            </button>
          </div>

          {successMsg && (
            <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
              {error}
            </div>
          )}

          {mode === 'login' ? (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div>
                <label htmlFor="login-username" className="block text-xs font-medium text-slate-700 mb-1">
                  Tên đăng nhập
                </label>
                <input
                  id="login-username"
                  type="text"
                  autoComplete="username"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#1E3A8A]"
                  placeholder="Nhập tên đăng nhập cán bộ / giảng viên"
                />
              </div>
              <div>
                <label htmlFor="login-password" className="block text-xs font-medium text-slate-700 mb-1">
                  Mật khẩu
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="login-password"
                    type="password"
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#1E3A8A]"
                    placeholder="Nhập mật khẩu"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#1E3A8A] rounded-lg hover:bg-[#172D6B] disabled:opacity-60 transition-colors"
              >
                <LogIn className="w-4 h-4" />
                <span>{loading ? 'Đang xác thực...' : 'Đăng nhập'}</span>
              </button>

              <p className="text-[11px] text-slate-500 pt-1">
                Cán bộ Phòng KHCN-ĐMST, Tòa soạn Tạp chí và Ban Giám hiệu sử dụng tài khoản do Quản trị hệ thống cấp.
              </p>
            </form>
          ) : (
            <form onSubmit={handleRegisterSubmit} className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="reg-username" className="block text-xs font-medium text-slate-700 mb-1">
                    Tên đăng nhập *
                  </label>
                  <input
                    id="reg-username"
                    type="text"
                    required
                    minLength={3}
                    value={regUsername}
                    onChange={(e) => setRegUsername(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#1E3A8A]"
                    placeholder="VD: an.nv"
                  />
                </div>
                <div>
                  <label htmlFor="reg-code" className="block text-xs font-medium text-slate-700 mb-1">
                    Mã giảng viên (tùy chọn)
                  </label>
                  <input
                    id="reg-code"
                    type="text"
                    value={regLecturerCode}
                    onChange={(e) => setRegLecturerCode(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#1E3A8A]"
                    placeholder="VD: GV-CNTT-012"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="reg-fullname" className="block text-xs font-medium text-slate-700 mb-1">
                  Họ và tên (kèm học hàm / học vị) *
                </label>
                <input
                  id="reg-fullname"
                  type="text"
                  required
                  value={regFullName}
                  onChange={(e) => setRegFullName(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#1E3A8A]"
                  placeholder="VD: ThS. Nguyễn Văn An"
                />
              </div>

              <div>
                <label htmlFor="reg-unit" className="block text-xs font-medium text-slate-700 mb-1">
                  Khoa / Đơn vị công tác *
                </label>
                <input
                  id="reg-unit"
                  type="text"
                  required
                  value={regUnit}
                  onChange={(e) => setRegUnit(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#1E3A8A]"
                  placeholder="VD: Khoa Công nghệ Thông tin"
                />
              </div>

              <div>
                <label htmlFor="reg-password" className="block text-xs font-medium text-slate-700 mb-1">
                  Mật khẩu (tối thiểu 8 ký tự) *
                </label>
                <input
                  id="reg-password"
                  type="password"
                  required
                  minLength={8}
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#1E3A8A]"
                  placeholder="Nhập mật khẩu mạnh"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#1E3A8A] rounded-lg hover:bg-[#172D6B] disabled:opacity-60 transition-colors"
              >
                <UserPlus className="w-4 h-4" />
                <span>{loading ? 'Đang tạo tài khoản...' : 'Đăng ký tài khoản PI'}</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
