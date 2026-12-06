import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import {
  Activity,
  BookOpen,
  FolderKanban,
  HelpCircle,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  Scale,
  ShieldCheck,
  UserCog,
  X,
} from 'lucide-react';
import {
  apiClient,
  getStoredToken,
  setStoredToken,
  setUnauthorizedHandler,
  subscribeRealtimeEvents,
} from './services/apiClient';
import type {
  ActiveNavSection,
  AiProposalRecord,
  AiRunRecord,
  DashboardSummary,
  DossierItemStatus,
  HealthStatus,
  HumanDecisionLog,
  JournalManuscript,
  JournalStepIndex,
  ResearchOutputRecord,
  ResearchProject,
  ReviewerProfile,
  SimulatedAccount,
} from './types/academic';
import { LoginView } from './components/LoginView';

const ExecutiveDashboardView = lazy(() =>
  import('./components/ExecutiveDashboardView').then((m) => ({ default: m.ExecutiveDashboardView })),
);
const QD402ModuleView = lazy(() =>
  import('./components/QD402ModuleView').then((m) => ({ default: m.QD402ModuleView })),
);
const JournalModuleView = lazy(() =>
  import('./components/JournalModuleView').then((m) => ({ default: m.JournalModuleView })),
);
const QD287HemisView = lazy(() =>
  import('./components/QD287HemisView').then((m) => ({ default: m.QD287HemisView })),
);
const AIGovernanceView = lazy(() =>
  import('./components/AIGovernanceView').then((m) => ({ default: m.AIGovernanceView })),
);
const UserGuideView = lazy(() =>
  import('./components/UserGuideView').then((m) => ({ default: m.UserGuideView })),
);
const AdminConsoleView = lazy(() =>
  import('./components/AdminConsoleView').then((m) => ({ default: m.AdminConsoleView })),
);
const SandboxWorkspace = lazy(() => import('./sandbox/SandboxWorkspace'));

const NAV_ITEMS: Array<{
  id: ActiveNavSection;
  label: string;
  breadcrumb: string;
  icon: typeof LayoutDashboard;
}> = [
  {
    id: 'dashboard',
    label: 'Điều hành & Cảnh báo',
    breadcrumb: 'Ban Giám hiệu / Tổng quan KH&CN',
    icon: LayoutDashboard,
  },
  {
    id: 'qd402',
    label: 'Đề tài KH&CN (QĐ 402)',
    breadcrumb: 'Phân hệ 1 / Vòng đời 07 giai đoạn',
    icon: FolderKanban,
  },
  {
    id: 'journal',
    label: 'Tòa soạn Tạp chí (12 bước)',
    breadcrumb: 'Phân hệ 2 / Quy trình xuất bản & COI',
    icon: BookOpen,
  },
  {
    id: 'qd287_hemis',
    label: 'Quy đổi QĐ 287 & HEMIS',
    breadcrumb: 'Thẩm định NCKH / Quy đổi giờ chuẩn',
    icon: Scale,
  },
  {
    id: 'ai_governance',
    label: 'Kiểm soát AI & MCP',
    breadcrumb: 'AI Control Plane / Proposals, MCP & Audit',
    icon: ShieldCheck,
  },
  {
    id: 'admin_console',
    label: 'Quản trị hệ thống',
    breadcrumb: 'Quản trị / Tài khoản, Phân quyền & Phản biện',
    icon: UserCog,
  },
  {
    id: 'user_guide',
    label: 'Hướng dẫn sử dụng',
    breadcrumb: 'Trợ giúp / Tài liệu vận hành',
    icon: HelpCircle,
  },
];

export default function App() {
  const [authChecking, setAuthChecking] = useState(true);
  const [sandboxMode, setSandboxMode] = useState(false);
  const [activeAccount, setActiveAccount] = useState<SimulatedAccount | null>(null);
  const [health, setHealth] = useState<HealthStatus | null>(null);

  const [activeNav, setActiveNav] = useState<ActiveNavSection>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [dashboardSummary, setDashboardSummary] = useState<DashboardSummary | null>(null);
  const [projects, setProjects] = useState<ResearchProject[]>([]);
  const [manuscripts, setManuscripts] = useState<JournalManuscript[]>([]);
  const [reviewers, setReviewers] = useState<ReviewerProfile[]>([]);
  const [outputs, setOutputs] = useState<ResearchOutputRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<HumanDecisionLog[]>([]);
  const [aiRuns, setAiRuns] = useState<AiRunRecord[]>([]);
  const [aiProposals, setAiProposals] = useState<AiProposalRecord[]>([]);

  const [selectedProjectId, setSelectedProjectId] = useState<string>('');
  const [selectedManuscriptId, setSelectedManuscriptId] = useState<string>('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [realtimeConnected, setRealtimeConnected] = useState(false);

  const [pwModalOpen, setPwModalOpen] = useState(false);
  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [pwError, setPwError] = useState<string | null>(null);
  const [pwSaving, setPwSaving] = useState(false);

  const refreshSeqRef = useRef(0);
  const debounceTimerRef = useRef<number | null>(null);
  const lastRefreshAtRef = useRef(0);
  const realtimeConnectedRef = useRef(false);

  const clearSessionState = useCallback(() => {
    refreshSeqRef.current += 1;
    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
    setActiveAccount(null);
    setDashboardSummary(null);
    setProjects([]);
    setManuscripts([]);
    setReviewers([]);
    setOutputs([]);
    setAuditLogs([]);
    setAiRuns([]);
    setAiProposals([]);
    setSelectedProjectId('');
    setSelectedManuscriptId('');
    setRealtimeConnected(false);
    realtimeConnectedRef.current = false;
    setPwModalOpen(false);
    setCurrentPw('');
    setNewPw('');
    setConfirmPw('');
    setPwError(null);
  }, []);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 4500);
  }, []);

  const refreshData = useCallback(async (user: SimulatedAccount): Promise<void> => {
    const seq = ++refreshSeqRef.current;
    const [prjs, mss, revs, outs] = await Promise.all([
      apiClient.listProjects(false),
      apiClient.listManuscripts(),
      apiClient.listReviewers(),
      apiClient.listOutputs(),
    ]);
    if (seq !== refreshSeqRef.current) return;

    lastRefreshAtRef.current = Date.now();
    setProjects(prjs);
    setManuscripts(mss);
    setReviewers(revs);
    setOutputs(outs);

    setSelectedProjectId((prev) => (prjs.some((p) => p.id === prev) ? prev : (prjs[0]?.id ?? '')));
    setSelectedManuscriptId((prev) => (mss.some((m) => m.id === prev) ? prev : (mss[0]?.id ?? '')));

    if (user.permissions.canViewDashboard) {
      apiClient
        .getDashboardSummary()
        .then((summary) => {
          if (seq === refreshSeqRef.current) setDashboardSummary(summary);
        })
        .catch(() => {
          if (seq === refreshSeqRef.current) setDashboardSummary(null);
        });
    } else {
      setDashboardSummary(null);
    }

    if (user.permissions.canViewGovernance) {
      const [logs, runs, props] = await Promise.all([
        apiClient.listAuditLogs(),
        apiClient.listAiRuns(),
        apiClient.listAiProposals(),
      ]);
      if (seq !== refreshSeqRef.current) return;
      setAuditLogs(logs);
      setAiRuns(runs);
      setAiProposals(props);
    } else {
      setAuditLogs([]);
      setAiRuns([]);
      setAiProposals([]);
    }
  }, []);

  const scheduleRefresh = useCallback(
    (user: SimulatedAccount, delayMs = 300) => {
      if (debounceTimerRef.current !== null) {
        window.clearTimeout(debounceTimerRef.current);
      }
      debounceTimerRef.current = window.setTimeout(() => {
        debounceTimerRef.current = null;
        void refreshData(user).catch(() => {});
      }, delayMs);
    },
    [refreshData],
  );

  useEffect(() => {
    setUnauthorizedHandler(() => {
      clearSessionState();
    });

    const init = async () => {
      try {
        if (getStoredToken()) {
          const user = await apiClient.getMe();
          const h = await apiClient.getHealth().catch(() => null);
          setHealth(h);
          setActiveAccount(user);
          setActiveNav(user.defaultNav);
          await refreshData(user);
        } else {
          const h = await apiClient.getHealth().catch(() => null);
          setHealth(h);
        }
      } catch {
        setStoredToken(null);
        clearSessionState();
      } finally {
        setAuthChecking(false);
      }
    };
    void init();
  }, [clearSessionState, refreshData]);

  useEffect(() => {
    if (!activeAccount) {
      setRealtimeConnected(false);
      realtimeConnectedRef.current = false;
      return;
    }
    const unsubscribe = subscribeRealtimeEvents(
      (evt) => {
        // Avoid double refresh for own mutations (already refreshed by wrapAction)
        if (!evt.actor || evt.actor !== activeAccount.username) {
          scheduleRefresh(activeAccount, 300);
        }
        if (evt.actor && evt.actor !== activeAccount.username) {
          showToast(
            `[Realtime] ${evt.actor} cập nhật ${evt.recordCode || evt.module || 'dữ liệu'}: ${evt.summary || 'Đã đồng bộ'}.`,
          );
        }
      },
      (connected) => {
        realtimeConnectedRef.current = connected;
        setRealtimeConnected(connected);
      },
    );
    const onFocus = () => {
      const stale = Date.now() - lastRefreshAtRef.current > 30_000;
      if (!realtimeConnectedRef.current || stale) {
        scheduleRefresh(activeAccount, 200);
      }
    };
    window.addEventListener('focus', onFocus);
    return () => {
      unsubscribe();
      window.removeEventListener('focus', onFocus);
    };
  }, [activeAccount, scheduleRefresh, showToast]);

  const handleAuthenticated = async (user: SimulatedAccount) => {
    clearSessionState();
    try {
      const [h] = await Promise.all([
        apiClient.getHealth().catch(() => null),
        refreshData(user),
      ]);
      setHealth(h);
      setActiveAccount(user);
      setActiveNav(user.defaultNav);
      showToast(`Đăng nhập thành công: ${user.fullName} (${user.roleLabel}).`);
    } catch (err) {
      setActiveAccount(user);
      setActiveNav(user.defaultNav);
      showToast(err instanceof Error ? err.message : 'Không thể tải dữ liệu ban đầu.');
    }
  };

  const handleLogout = () => {
    setStoredToken(null);
    clearSessionState();
  };

  const handleChangePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwError(null);
    if (newPw.length < 10) {
      setPwError('Mật khẩu mới phải có ít nhất 10 ký tự.');
      return;
    }
    if (newPw !== confirmPw) {
      setPwError('Xác nhận mật khẩu mới không khớp.');
      return;
    }
    setPwSaving(true);
    try {
      await apiClient.changePassword(currentPw, newPw);
      const uname = activeAccount?.username;
      const updatedPassword = newPw;
      setCurrentPw('');
      setNewPw('');
      setConfirmPw('');
      setPwModalOpen(false);
      if (uname) {
        try {
          const refreshed = await apiClient.login(uname, updatedPassword);
          setActiveAccount(refreshed.user);
          showToast('Đổi mật khẩu thành công. Các phiên cũ trên thiết bị khác đã bị thu hồi.');
        } catch {
          handleLogout();
        }
      } else {
        handleLogout();
      }
    } catch (err) {
      setPwError(err instanceof Error ? err.message : 'Đổi mật khẩu thất bại.');
    } finally {
      setPwSaving(false);
    }
  };

  const wrapAction = async (fn: () => Promise<void>): Promise<boolean> => {
    try {
      await fn();
      if (activeAccount) {
        await refreshData(activeAccount);
      }
      return true;
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Thao tác thất bại.');
      return false;
    }
  };

  const handleCreateProject = (payload: {
    title: string;
    principalInvestigator: string;
    unit: string;
    field: string;
    budgetMillions: number;
    rawDossierText?: string;
  }) =>
    wrapAction(async () => {
      const created = await apiClient.createProject(payload);
      setSelectedProjectId(created.id);
      showToast(`Đã lưu đề tài mới ${created.code} vào CSDL.`);
    });

  const handleUpdateProject = (projectId: string, rawDossierText: string) =>
    wrapAction(async () => {
      const updated = await apiClient.updateProject(projectId, { rawDossierText });
      showToast(`Đã lưu chỉnh sửa thuyết minh cho ${updated.code}.`);
    });

  const handleUpdateChecklistItem = (
    projectId: string,
    itemCode: string,
    status: DossierItemStatus,
    note?: string,
  ) =>
    wrapAction(async () => {
      const updated = await apiClient.updateChecklistItem(projectId, itemCode, status, note);
      showToast(`Đã cập nhật thành phần hồ sơ QĐ 402 cho ${updated.code}.`);
    });

  const handleAdvanceProjectStage = (projectId: string, note: string) =>
    wrapAction(async () => {
      const updated = await apiClient.advanceProjectStage(projectId, note);
      showToast(`Đã phê duyệt chuyển ${updated.code} sang giai đoạn ${updated.stage}.`);
    });

  const handleRequestProjectRevision = (projectId: string, note: string) =>
    wrapAction(async () => {
      const updated = await apiClient.requestProjectRevision(projectId, note);
      showToast(`Đã ghi nhận yêu cầu bổ sung (TMP-04) cho ${updated.code}.`);
    });

  const handleSyncProjectToJournal = (projectId: string) =>
    wrapAction(async () => {
      const createdMs = await apiClient.syncProjectToJournal(projectId);
      setSelectedManuscriptId(createdMs.id);
      showToast(`Liên thông Chiều 1 thành công → ${createdMs.code}. Bấm "Đã liên thông Tạp chí" để mở bản thảo.`);
    });

  const handleCreateManuscript = (payload: {
    titleVi: string;
    titleEn?: string;
    authors: string;
    affiliation: string;
    field?: string;
    rawManuscriptText?: string;
  }) =>
    wrapAction(async () => {
      const created = await apiClient.createManuscript(payload);
      setSelectedManuscriptId(created.id);
      showToast(`Đã lưu bản thảo mới ${created.code} vào CSDL.`);
    });

  const handleUpdateManuscript = (
    manuscriptId: string,
    payload: { titleEn?: string; rawManuscriptText?: string },
  ) =>
    wrapAction(async () => {
      const updated = await apiClient.updateManuscript(manuscriptId, payload);
      showToast(`Đã lưu chỉnh sửa bản thảo ${updated.code}.`);
    });

  const handleUpdateJournalStep = (id: string, nextStep: JournalStepIndex) =>
    wrapAction(async () => {
      const updated = await apiClient.updateManuscriptStep(id, nextStep);
      showToast(`Đã chuyển ${updated.code} sang Bước ${updated.step}.`);
    });

  const handleAssignReviewer = (manuscriptId: string, reviewerId: string, acknowledgeWarning = false) =>
    wrapAction(async () => {
      const updated = await apiClient.assignReviewer(manuscriptId, reviewerId, acknowledgeWarning);
      showToast(`Đã phân công phản biện cho ${updated.code}.`);
    });

  const handleSyncDoiToProject = (
    manuscriptId: string,
    doi: string,
    volumeIssue: string,
    year: number,
  ) =>
    wrapAction(async () => {
      const updated = await apiClient.publishDoi(manuscriptId, doi, volumeIssue, year);
      showToast(`Liên thông Chiều 2 hoàn tất cho ${updated.code} (QĐ 287 đang chờ thẩm định).`);
    });

  const handleRejectProject = (projectId: string, reason: string) =>
    wrapAction(async () => {
      const updated = await apiClient.rejectProject(projectId, reason);
      showToast(`Đã từ chối hồ sơ đề tài ${updated.code}.`);
    });

  const handleWithdrawProject = (projectId: string, reason: string) =>
    wrapAction(async () => {
      const updated = await apiClient.withdrawProject(projectId, reason);
      showToast(`Đã rút hồ sơ đề tài ${updated.code}.`);
    });

  const handleRejectManuscript = (manuscriptId: string, reason: string) =>
    wrapAction(async () => {
      const updated = await apiClient.rejectManuscript(manuscriptId, reason);
      showToast(`Đã từ chối đăng bản thảo ${updated.code}.`);
    });

  const handleWithdrawManuscript = (manuscriptId: string, reason: string) =>
    wrapAction(async () => {
      const updated = await apiClient.withdrawManuscript(manuscriptId, reason);
      showToast(`Đã rút bản thảo ${updated.code}.`);
    });

  const handleCreateReviewer = (payload: {
    name: string;
    academicTitle: string;
    affiliation: string;
    internalTvu: boolean;
    unit: string;
    narrowSpecialties: string[];
    keywords: string[];
  }) =>
    wrapAction(async () => {
      const created = await apiClient.createReviewer(payload);
      showToast(`Đã thêm chuyên gia phản biện "${created.name}".`);
    });

  const handleDeleteReviewer = (reviewerId: string) =>
    wrapAction(async () => {
      await apiClient.deleteReviewer(reviewerId);
      showToast('Đã xóa chuyên gia khỏi danh mục phản biện.');
    });

  const handleAddOutput = (payload: {
    lecturerName: string;
    lecturerCode: string;
    unit: string;
    title: string;
    category: string;
    totalAuthors: number;
    role: string;
    year: number;
    evidenceCode: string;
  }) =>
    wrapAction(async () => {
      const created = await apiClient.createOutput(payload);
      showToast(`Đã lưu sản phẩm "${created.title}" (${created.convertedHours}h) vào CSDL.`);
    });

  const handleApproveOutput = (id: string) =>
    wrapAction(async () => {
      const approved = await apiClient.approveOutput(id);
      showToast(`Đã thẩm định đạt ${approved.convertedHours} giờ cho ${approved.lecturerName}.`);
    });

  const handleConfirmProposal = (proposalId: string) =>
    wrapAction(async () => {
      await apiClient.confirmProposal(proposalId);
      showToast(`Đã xác nhận (confirm=true) đề xuất AI #${proposalId}.`);
    });

  const handleRejectProposal = (proposalId: string) =>
    wrapAction(async () => {
      await apiClient.rejectProposal(proposalId);
      showToast(`Đã từ chối đề xuất AI #${proposalId}.`);
    });

  if (sandboxMode) {
    return (
      <Suspense
        fallback={
          <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center text-sm text-slate-600">
            Đang khởi tạo môi trường Demo Sandbox...
          </div>
        }
      >
        <SandboxWorkspace onExit={() => setSandboxMode(false)} />
      </Suspense>
    );
  }

  if (authChecking) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center text-sm text-slate-600">
        Đang xác thực phiên làm việc với Spring Boot Backend...
      </div>
    );
  }

  if (!activeAccount) {
    return (
      <LoginView
        onAuthenticated={(user) => void handleAuthenticated(user)}
        onEnterSandbox={() => setSandboxMode(true)}
      />
    );
  }

  const visibleNavItems = NAV_ITEMS.filter((item) =>
    activeAccount.allowedNavs.includes(item.id),
  );
  const currentNavMeta =
    visibleNavItems.find((n) => n.id === activeNav) ?? visibleNavItems[0] ?? NAV_ITEMS[0];

  const overdueCount = projects.filter((p) => p.daysUntilDeadline < 0 && p.stage !== 'Lưu trữ').length;
  const stalledCount = manuscripts.filter((m) => m.step === 6 && m.daysInCurrentStep > 14).length;
  const pendingProposalsCount = aiProposals.filter((p) => p.status === 'PENDING').length;

  const getNavBadge = (id: ActiveNavSection): { count: number; tone: string } | null => {
    if (id === 'qd402' && overdueCount > 0) return { count: overdueCount, tone: 'bg-red-100 text-red-700' };
    if (id === 'journal' && stalledCount > 0) return { count: stalledCount, tone: 'bg-red-100 text-red-700' };
    if (id === 'ai_governance' && pendingProposalsCount > 0) {
      return { count: pendingProposalsCount, tone: 'bg-amber-100 text-amber-800' };
    }
    return null;
  };

  return (
    <div className="min-h-screen flex bg-[#F8FAFC] text-[#0F172A]">
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/40 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-white border-r border-slate-200 flex-col transition-transform lg:sticky lg:top-0 lg:h-screen lg:flex lg:translate-x-0 ${
          mobileMenuOpen ? 'flex translate-x-0' : 'hidden -translate-x-full'
        }`}
      >
        <div className="h-16 px-4 border-b border-slate-200 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <svg width="26" height="26" viewBox="0 0 28 28" fill="none" aria-hidden="true" className="shrink-0">
              <rect width="28" height="28" rx="6" fill="#1E3A8A" />
              <path d="M7 9.5C7 8.67 7.67 8 8.5 8H13.5V20H8.5C7.67 20 7 19.33 7 18.5V9.5Z" stroke="white" strokeWidth="1.6" />
              <path d="M21 9.5C21 8.67 20.33 8 19.5 8H14.5V20H19.5C20.33 20 21 19.33 21 18.5V9.5Z" stroke="white" strokeWidth="1.6" />
              <circle cx="20.5" cy="7.5" r="2" fill="#93C5FD" />
            </svg>
            <div className="min-w-0">
              <div className="text-[13px] font-bold text-slate-900 leading-tight truncate">
                TVU ResearchHub
              </div>
              <div className="text-[11px] text-slate-500 truncate">
                KH&amp;CN &amp; Tạp chí ĐHTV
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="p-1.5 text-slate-500 hover:text-slate-900 lg:hidden"
            aria-label="Đóng thanh điều hướng"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto" aria-label="Điều hướng chính">
          {visibleNavItems.map((item) => {
            const Icon = item.icon;
            const active = activeNav === item.id;
            const badge = getNavBadge(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveNav(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-xs font-medium transition-colors text-left ${
                  active
                    ? 'bg-[#1E3A8A] text-white font-semibold'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {badge && (
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono font-semibold tabular-nums shrink-0 ${
                      active ? 'bg-white/20 text-white' : badge.tone
                    }`}
                  >
                    {badge.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-slate-200 space-y-2 bg-slate-50/60">
          <div className="px-2 py-1">
            <div className="text-xs font-semibold text-slate-900 truncate">{activeAccount.fullName}</div>
            <div className="text-[11px] text-slate-500 truncate">
              {activeAccount.roleLabel === activeAccount.unit
                ? activeAccount.roleLabel
                : `${activeAccount.roleLabel} · ${activeAccount.unit}`}
            </div>
            {activeAccount.username && (
              <div className="text-[10px] font-mono text-slate-400 truncate mt-0.5">
                @{activeAccount.username}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              setPwError(null);
              setPwModalOpen(true);
              setMobileMenuOpen(false);
            }}
            className="w-full inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 transition-colors"
          >
            <KeyRound className="w-3.5 h-3.5 text-slate-500" />
            <span>Đổi mật khẩu</span>
          </button>
        </div>
      </aside>

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="p-2 -ml-2 text-slate-600 hover:text-slate-900 lg:hidden"
              aria-label="Mở thanh điều hướng"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <div className="text-[11px] text-slate-500 truncate">{currentNavMeta.breadcrumb}</div>
              <h1 className="text-sm sm:text-base font-bold text-slate-900 truncate">{currentNavMeta.label}</h1>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {realtimeConnected && (
              <div
                className="hidden sm:inline-flex items-center gap-1.5 px-2 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-[11px] font-medium text-emerald-800"
                title="Đang kết nối đồng bộ thời gian thực (SSE)"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse" />
                <span>Realtime</span>
              </div>
            )}
            {health?.aiModel && (
              <div
                className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-[11px] text-slate-700"
                title={`Provider: ${health.aiProvider ?? 'auto'} | Model: ${health.aiModel}`}
              >
                <Activity
                  className={`w-3.5 h-3.5 shrink-0 ${
                    health.aiProvider === 'stub' ? 'text-amber-600' : 'text-emerald-600'
                  }`}
                />
                <span className="font-mono truncate max-w-[190px]">{health.aiModel}</span>
              </div>
            )}

            <button
              type="button"
              onClick={handleLogout}
              title="Đăng xuất"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Đăng xuất</span>
            </button>
          </div>
        </header>

        {toastMessage && (
          <div
            role="status"
            className="mx-4 sm:mx-6 mt-4 px-4 py-2.5 bg-slate-900 text-white text-xs font-medium rounded-lg flex items-center justify-between gap-3"
          >
            <span>{toastMessage}</span>
            <button
              type="button"
              onClick={() => setToastMessage(null)}
              className="text-slate-300 hover:text-white shrink-0"
            >
              Đóng
            </button>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto space-y-6">
          <Suspense
            fallback={
              <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-xs text-slate-500">
                Đang tải phân hệ...
              </div>
            }
          >
          {activeNav === 'dashboard' && (
            <ExecutiveDashboardView
              activeAccount={activeAccount}
              dashboardSummary={dashboardSummary}
              projects={projects}
              manuscripts={manuscripts}
              outputs={outputs}
              onNavigate={setActiveNav}
              onSelectProject={setSelectedProjectId}
              onSelectManuscript={setSelectedManuscriptId}
              onAiCompleted={() => scheduleRefresh(activeAccount, 200)}
            />
          )}

          {activeNav === 'qd402' && (
            <QD402ModuleView
              activeAccount={activeAccount}
              projects={projects}
              selectedProjectId={selectedProjectId}
              onSelectProject={setSelectedProjectId}
              onCreateProject={handleCreateProject}
              onUpdateProject={handleUpdateProject}
              onUpdateChecklistItem={handleUpdateChecklistItem}
              onAdvanceStage={handleAdvanceProjectStage}
              onRequestRevision={handleRequestProjectRevision}
              onSyncToJournal={handleSyncProjectToJournal}
              onRejectProject={handleRejectProject}
              onWithdrawProject={handleWithdrawProject}
              onOpenLinkedManuscript={(msId) => {
                setSelectedManuscriptId(msId);
                setActiveNav('journal');
              }}
              onConfirmProposal={handleConfirmProposal}
              onRejectProposal={handleRejectProposal}
              onAiCompleted={() => scheduleRefresh(activeAccount, 200)}
            />
          )}

          {activeNav === 'journal' && (
            <JournalModuleView
              activeAccount={activeAccount}
              manuscripts={manuscripts}
              reviewers={reviewers}
              selectedManuscriptId={selectedManuscriptId}
              onSelectManuscript={setSelectedManuscriptId}
              onCreateManuscript={handleCreateManuscript}
              onUpdateManuscript={handleUpdateManuscript}
              onUpdateStep={handleUpdateJournalStep}
              onAssignReviewer={handleAssignReviewer}
              onSyncDoiToProject={handleSyncDoiToProject}
              onRejectManuscript={handleRejectManuscript}
              onWithdrawManuscript={handleWithdrawManuscript}
              onCreateReviewer={handleCreateReviewer}
              onDeleteReviewer={handleDeleteReviewer}
              onConfirmProposal={handleConfirmProposal}
              onRejectProposal={handleRejectProposal}
              onAiCompleted={() => scheduleRefresh(activeAccount, 200)}
            />
          )}

          {activeNav === 'qd287_hemis' && (
            <QD287HemisView
              activeAccount={activeAccount}
              outputs={outputs}
              onAddOutput={handleAddOutput}
              onApproveOutput={handleApproveOutput}
              onAiCompleted={() => scheduleRefresh(activeAccount, 200)}
            />
          )}

          {activeNav === 'ai_governance' && (
            <AIGovernanceView
              activeAccount={activeAccount}
              projects={projects}
              manuscripts={manuscripts}
              reviewers={reviewers}
              auditLogs={auditLogs}
              aiRuns={aiRuns}
              aiProposals={aiProposals}
              onConfirmProposal={handleConfirmProposal}
              onRejectProposal={handleRejectProposal}
              onMcpCompleted={() => scheduleRefresh(activeAccount, 200)}
            />
          )}

          {activeNav === 'admin_console' && (
            <AdminConsoleView
              activeAccount={activeAccount}
              reviewers={reviewers}
              onCreateReviewer={handleCreateReviewer}
              onDeleteReviewer={handleDeleteReviewer}
              onNotify={showToast}
            />
          )}

          {activeNav === 'user_guide' && (
            <UserGuideView
              activeAccount={activeAccount}
              onNavigate={setActiveNav}
            />
          )}
          </Suspense>
        </main>
      </div>

      {pwModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="change-password-title"
        >
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-md overflow-hidden shadow-lg">
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
              <h2 id="change-password-title" className="text-sm font-bold text-slate-900">
                Đổi mật khẩu tài khoản
              </h2>
              <button
                type="button"
                onClick={() => setPwModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700"
                aria-label="Đóng"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleChangePasswordSubmit} className="p-5 space-y-3.5">
              <div>
                <label htmlFor="cur-pw" className="block text-xs font-medium text-slate-700 mb-1">
                  Mật khẩu hiện tại
                </label>
                <input
                  id="cur-pw"
                  type="password"
                  required
                  autoComplete="current-password"
                  value={currentPw}
                  onChange={(e) => setCurrentPw(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#1E3A8A]"
                />
              </div>

              <div>
                <label htmlFor="new-pw" className="block text-xs font-medium text-slate-700 mb-1">
                  Mật khẩu mới (tối thiểu 10 ký tự)
                </label>
                <input
                  id="new-pw"
                  type="password"
                  required
                  minLength={10}
                  autoComplete="new-password"
                  value={newPw}
                  onChange={(e) => setNewPw(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#1E3A8A]"
                />
              </div>

              <div>
                <label htmlFor="confirm-pw" className="block text-xs font-medium text-slate-700 mb-1">
                  Nhập lại mật khẩu mới
                </label>
                <input
                  id="confirm-pw"
                  type="password"
                  required
                  minLength={10}
                  autoComplete="new-password"
                  value={confirmPw}
                  onChange={(e) => setConfirmPw(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#1E3A8A]"
                />
              </div>

              {pwError && (
                <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
                  {pwError}
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPwModalOpen(false)}
                  className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={pwSaving}
                  className="px-4 py-2 text-xs font-semibold text-white bg-[#1E3A8A] rounded-lg hover:bg-[#172D6B] disabled:opacity-60"
                >
                  {pwSaving ? 'Đang cập nhật...' : 'Lưu mật khẩu mới'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
