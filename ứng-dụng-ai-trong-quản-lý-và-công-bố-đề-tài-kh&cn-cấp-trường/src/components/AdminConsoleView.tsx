import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { KeyRound, Lock, Pencil, Plus, RefreshCw, Search, Unlock } from 'lucide-react';
import { apiClient } from '../services/apiClient';
import type { AdminUserRecord, ReviewerProfile, SimulatedAccount } from '../types/academic';
import { SlideOverDrawer } from './ui/SlideOverDrawer';

interface AdminConsoleViewProps {
  activeAccount: SimulatedAccount;
  reviewers?: ReviewerProfile[];
  onCreateReviewer?: (payload: {
    name: string;
    academicTitle: string;
    affiliation: string;
    internalTvu: boolean;
    unit: string;
    narrowSpecialties: string[];
    keywords: string[];
  }) => Promise<boolean>;
  onUpdateReviewer?: (
    reviewerId: string,
    payload: {
      name: string;
      academicTitle: string;
      affiliation: string;
      internalTvu: boolean;
      unit: string;
      narrowSpecialties: string[];
      keywords: string[];
    },
  ) => Promise<boolean>;
  onDeleteReviewer?: (reviewerId: string) => Promise<boolean>;
  onNotify: (msg: string) => void;
}

const ROLE_OPTIONS: Array<{ value: AdminUserRecord['role']; label: string }> = [
  { value: 'RESEARCH_MANAGER', label: 'Quản lý KH&CN (Trưởng phòng)' },
  { value: 'JOURNAL_MANAGER', label: 'Quản lý Tạp chí (Tổng Biên tập)' },
  { value: 'RESEARCH_SPECIALIST', label: 'Chuyên viên Phòng KH,CN&ĐMST' },
  { value: 'JOURNAL_SPECIALIST', label: 'Chuyên viên Tạp chí Khoa học' },
  { value: 'EXECUTIVE_BOARD', label: 'Ban Giám hiệu' },
  { value: 'PI', label: 'Chủ nhiệm đề tài' },
  { value: 'SYSTEM_ADMIN', label: 'Quản trị hệ thống' },
];

export function AdminConsoleView({ activeAccount, onNotify }: AdminConsoleViewProps) {
  const [users, setUsers] = useState<AdminUserRecord[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Filters
  const [userSearch, setUserSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'ALL' | AdminUserRecord['role']>('ALL');

  // Create / Edit User Drawer
  const [userDrawerOpen, setUserDrawerOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<AdminUserRecord | null>(null);
  const [newUsername, setNewUsername] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newFullName, setNewFullName] = useState('');
  const [newTitle, setNewTitle] = useState('');
  const [newUnit, setNewUnit] = useState('Phòng KH,CN&ĐMST');
  const [newCode, setNewCode] = useState('');
  const [newRole, setNewRole] = useState<AdminUserRecord['role']>('RESEARCH_SPECIALIST');
  const [submittingUser, setSubmittingUser] = useState(false);

  // Reset password inline
  const [resetTarget, setResetTarget] = useState<AdminUserRecord | null>(null);
  const [resetPass, setResetPass] = useState('');

  const loadUsers = async () => {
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
    void loadUsers();
  }, []);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== 'ALL' && u.role !== roleFilter) return false;
      if (!q) return true;
      return (
        u.username.toLowerCase().includes(q) ||
        u.fullName.toLowerCase().includes(q) ||
        u.unit.toLowerCase().includes(q) ||
        u.lecturerCode.toLowerCase().includes(q)
      );
    });
  }, [users, userSearch, roleFilter]);

  const openCreateUserDrawer = () => {
    setEditingUser(null);
    setNewUsername('');
    setNewPassword('');
    setNewFullName('');
    setNewTitle('');
    setNewUnit('Phòng KH,CN&ĐMST');
    setNewCode('');
    setNewRole('RESEARCH_SPECIALIST');
    setUserDrawerOpen(true);
  };

  const openEditUserDrawer = (u: AdminUserRecord) => {
    setEditingUser(u);
    setNewUsername(u.username);
    setNewFullName(u.fullName);
    setNewTitle(u.title);
    setNewUnit(u.unit);
    setNewCode(u.lecturerCode);
    setNewRole(u.role);
    setUserDrawerOpen(true);
  };

  const handleSaveUser = async (e: FormEvent) => {
    e.preventDefault();
    setSubmittingUser(true);
    setError(null);
    try {
      if (editingUser) {
        const updated = await apiClient.updateAdminUser(editingUser.id, {
          fullName: newFullName.trim(),
          title: newTitle.trim(),
          unit: newUnit.trim(),
        });
        setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
        onNotify(`Đã cập nhật thông tin tài khoản "${updated.username}".`);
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
      setUserDrawerOpen(false);
      setEditingUser(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Lưu tài khoản thất bại.');
    } finally {
      setSubmittingUser(false);
    }
  };

  const handleChangeRole = async (user: AdminUserRecord, nextRole: AdminUserRecord['role']) => {
    if (user.role === nextRole) return;
    setBusyId(user.id);
    setError(null);
    try {
      const updated = await apiClient.updateAdminUser(user.id, { role: nextRole });
      setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
      onNotify(
        `Đã đổi vai trò "${updated.username}" thành ${updated.roleLabel} (các phiên đăng nhập cũ đã bị thu hồi).`,
      );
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
      const updated = await apiClient.updateAdminUser(user.id, { active: !user.active });
      setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
      onNotify(
        updated.active
          ? `Đã mở khóa tài khoản "${updated.username}".`
          : `Đã khóa tài khoản "${updated.username}" và thu hồi phiên đăng nhập.`,
      );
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
      const updated = await apiClient.resetAdminUserPassword(resetTarget.id, resetPass);
      setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
      onNotify(
        `Đã cấp lại mật khẩu cho "${updated.username}" và thu hồi các phiên đăng nhập cũ.`,
      );
      setResetTarget(null);
      setResetPass('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Cấp lại mật khẩu thất bại.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4" data-enter="">
        <div>
          <h1 className="font-editorial text-[30px] sm:text-[34px] text-[var(--ink)]">
            Quản trị hệ thống
          </h1>
          <p className="text-[15px] text-[var(--muted)] mt-1">
            Cấp phát tài khoản, phân quyền 6 vai trò nghiệp vụ &amp; Quản trị hệ thống, khóa tài
            khoản và đặt lại mật khẩu.
          </p>
        </div>

        <button type="button" onClick={openCreateUserDrawer} className="btn-primary shrink-0">
          <Plus className="w-4 h-4" />
          <span>Cấp tài khoản mới</span>
        </button>
      </div>

      {error && <div className="callout-ledger callout-ledger--danger">{error}</div>}

      <section className="ledger-sheet overflow-hidden">
        <div className="p-4 border-b border-[var(--line)] flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[240px]">
            <div className="relative flex-1 min-w-[200px] max-w-sm">
              <Search className="w-4 h-4 text-[var(--muted)] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Tìm tên đăng nhập, họ tên, mã CB, đơn vị..."
                className="field-input pl-9"
              />
            </div>
            <select
              aria-label="Lọc theo vai trò"
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value as 'ALL' | AdminUserRecord['role'])}
              className="field-input w-auto"
            >
              <option value="ALL">Tất cả vai trò ({users.length})</option>
              {ROLE_OPTIONS.map((r) => (
                <option key={r.value} value={r.value}>
                  {r.label}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() => void loadUsers()}
            disabled={loadingUsers}
            className="btn-secondary btn-sm min-h-[38px]"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingUsers ? 'animate-spin' : ''}`} />
            <span>Làm mới</span>
          </button>
        </div>

        {resetTarget && (
          <form
            onSubmit={(e) => void handleResetPassword(e)}
            className="m-4 callout-ledger callout-ledger--action flex flex-wrap items-center justify-between gap-3"
          >
            <div className="text-[14px] text-[var(--ink)]">
              <span className="font-medium">Cấp lại mật khẩu cho {resetTarget.username}</span> (
              {resetTarget.fullName}) - các phiên đăng nhập cũ sẽ bị thu hồi ngay lập tức.
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="password"
                required
                minLength={8}
                value={resetPass}
                onChange={(e) => setResetPass(e.target.value)}
                placeholder="Mật khẩu mới (≥ 8 ký tự)"
                className="field-input w-52 min-h-[36px]"
              />
              <button
                type="button"
                onClick={() => {
                  setResetTarget(null);
                  setResetPass('');
                }}
                className="btn-secondary btn-sm"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={busyId === resetTarget.id}
                className="btn-danger-outline"
              >
                Đặt lại mật khẩu
              </button>
            </div>
          </form>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-[14px] text-left border-collapse">
            <thead className="bg-[var(--g-main)]/55 text-[13px] text-[var(--muted)] border-b border-[var(--line)]">
              <tr>
                <th className="py-3 px-4 font-medium">Tài khoản</th>
                <th className="py-3 px-4 font-medium">Họ tên &amp; Đơn vị</th>
                <th className="py-3 px-4 font-medium">Vai trò</th>
                <th className="py-3 px-4 font-medium">Trạng thái</th>
                <th className="py-3 px-4 font-medium text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--line)]">
              {filteredUsers.map((u) => {
                const isSelf =
                  u.username.toLowerCase() === (activeAccount.username ?? '').toLowerCase();
                return (
                  <tr key={u.id} className="hover:bg-[var(--g-main)]/50">
                    <td className="py-3.5 px-4 font-mono text-[13px] whitespace-nowrap">
                      <div className="font-medium text-[var(--ink)]">{u.username}</div>
                      <div className="text-[var(--muted)]">{u.lecturerCode}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-medium text-[var(--ink)]">{u.fullName}</div>
                      <div className="text-[13px] text-[var(--muted)]">
                        {u.unit}
                        {u.title ? ` · ${u.title}` : ''}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <select
                        aria-label={`Vai trò của ${u.username}`}
                        value={u.role}
                        disabled={isSelf || busyId === u.id}
                        onChange={(e) =>
                          void handleChangeRole(u, e.target.value as AdminUserRecord['role'])
                        }
                        className="field-input min-h-[34px] py-1 text-[13px] w-auto"
                      >
                        {ROLE_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1.5 text-[13px] font-medium ${
                          u.active ? 'text-[var(--ink)]' : 'text-[#9E2A2B]'
                        }`}
                      >
                        <span
                          className={
                            u.active
                              ? 'status-dot status-dot--ink'
                              : 'status-dot status-dot--danger'
                          }
                          aria-hidden="true"
                        />
                        {u.active ? 'Hoạt động' : 'Đã khóa'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={busyId === u.id}
                          onClick={() => openEditUserDrawer(u)}
                          className="btn-secondary btn-sm"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>Sửa</span>
                        </button>
                        <button
                          type="button"
                          disabled={busyId === u.id}
                          onClick={() => {
                            setResetTarget(u);
                            setResetPass('');
                          }}
                          className="btn-secondary btn-sm"
                        >
                          <KeyRound className="w-3.5 h-3.5" />
                          <span>Đặt lại MK</span>
                        </button>
                        <button
                          type="button"
                          disabled={isSelf || busyId === u.id}
                          onClick={() => void handleToggleActive(u)}
                          className={`btn-secondary btn-sm ${
                            u.active ? 'hover:text-[#9E2A2B]' : ''
                          }`}
                        >
                          {u.active ? (
                            <Lock className="w-3.5 h-3.5" />
                          ) : (
                            <Unlock className="w-3.5 h-3.5" />
                          )}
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

      <SlideOverDrawer
        open={userDrawerOpen}
        onClose={() => setUserDrawerOpen(false)}
        title={
          editingUser ? `Chỉnh sửa tài khoản ${editingUser.username}` : 'Cấp tài khoản hệ thống mới'
        }
        subtitle={
          editingUser
            ? 'Cập nhật họ tên, chức danh và đơn vị công tác của cán bộ.'
            : 'Tài khoản mới có thể đăng nhập ngay bằng mật khẩu khởi tạo.'
        }
      >
        <form onSubmit={(e) => void handleSaveUser(e)} className="space-y-4">
          {!editingUser && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="field-label">Tên đăng nhập *</label>
                  <input
                    type="text"
                    required
                    minLength={3}
                    pattern="[a-zA-Z0-9._-]+"
                    title="Chỉ gồm chữ, số, dấu chấm, gạch ngang hoặc gạch dưới"
                    value={newUsername}
                    onChange={(e) => setNewUsername(e.target.value)}
                    placeholder="cuong.nv"
                    className="field-input"
                  />
                </div>
                <div>
                  <label className="field-label">Mật khẩu khởi tạo (≥ 8 ký tự) *</label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="field-input"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="field-label">Vai trò hệ thống *</label>
                  <select
                    value={newRole}
                    onChange={(e) => setNewRole(e.target.value as AdminUserRecord['role'])}
                    className="field-input"
                  >
                    {ROLE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="field-label">Mã cán bộ (tùy chọn)</label>
                  <input
                    type="text"
                    value={newCode}
                    onChange={(e) => setNewCode(e.target.value)}
                    placeholder="Tự sinh nếu để trống"
                    className="field-input font-mono"
                  />
                </div>
              </div>
            </>
          )}

          <div>
            <label className="field-label">Họ và tên *</label>
            <input
              type="text"
              required
              value={newFullName}
              onChange={(e) => setNewFullName(e.target.value)}
              placeholder="ThS. Nguyễn Văn Cường"
              className="field-input"
            />
          </div>

          <div>
            <label className="field-label">Đơn vị công tác *</label>
            <input
              type="text"
              required
              value={newUnit}
              onChange={(e) => setNewUnit(e.target.value)}
              placeholder="Phòng KH,CN&ĐMST / Tạp chí Khoa học / Khoa Luật..."
              className="field-input"
            />
          </div>

          <div>
            <label className="field-label">Chức danh hiển thị (tùy chọn)</label>
            <input
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Mặc định theo vai trò nếu để trống"
              className="field-input"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-[var(--line)]">
            <button
              type="button"
              onClick={() => setUserDrawerOpen(false)}
              className="btn-secondary"
            >
              Hủy
            </button>
            <button type="submit" disabled={submittingUser} className="btn-primary">
              {submittingUser
                ? 'Đang lưu...'
                : editingUser
                  ? 'Lưu thay đổi'
                  : 'Xác nhận cấp tài khoản'}
            </button>
          </div>
        </form>
      </SlideOverDrawer>
    </div>
  );
}
