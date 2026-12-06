import { useEffect, useState, type FormEvent } from 'react';
import {
  KeyRound,
  Lock,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Unlock,
  UserPlus,
  Users,
} from 'lucide-react';
import { apiClient } from '../services/apiClient';
import type { AdminUserRecord, ReviewerProfile, SimulatedAccount } from '../types/academic';

interface AdminConsoleViewProps {
  activeAccount: SimulatedAccount;
  reviewers: ReviewerProfile[];
  onCreateReviewer: (payload: {
    name: string;
    academicTitle: string;
    affiliation: string;
    internalTvu: boolean;
    unit: string;
    narrowSpecialties: string[];
    keywords: string[];
  }) => Promise<boolean>;
  onDeleteReviewer: (reviewerId: string) => Promise<boolean>;
  onNotify: (msg: string) => void;
  sandboxUsers?: AdminUserRecord[];
}

const ROLE_OPTIONS: Array<{ value: AdminUserRecord['role']; label: string }> = [
  { value: 'PI', label: 'Chủ nhiệm đề tài (PI)' },
  { value: 'RESEARCH_MANAGER', label: 'Quản lý NCKH (Phòng KHCN)' },
  { value: 'JOURNAL_MANAGER', label: 'Quản lý Tạp chí (Tòa soạn)' },
  { value: 'EXECUTIVE_BOARD', label: 'Ban Giám hiệu / Quản trị' },
];

export function AdminConsoleView({
  activeAccount,
  reviewers,
  onCreateReviewer,
  onDeleteReviewer,
  onNotify,
  sandboxUsers,
}: AdminConsoleViewProps) {
  const [tab, setTab] = useState<'users' | 'reviewers'>('users');
  const [users, setUsers] = useState<AdminUserRecord[]>(sandboxUsers ?? []);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Create user form
  const [showCreateUser, setShowCreateUser] = useState(false);
  const [newUsername, setNewUsername] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newFullName, setNewFullName] = useState('');
  const [newTitle, setNewTitle] = useState('');
  const [newUnit, setNewUnit] = useState('Phòng KHCN-ĐMST');
  const [newCode, setNewCode] = useState('');
  const [newRole, setNewRole] = useState<AdminUserRecord['role']>('RESEARCH_MANAGER');
  const [submittingUser, setSubmittingUser] = useState(false);

  // Reset password dialog
  const [resetTarget, setResetTarget] = useState<AdminUserRecord | null>(null);
  const [resetPass, setResetPass] = useState('');

  // Create reviewer form
  const [showCreateReviewer, setShowCreateReviewer] = useState(false);
  const [rvName, setRvName] = useState('');
  const [rvTitle, setRvTitle] = useState('Tiến sĩ');
  const [rvAffiliation, setRvAffiliation] = useState('');
  const [rvUnit, setRvUnit] = useState('');
  const [rvInternal, setRvInternal] = useState(false);
  const [rvSpecialties, setRvSpecialties] = useState('');
  const [rvKeywords, setRvKeywords] = useState('');
  const [submittingReviewer, setSubmittingReviewer] = useState(false);

  const isSandbox = Boolean(sandboxUsers);

  const loadUsers = async () => {
    if (isSandbox) return;
    setLoadingUsers(true);
    setError(null);
    try {
      const list = await apiClient.listAdminUsers();
      setUsers(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải danh sách tài khoản.');
    } finally {
      setLoadingUsers(false);
    }
  };

  useEffect(() => {
    if (!isSandbox) {
      void loadUsers();
    }
  }, [isSandbox]);

  const handleCreateUser = async (e: FormEvent) => {
    e.preventDefault();
    setSubmittingUser(true);
    setError(null);
    try {
      if (isSandbox) {
        const fake: AdminUserRecord = {
          id: `sbx-u-${Date.now()}`,
          username: newUsername.trim().toLowerCase(),
          fullName: newFullName.trim(),
          title: newTitle.trim() || 'Cán bộ Sandbox',
          unit: newUnit.trim(),
          lecturerCode: newCode.trim().toUpperCase() || `CB-SBX-${users.length + 1}`,
          role: newRole,
          roleLabel: ROLE_OPTIONS.find((r) => r.value === newRole)?.label ?? newRole,
          active: true,
          tokenVersion: 0,
        };
        setUsers((prev) => [...prev, fake]);
        onNotify(`[Sandbox] Đã tạo tài khoản ${fake.username} (${fake.roleLabel}).`);
      } else {
        const created = await apiClient.createAdminUser({
          username: newUsername.trim(),
          password: newPassword,
          fullName: newFullName.trim(),
          title: newTitle.trim() || undefined,
          unit: newUnit.trim(),
          lecturerCode: newCode.trim() || undefined,
          role: newRole,
        });
        setUsers((prev) => [...prev, created]);
        onNotify(`Đã cấp tài khoản "${created.username}" (${created.roleLabel}).`);
      }
      setNewUsername('');
      setNewPassword('');
      setNewFullName('');
      setNewTitle('');
      setNewCode('');
      setShowCreateUser(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Tạo tài khoản thất bại.');
    } finally {
      setSubmittingUser(false);
    }
  };

  const handleChangeRole = async (user: AdminUserRecord, nextRole: AdminUserRecord['role']) => {
    if (user.role === nextRole) return;
    setBusyId(user.id);
    setError(null);
    try {
      if (isSandbox) {
        setUsers((prev) =>
          prev.map((u) =>
            u.id === user.id
              ? {
                  ...u,
                  role: nextRole,
                  roleLabel: ROLE_OPTIONS.find((r) => r.value === nextRole)?.label ?? nextRole,
                  tokenVersion: u.tokenVersion + 1,
                }
              : u,
          ),
        );
        onNotify(`[Sandbox] Đã đổi vai trò ${user.username} -> ${nextRole}.`);
      } else {
        const updated = await apiClient.updateAdminUser(user.id, { role: nextRole });
        setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
        onNotify(`Đã đổi vai trò "${updated.username}" thành ${updated.roleLabel} (đã thu hồi JWT cũ).`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Đổi vai trò thất bại.');
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleActive = async (user: AdminUserRecord) => {
    setBusyId(user.id);
    setError(null);
    try {
      if (isSandbox) {
        setUsers((prev) =>
          prev.map((u) =>
            u.id === user.id ? { ...u, active: !u.active, tokenVersion: u.tokenVersion + 1 } : u,
          ),
        );
        onNotify(`[Sandbox] Đã ${user.active ? 'khóa' : 'mở khóa'} tài khoản ${user.username}.`);
      } else {
        const updated = await apiClient.updateAdminUser(user.id, { active: !user.active });
        setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
        onNotify(
          updated.active
            ? `Đã mở khóa tài khoản "${updated.username}".`
            : `Đã khóa tài khoản "${updated.username}" và thu hồi phiên đăng nhập.`,
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Thay đổi trạng thái khóa thất bại.');
    } finally {
      setBusyId(null);
    }
  };

  const handleResetPassword = async (e: FormEvent) => {
    e.preventDefault();
    if (!resetTarget) return;
    setBusyId(resetTarget.id);
    setError(null);
    try {
      if (isSandbox) {
        setUsers((prev) =>
          prev.map((u) =>
            u.id === resetTarget.id ? { ...u, tokenVersion: u.tokenVersion + 1 } : u,
          ),
        );
        onNotify(`[Sandbox] Đã cấp lại mật khẩu cho ${resetTarget.username}.`);
      } else {
        const updated = await apiClient.resetAdminUserPassword(resetTarget.id, resetPass);
        setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
        onNotify(`Đã cấp lại mật khẩu cho "${updated.username}" và vô hiệu hóa JWT cũ.`);
      }
      setResetTarget(null);
      setResetPass('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Cấp lại mật khẩu thất bại.');
    } finally {
      setBusyId(null);
    }
  };

  const handleAddReviewer = async (e: FormEvent) => {
    e.preventDefault();
    setSubmittingReviewer(true);
    setError(null);
    const ok = await onCreateReviewer({
      name: rvName.trim(),
      academicTitle: rvTitle.trim(),
      affiliation: rvAffiliation.trim(),
      internalTvu: rvInternal,
      unit: rvUnit.trim(),
      narrowSpecialties: rvSpecialties.split(',').map((s) => s.trim()).filter(Boolean),
      keywords: rvKeywords.split(',').map((s) => s.trim()).filter(Boolean),
    });
    setSubmittingReviewer(false);
    if (ok) {
      setRvName('');
      setRvAffiliation('');
      setRvUnit('');
      setRvSpecialties('');
      setRvKeywords('');
      setShowCreateReviewer(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-xl p-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-[#1E3A8A]/10 text-[#1E3A8A] flex items-center justify-center">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Quản trị Hệ thống &amp; Danh mục Chuyên gia</h2>
            <p className="text-xs text-slate-500">
              Cấp phát tài khoản cán bộ/giảng viên, thu hồi JWT tức thì khi khóa/đổi vai trò, và quản lý danh mục Phản biện Tạp chí.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setTab('users')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors ${
              tab === 'users'
                ? 'bg-[#1E3A8A] text-white border-[#1E3A8A]'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Tài khoản ({users.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('reviewers')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors ${
              tab === 'reviewers'
                ? 'bg-[#1E3A8A] text-white border-[#1E3A8A]'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>Phản biện ({reviewers.length})</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="px-4 py-2.5 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg">
          {error}
        </div>
      )}

      {tab === 'users' && (
        <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Danh sách Tài khoản Hệ thống</h3>
              <p className="text-xs text-slate-500">
                Mọi thay đổi vai trò, khóa tài khoản hoặc cấp lại mật khẩu đều tăng <code className="font-mono">tokenVersion</code> để vô hiệu hóa JWT cũ ngay lập tức.
              </p>
            </div>
            <div className="flex items-center gap-2">
              {!isSandbox && (
                <button
                  type="button"
                  onClick={() => void loadUsers()}
                  disabled={loadingUsers}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loadingUsers ? 'animate-spin' : ''}`} />
                  <span>Làm mới</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowCreateUser((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-[#1E3A8A] rounded-lg hover:bg-[#172D6B]"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Cấp tài khoản mới</span>
              </button>
            </div>
          </div>

          {showCreateUser && (
            <form onSubmit={(e) => void handleCreateUser(e)} className="p-4 bg-slate-50 border border-slate-200 rounded-xl grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Tên đăng nhập *</label>
                <input
                  type="text"
                  required
                  minLength={3}
                  value={newUsername}
                  onChange={(e) => setNewUsername(e.target.value)}
                  placeholder="vd: cuong.nv"
                  className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Mật khẩu khởi tạo (≥ 8 ký tự) *</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Nhập mật khẩu mạnh..."
                  className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Vai trò hệ thống *</label>
                <select
                  value={newRole}
                  onChange={(e) => setNewRole(e.target.value as AdminUserRecord['role'])}
                  className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
                >
                  {ROLE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Họ và tên *</label>
                <input
                  type="text"
                  required
                  value={newFullName}
                  onChange={(e) => setNewFullName(e.target.value)}
                  placeholder="vd: ThS. Nguyễn Văn Cường"
                  className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Đơn vị công tác *</label>
                <input
                  type="text"
                  required
                  value={newUnit}
                  onChange={(e) => setNewUnit(e.target.value)}
                  placeholder="Phòng KHCN-ĐMST / Khoa Luật..."
                  className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Mã cán bộ (tùy chọn)</label>
                <input
                  type="text"
                  value={newCode}
                  onChange={(e) => setNewCode(e.target.value)}
                  placeholder="Tự sinh nếu để trống"
                  className="w-full px-3 py-1.5 text-xs font-mono bg-white border border-slate-200 rounded-lg"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">Chức danh hiển thị (tùy chọn)</label>
                <input
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="Mặc định theo vai trò nếu để trống"
                  className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
                />
              </div>
              <div className="flex items-end justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowCreateUser(false)}
                  className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-100"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={submittingUser}
                  className="px-3.5 py-1.5 text-xs font-semibold text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 disabled:opacity-60"
                >
                  {submittingUser ? 'Đang tạo...' : 'Xác nhận cấp tài khoản'}
                </button>
              </div>
            </form>
          )}

          {resetTarget && (
            <form
              onSubmit={(e) => void handleResetPassword(e)}
              className="p-3.5 bg-amber-50 border border-amber-300 rounded-lg flex flex-wrap items-center justify-between gap-3"
            >
              <div className="text-xs text-amber-900">
                <strong>Cấp lại mật khẩu cho {resetTarget.username}</strong> ({resetTarget.fullName}) — phiên JWT cũ sẽ bị hủy ngay.
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="password"
                  required
                  minLength={8}
                  value={resetPass}
                  onChange={(e) => setResetPass(e.target.value)}
                  placeholder="Mật khẩu mới (≥ 8 ký tự)"
                  className="px-2.5 py-1.5 text-xs bg-white border border-amber-300 rounded-md w-52"
                />
                <button
                  type="button"
                  onClick={() => {
                    setResetTarget(null);
                    setResetPass('');
                  }}
                  className="px-2.5 py-1.5 text-xs text-slate-700 bg-white border border-slate-200 rounded-md"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={busyId === resetTarget.id}
                  className="px-3 py-1.5 text-xs font-semibold text-white bg-amber-700 rounded-md hover:bg-amber-800 disabled:opacity-60"
                >
                  Đặt lại mật khẩu
                </button>
              </div>
            </form>
          )}

          <div className="overflow-x-auto border border-slate-200 rounded-lg">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-3 font-semibold">Tài khoản</th>
                  <th className="py-2.5 px-3 font-semibold">Họ tên &amp; Đơn vị</th>
                  <th className="py-2.5 px-3 font-semibold">Vai trò</th>
                  <th className="py-2.5 px-3 font-semibold">Trạng thái</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => {
                  const isSelf = u.username.toLowerCase() === (activeAccount.username ?? '').toLowerCase();
                  return (
                    <tr key={u.id} className="hover:bg-slate-50/60">
                      <td className="py-2.5 px-3 font-mono">
                        <div className="font-semibold text-slate-900">{u.username}</div>
                        <div className="text-[11px] text-slate-500">{u.lecturerCode} · v{u.tokenVersion}</div>
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="font-medium text-slate-900">{u.fullName}</div>
                        <div className="text-slate-500">{u.unit}</div>
                      </td>
                      <td className="py-2.5 px-3">
                        <select
                          aria-label={`Vai trò của ${u.username}`}
                          value={u.role}
                          disabled={isSelf || busyId === u.id}
                          onChange={(e) => void handleChangeRole(u, e.target.value as AdminUserRecord['role'])}
                          className="px-2 py-1 text-xs bg-white border border-slate-200 rounded-md disabled:bg-slate-100"
                        >
                          {ROLE_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-2.5 px-3">
                        {u.active ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                            Hoạt động
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-red-50 text-red-700 border border-red-200">
                            Đã khóa
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={busyId === u.id}
                            onClick={() => {
                              setResetTarget(u);
                              setResetPass('');
                            }}
                            className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50"
                          >
                            <KeyRound className="w-3 h-3" />
                            <span>Reset MK</span>
                          </button>
                          <button
                            type="button"
                            disabled={isSelf || busyId === u.id}
                            onClick={() => void handleToggleActive(u)}
                            className={`inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-md border disabled:opacity-40 ${
                              u.active
                                ? 'text-red-700 bg-red-50 border-red-200 hover:bg-red-100'
                                : 'text-emerald-700 bg-emerald-50 border-emerald-200 hover:bg-emerald-100'
                            }`}
                          >
                            {u.active ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
                            <span>{u.active ? 'Khóa' : 'Mở khóa'}</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {tab === 'reviewers' && (
        <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Danh mục Chuyên gia Phản biện Tạp chí</h3>
              <p className="text-xs text-slate-500">
                Nguồn dữ liệu chuẩn để Tòa soạn đối chiếu xung đột lợi ích (COI) và mời phản biện kín 2 chiều.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowCreateReviewer((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-[#1E3A8A] rounded-lg hover:bg-[#172D6B]"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Thêm chuyên gia phản biện</span>
            </button>
          </div>

          {showCreateReviewer && (
            <form onSubmit={(e) => void handleAddReviewer(e)} className="p-4 bg-slate-50 border border-slate-200 rounded-xl grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Họ tên chuyên gia *</label>
                <input
                  type="text"
                  required
                  value={rvName}
                  onChange={(e) => setRvName(e.target.value)}
                  placeholder="vd: PGS.TS. Nguyễn Minh Anh"
                  className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Học hàm / Học vị *</label>
                <input
                  type="text"
                  required
                  value={rvTitle}
                  onChange={(e) => setRvTitle(e.target.value)}
                  placeholder="Phó Giáo sư · Tiến sĩ"
                  className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Cơ quan công tác *</label>
                <input
                  type="text"
                  required
                  value={rvAffiliation}
                  onChange={(e) => setRvAffiliation(e.target.value)}
                  placeholder="ĐH Quốc gia Hà Nội / ĐH Trưng Vương"
                  className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Đơn vị / Khoa *</label>
                <input
                  type="text"
                  required
                  value={rvUnit}
                  onChange={(e) => setRvUnit(e.target.value)}
                  placeholder="Khoa Công nghệ Thông tin"
                  className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Chuyên môn hẹp (cách nhau dấu phẩy)</label>
                <input
                  type="text"
                  value={rvSpecialties}
                  onChange={(e) => setRvSpecialties(e.target.value)}
                  placeholder="Trí tuệ nhân tạo, Luật kinh tế"
                  className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Từ khóa (cách nhau dấu phẩy)</label>
                <input
                  type="text"
                  value={rvKeywords}
                  onChange={(e) => setRvKeywords(e.target.value)}
                  placeholder="LLM, Thị giác máy tính"
                  className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
                />
              </div>
              <div className="md:col-span-2 flex items-center gap-2">
                <input
                  id="rv-internal"
                  type="checkbox"
                  checked={rvInternal}
                  onChange={(e) => setRvInternal(e.target.checked)}
                />
                <label htmlFor="rv-internal" className="text-xs text-slate-700">
                  Cán bộ nội bộ Trường Đại học Trưng Vương (để hệ thống tự cảnh báo COI cùng đơn vị)
                </label>
              </div>
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowCreateReviewer(false)}
                  className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={submittingReviewer}
                  className="px-3.5 py-1.5 text-xs font-semibold text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 disabled:opacity-60"
                >
                  {submittingReviewer ? 'Đang lưu...' : 'Lưu chuyên gia'}
                </button>
              </div>
            </form>
          )}

          {reviewers.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-500 bg-slate-50 border border-dashed border-slate-200 rounded-lg">
              Chưa có chuyên gia phản biện nào. Nhấn &ldquo;Thêm chuyên gia phản biện&rdquo; để khởi tạo danh mục cho Tòa soạn.
            </div>
          ) : (
            <div className="overflow-x-auto border border-slate-200 rounded-lg">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-3 font-semibold">Chuyên gia</th>
                    <th className="py-2.5 px-3 font-semibold">Đơn vị / Cơ quan</th>
                    <th className="py-2.5 px-3 font-semibold">Chuyên môn</th>
                    <th className="py-2.5 px-3 font-semibold text-center">Đang phản biện</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {reviewers.map((rev) => (
                    <tr key={rev.id} className="hover:bg-slate-50/60">
                      <td className="py-2.5 px-3">
                        <div className="font-medium text-slate-900">{rev.name}</div>
                        <div className="text-[11px] text-slate-500">{rev.academicTitle}</div>
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="text-slate-800">{rev.affiliation}</div>
                        <div className="text-[11px] text-slate-500">
                          {rev.unit} {rev.isInternalTVU ? '· Nội bộ TVU' : '· Ngoài trường'}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-slate-600">
                        {rev.narrowSpecialties.join(', ') || '—'}
                      </td>
                      <td className="py-2.5 px-3 text-center font-mono">{rev.activeReviews}</td>
                      <td className="py-2.5 px-3 text-right">
                        <button
                          type="button"
                          onClick={() => void onDeleteReviewer(rev.id)}
                          className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-md hover:bg-red-100"
                          title="Xóa chuyên gia chưa được phân công"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>Xóa</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
