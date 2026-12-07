import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Menu, Search, X } from 'lucide-react';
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
  HumanDecisionLog,
  JournalManuscript,
  JournalStepIndex,
  ResearchOutputRecord,
  ResearchProject,
  ReviewerProfile,
  SimulatedAccount,
} from './types/academic';
import { LoginView } from './components/LoginView';
import { CommandPalette } from './components/ui/CommandPalette';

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
}> = [
  {
    id: 'dashboard',
    label: 'Điều hành & Cảnh báo',
    breadcrumb: 'Ban Giám hiệu / Tổng quan KH&CN',
  },
  {
    id: 'qd402',
    label: 'Đề tài KH&CN',
    breadcrumb: 'Phân hệ 1 / Vòng đời 07 giai đoạn',
  },
  {
    id: 'journal',
    label: 'Tạp chí Khoa học',
    breadcrumb: 'Phân hệ 2 / Quy trình xuất bản & COI',
  },
  {
    id: 'qd287_hemis',
    label: 'Quy đổi giờ NCKH & xuất HEMIS',
    breadcrumb: 'Thẩm định NCKH / Quy đổi giờ chuẩn',
  },
  {
    id: 'ai_governance',
    label: 'Trợ lý AI',
    breadcrumb: 'Quản trị AI / Đề xuất chờ duyệt & Nhật ký thẩm định',
  },
  {
    id: 'admin_console',
    label: 'Quản trị hệ thống',
    breadcrumb: 'Quản trị / Tài khoản & Phân quyền',
  },
  {
    id: 'user_guide',
    label: 'Hướng dẫn sử dụng',
    breadcrumb: 'Trợ giúp / Tài liệu vận hành',
  },
];

const SANDBOX_MODE_STORAGE_KEY = 'tvu_research_sandbox_mode_v1';

export default function App() {
  const [authChecking, setAuthChecking] = useState(true);
  const [sandboxMode, setSandboxMode] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(SANDBOX_MODE_STORAGE_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [activeAccount, setActiveAccount] = useState<SimulatedAccount | null>(null);

  const enterSandbox = useCallback(() => {
    try {
      window.localStorage.setItem(SANDBOX_MODE_STORAGE_KEY, '1');
    } catch {
      // ignore storage errors
    }
    setSandboxMode(true);
  }, []);

  const exitSandbox = useCallback(() => {
    try {
      window.localStorage.removeItem(SANDBOX_MODE_STORAGE_KEY);
    } catch {
      // ignore storage errors
    }
    setSandboxMode(false);
  }, []);

  const [activeNav, setActiveNav] = useState<ActiveNavSection>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);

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
  const [authNotice, setAuthNotice] = useState<string | null>(null);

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
  const suppressSessionKickRef = useRef(false);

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
    realtimeConnectedRef.current = false;
    setPwModalOpen(false);
    setPaletteOpen(false);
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
    // Fetch only the modules this role owns: Phòng KH,CN&ĐMST and Tạp chí never load each other's records.
    const navs = user.allowedNavs;
    const [prjs, mss, revs, outs] = await Promise.all([
      navs.includes('qd402') ? apiClient.listProjects(false) : Promise.resolve([] as ResearchProject[]),
      navs.includes('journal') ? apiClient.listManuscripts() : Promise.resolve([] as JournalManuscript[]),
      user.permissions.canViewReviewers ? apiClient.listReviewers() : Promise.resolve([] as ReviewerProfile[]),
      navs.includes('qd287_hemis') ? apiClient.listOutputs() : Promise.resolve([] as ResearchOutputRecord[]),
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

  const refreshDashboardLight = useCallback((user: SimulatedAccount | null) => {
    if (!user?.permissions.canViewDashboard) return;
    void apiClient
      .getDashboardSummary()
      .then((summary) => setDashboardSummary(summary))
      .catch(() => {});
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

  // Global Ctrl+K / Cmd+K shortcut
  useEffect(() => {
    if (!activeAccount) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeAccount]);

  useEffect(() => {
    setUnauthorizedHandler((reason) => {
      if (suppressSessionKickRef.current) return;
      clearSessionState();
      if (reason) {
        setAuthNotice(reason);
      }
    });

    const init = async () => {
      try {
        if (getStoredToken()) {
          const user = await apiClient.getMe();
          setActiveAccount(user);
          setActiveNav(user.defaultNav);
          await refreshData(user);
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
      realtimeConnectedRef.current = false;
      return;
    }
    const unsubscribe = subscribeRealtimeEvents(
      (evt) => {
        if (!evt.actor || evt.actor !== activeAccount.username) {
          scheduleRefresh(activeAccount, 300);
          if (evt.actor) {
            showToast(
              `${evt.actor} vừa cập nhật ${evt.recordCode || evt.module || 'dữ liệu'}: ${evt.summary || 'Đã đồng bộ'}.`,
            );
          }
        }
      },
      (connected) => {
        realtimeConnectedRef.current = connected;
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
    setAuthNotice(null);
    clearSessionState();
    try {
      await refreshData(user);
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
    setAuthNotice(null);
    setStoredToken(null);
    clearSessionState();
  };

  const handleChangePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwError(null);
    if (newPw.length < 8) {
      setPwError('Mật khẩu mới phải có ít nhất 8 ký tự.');
      return;
    }
    if (newPw !== confirmPw) {
      setPwError('Xác nhận mật khẩu mới không khớp.');
      return;
    }
    setPwSaving(true);
    suppressSessionKickRef.current = true;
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
          showToast('Đổi mật khẩu thành công. Các phiên đăng nhập cũ đã bị thu hồi.');
        } catch {
          handleLogout();
        }
      } else {
        handleLogout();
      }
    } catch (err) {
      setPwError(err instanceof Error ? err.message : 'Đổi mật khẩu thất bại.');
    } finally {
      suppressSessionKickRef.current = false;
      setPwSaving(false);
    }
  };

  // Single-entity mutation wrapper (no 8-GET storm)
  const runMutation = async (fn: () => Promise<void>, refreshAll = false): Promise<boolean> => {
    try {
      await fn();
      if (refreshAll && activeAccount) {
        await refreshData(activeAccount);
      } else {
        refreshDashboardLight(activeAccount);
      }
      return true;
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Thao tác thất bại.');
      return false;
    }
  };

  const replaceProject = (updated: ResearchProject) =>
    setProjects((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
  const replaceManuscript = (updated: JournalManuscript) =>
    setManuscripts((prev) => prev.map((m) => (m.id === updated.id ? updated : m)));
  const replaceOutput = (updated: ResearchOutputRecord) =>
    setOutputs((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));

  // QĐ 402 Handlers
  const handleCreateProject = (payload: Parameters<typeof apiClient.createProject>[0]) =>
    runMutation(async () => {
      const created = await apiClient.createProject(payload);
      setProjects((prev) => [created, ...prev]);
      setSelectedProjectId(created.id);
      showToast(`Đã lưu đề tài mới ${created.code}.`);
    });

  const handleUpdateProject = (
    projectId: string,
    payload: Parameters<typeof apiClient.updateProject>[1],
  ) =>
    runMutation(async () => {
      const updated = await apiClient.updateProject(projectId, payload);
      replaceProject(updated);
      showToast(`Đã lưu cập nhật hồ sơ ${updated.code}.`);
    });

  const handleUpdateChecklistItem = (
    projectId: string,
    itemCode: string,
    status: DossierItemStatus,
    note?: string,
  ) =>
    runMutation(async () => {
      const updated = await apiClient.updateChecklistItem(projectId, itemCode, status, note);
      replaceProject(updated);
      showToast(`Đã cập nhật thành phần hồ sơ QĐ 402 cho ${updated.code}.`);
    });

  const handleAdvanceProjectStage = (
    projectId: string,
    note: string,
    options?: { acceptanceGrade?: string; councilDecisionCode?: string },
  ) =>
    runMutation(async () => {
      const updated = await apiClient.advanceProjectStage(projectId, note, options);
      replaceProject(updated);
      if (updated.stage === 'Nghiệm thu') {
        const outs = await apiClient.listOutputs();
        setOutputs(outs);
        showToast(
          `Đã duyệt ${updated.code} sang Nghiệm thu và ghi nhận 240h QĐ 287 (Sheet NV, chờ thẩm định).`,
        );
      } else {
        showToast(`Đã phê duyệt chuyển ${updated.code} sang giai đoạn ${updated.stage}.`);
      }
    });

  const handleRequestProjectRevision = (projectId: string, note: string) =>
    runMutation(async () => {
      const updated = await apiClient.requestProjectRevision(projectId, note);
      replaceProject(updated);
      showToast(`Đã ghi nhận yêu cầu bổ sung (TMP-04) cho ${updated.code}.`);
    });

  const handleRequestExtension = (
    projectId: string,
    requestedDeadlineDate: string,
    reason: string,
  ) =>
    runMutation(async () => {
      const updated = await apiClient.requestProjectExtension(
        projectId,
        requestedDeadlineDate,
        reason,
      );
      replaceProject(updated);
      showToast(`Đã gửi đề nghị gia hạn cho ${updated.code} đến ${requestedDeadlineDate}.`);
    });

  const handleDecideExtension = (projectId: string, approve: boolean, note?: string) =>
    runMutation(async () => {
      const updated = await apiClient.decideProjectExtension(projectId, approve, note);
      replaceProject(updated);
      showToast(
        approve
          ? `Đã phê duyệt gia hạn cho ${updated.code} (hạn mới: ${updated.deadlineDate}).`
          : `Đã từ chối đề nghị gia hạn cho ${updated.code}.`,
      );
    });

  const handleSyncProjectToJournal = (projectId: string) =>
    runMutation(async () => {
      const createdMs = await apiClient.syncProjectToJournal(projectId);
      setSelectedManuscriptId(createdMs.id);
      showToast(`Liên thông Chiều 1 thành công → ${createdMs.code}.`);
    }, true);

  const handleRejectProject = (projectId: string, reason: string) =>
    runMutation(async () => {
      const updated = await apiClient.rejectProject(projectId, reason);
      replaceProject(updated);
      showToast(`Đã từ chối hồ sơ đề tài ${updated.code}.`);
    });

  const handleWithdrawProject = (projectId: string, reason: string) =>
    runMutation(async () => {
      const updated = await apiClient.withdrawProject(projectId, reason);
      replaceProject(updated);
      showToast(`Đã rút hồ sơ đề tài ${updated.code}.`);
    });

  // Journal Handlers
  const handleCreateManuscript = (payload: Parameters<typeof apiClient.createManuscript>[0]) =>
    runMutation(async () => {
      const created = await apiClient.createManuscript(payload);
      setManuscripts((prev) => [created, ...prev]);
      setSelectedManuscriptId(created.id);
      showToast(`Đã tiếp nhận bản thảo mới ${created.code}.`);
    });

  const handleUpdateManuscript = (
    manuscriptId: string,
    payload: Parameters<typeof apiClient.updateManuscript>[1],
  ) =>
    runMutation(async () => {
      const updated = await apiClient.updateManuscript(manuscriptId, payload);
      replaceManuscript(updated);
      showToast(
        payload.authorRevisionResponse
          ? `Đã gửi giải trình chỉnh sửa cho ${updated.code} (Bước ${updated.step}/12).`
          : `Đã lưu cập nhật bản thảo ${updated.code}.`,
      );
    });

  const handleUpdateJournalStep = (id: string, nextStep: JournalStepIndex) =>
    runMutation(async () => {
      const updated = await apiClient.updateManuscriptStep(id, nextStep);
      replaceManuscript(updated);
      if (nextStep === 12) {
        const revs = await apiClient.listReviewers();
        setReviewers(revs);
      }
      showToast(`Đã chuyển ${updated.code} sang Bước ${updated.step}.`);
    });

  const handleAssignReviewer = (
    manuscriptId: string,
    reviewerId: string,
    acknowledgeWarning = false,
  ) =>
    runMutation(async () => {
      const updated = await apiClient.assignReviewer(manuscriptId, reviewerId, acknowledgeWarning);
      replaceManuscript(updated);
      const revs = await apiClient.listReviewers();
      setReviewers(revs);
      showToast(`Đã phân công phản biện cho ${updated.code}.`);
    });

  const handleUnassignReviewer = (manuscriptId: string, reviewerId: string) =>
    runMutation(async () => {
      const updated = await apiClient.unassignReviewer(manuscriptId, reviewerId);
      replaceManuscript(updated);
      const revs = await apiClient.listReviewers();
      setReviewers(revs);
      showToast(`Đã gỡ phân công phản biện khỏi ${updated.code}.`);
    });

  const handleSaveReviewSynthesis = (
    manuscriptId: string,
    payload: { recommendation: string; blindedSummary: string; startNextRound?: boolean },
  ) =>
    runMutation(async () => {
      const updated = await apiClient.saveReviewSynthesis(manuscriptId, payload);
      replaceManuscript(updated);
      showToast(`Đã lưu phiếu tổng hợp phản biện ẩn danh (Vòng R${updated.reviewRound ?? 1}) cho ${updated.code}.`);
    });

  const handleSyncDoiToProject = (
    manuscriptId: string,
    doi: string,
    volumeIssue: string,
    year: number,
  ) =>
    runMutation(async () => {
      const updated = await apiClient.publishDoi(manuscriptId, doi, volumeIssue, year);
      showToast(`Liên thông Chiều 2 hoàn tất cho ${updated.code} (QĐ 287 đang chờ thẩm định).`);
    }, true);

  const handleRejectManuscript = (manuscriptId: string, reason: string) =>
    runMutation(async () => {
      const updated = await apiClient.rejectManuscript(manuscriptId, reason);
      replaceManuscript(updated);
      const revs = await apiClient.listReviewers();
      setReviewers(revs);
      showToast(`Đã từ chối đăng bản thảo ${updated.code}.`);
    });

  const handleWithdrawManuscript = (manuscriptId: string, reason: string) =>
    runMutation(async () => {
      const updated = await apiClient.withdrawManuscript(manuscriptId, reason);
      replaceManuscript(updated);
      const revs = await apiClient.listReviewers();
      setReviewers(revs);
      showToast(`Đã rút bản thảo ${updated.code}.`);
    });

  // Reviewer Directory Handlers
  const handleCreateReviewer = (payload: Parameters<typeof apiClient.createReviewer>[0]) =>
    runMutation(async () => {
      const created = await apiClient.createReviewer(payload);
      setReviewers((prev) => [...prev, created]);
      showToast(`Đã thêm chuyên gia phản biện "${created.name}".`);
    });

  const handleUpdateReviewer = (
    reviewerId: string,
    payload: Parameters<typeof apiClient.updateReviewer>[1],
  ) =>
    runMutation(async () => {
      const updated = await apiClient.updateReviewer(reviewerId, payload);
      setReviewers((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
      showToast(`Đã cập nhật chuyên gia "${updated.name}".`);
    });

  const handleDeleteReviewer = (reviewerId: string) =>
    runMutation(async () => {
      await apiClient.deleteReviewer(reviewerId);
      setReviewers((prev) => prev.filter((r) => r.id !== reviewerId));
      showToast('Đã xóa chuyên gia khỏi danh mục phản biện.');
    });

  // QĐ 287 Handlers
  const handleAddOutput = (payload: Parameters<typeof apiClient.createOutput>[0]) =>
    runMutation(async () => {
      const created = await apiClient.createOutput(payload);
      setOutputs((prev) => [created, ...prev]);
      showToast(`Đã lưu sản phẩm "${created.title}" (${created.convertedHours}h).`);
    });

  const handleUpdateOutput = (
    outputId: string,
    payload: Parameters<typeof apiClient.updateOutput>[1],
  ) =>
    runMutation(async () => {
      const updated = await apiClient.updateOutput(outputId, payload);
      replaceOutput(updated);
      showToast(`Đã cập nhật sản phẩm "${updated.title}" (${updated.convertedHours}h).`);
    });

  const handleApproveOutput = (id: string) =>
    runMutation(async () => {
      const approved = await apiClient.approveOutput(id);
      replaceOutput(approved);
      showToast(`Đã thẩm định đạt ${approved.convertedHours} giờ cho ${approved.lecturerName}.`);
    });

  const handleRejectOutput = (id: string, reason: string) =>
    runMutation(async () => {
      const updated = await apiClient.rejectOutput(id, reason);
      replaceOutput(updated);
      showToast(`Đã gửi yêu cầu bổ sung minh chứng cho "${updated.title}".`);
    });

  const handleDeleteOutput = (id: string) =>
    runMutation(async () => {
      await apiClient.deleteOutput(id);
      setOutputs((prev) => prev.filter((o) => o.id !== id));
      showToast('Đã xóa bản ghi sản phẩm NCKH.');
    });

  // AI Proposals
  const handleConfirmProposal = (proposalId: string) =>
    runMutation(async () => {
      await apiClient.confirmProposal(proposalId);
      showToast(`Đã phê duyệt áp dụng đề xuất AI #${proposalId}.`);
    }, true);

  const handleRejectProposal = (proposalId: string) =>
    runMutation(async () => {
      await apiClient.rejectProposal(proposalId);
      showToast(`Đã từ chối đề xuất AI #${proposalId}.`);
    }, true);

  // PI Action Bar items
  const piActionItems = useMemo(() => {
    if (activeAccount?.role !== 'pi') return [];
    const items: Array<{ id: string; label: string; onClick: () => void }> = [];
    for (const p of projects) {
      const closed = p.lifecycleStatus === 'REJECTED' || p.lifecycleStatus === 'WITHDRAWN';
      if (!closed && p.extensionStatus === 'REJECTED') {
        items.push({
          id: `ext-${p.id}`,
          label: `${p.code}: Gia hạn bị từ chối`,
          onClick: () => {
            setSelectedProjectId(p.id);
            setActiveNav('qd402');
          },
        });
      }
    }
    for (const m of manuscripts) {
      const closed = m.lifecycleStatus === 'REJECTED' || m.lifecycleStatus === 'WITHDRAWN';
      if (!closed && m.step === 8) {
        items.push({
          id: `ms8-${m.id}`,
          label: `${m.code}: Chờ gửi bản chỉnh sửa (Bước 8)`,
          onClick: () => {
            setSelectedManuscriptId(m.id);
            setActiveNav('journal');
          },
        });
      }
    }
    for (const o of outputs) {
      if (o.status === 'Yêu cầu bổ sung') {
        items.push({
          id: `out-${o.id}`,
          label: `QĐ 287: Cần bổ sung minh chứng "${o.title.slice(0, 36)}"`,
          onClick: () => setActiveNav('qd287_hemis'),
        });
      }
    }
    return items.slice(0, 5);
  }, [activeAccount?.role, projects, manuscripts, outputs]);

  if (sandboxMode) {
    return (
      <Suspense
        fallback={
          <div className="min-h-screen bg-[var(--g-main)] flex items-center justify-center text-[14px] text-[var(--muted)]">
            Đang khởi tạo môi trường trải nghiệm...
          </div>
        }
      >
        <SandboxWorkspace onExit={exitSandbox} />
      </Suspense>
    );
  }

  if (authChecking) {
    return (
      <div className="min-h-screen bg-[var(--g-main)] flex items-center justify-center text-[14px] text-[var(--muted)]">
        Đang tải phiên làm việc...
      </div>
    );
  }

  if (!activeAccount) {
    return (
      <LoginView
        sessionNotice={authNotice}
        onAuthenticated={(user) => void handleAuthenticated(user)}
        onEnterSandbox={enterSandbox}
      />
    );
  }

  const visibleNavItems = NAV_ITEMS.filter((item) =>
    activeAccount.allowedNavs.includes(item.id),
  );
  const currentNavMeta =
    visibleNavItems.find((n) => n.id === activeNav) ?? visibleNavItems[0] ?? NAV_ITEMS[0];

  const qd402BadgeCount = projects.filter((p) => {
    const closed = p.lifecycleStatus === 'REJECTED' || p.lifecycleStatus === 'WITHDRAWN';
    if (closed || p.stage === 'Lưu trữ') return false;
    return p.daysUntilDeadline < 0 || p.extensionStatus === 'PENDING';
  }).length;
  const stalledCount = manuscripts.filter(
    (m) =>
      m.step === 6 &&
      m.daysInCurrentStep > 14 &&
      m.lifecycleStatus !== 'REJECTED' &&
      m.lifecycleStatus !== 'WITHDRAWN',
  ).length;
  const pendingOutputsBadge = outputs.filter(
    (o) =>
      o.status === 'Chờ thẩm định' ||
      (activeAccount.role === 'pi' && o.status === 'Yêu cầu bổ sung'),
  ).length;
  const pendingProposalsCount = aiProposals.filter((p) => p.status === 'PENDING').length;

  const getNavCount = (id: ActiveNavSection): number | null => {
    if (id === 'qd402' && qd402BadgeCount > 0) return qd402BadgeCount;
    if (id === 'journal' && stalledCount > 0) return stalledCount;
    if (id === 'qd287_hemis' && pendingOutputsBadge > 0) return pendingOutputsBadge;
    if (id === 'ai_governance' && pendingProposalsCount > 0) return pendingProposalsCount;
    return null;
  };

  return (
    <div className="min-h-screen flex bg-[var(--g-main)] text-[var(--ink)]">
      <a href="#workspace-main" className="skip-link">
        Chuyển đến nội dung chính
      </a>

      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-[var(--ink)]/35 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 w-[292px] app-sidebar bg-[#397ECF] border-r border-[var(--brand-600)] flex-col transition-transform lg:sticky lg:top-0 lg:h-screen lg:flex lg:translate-x-0 shrink-0 ${
          mobileMenuOpen ? 'flex translate-x-0' : 'hidden -translate-x-full'
        }`}
      >
        <div className="h-14 px-5 border-b border-white/15 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <svg
              width="18"
              height="18"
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
            <span className="text-[15px] font-medium text-[var(--ink)] tracking-[-0.015em] truncate">
              TVU ResearchHub
            </span>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="w-10 h-10 -mr-2 inline-flex items-center justify-center text-[var(--muted)] hover:text-[var(--ink)] lg:hidden cursor-pointer"
            aria-label="Đóng thanh điều hướng"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto" aria-label="Điều hướng chính">
          {visibleNavItems.map((item) => {
            const active = activeNav === item.id;
            const count = getNavCount(item.id);
            return (
              <button
                key={item.id}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => {
                  setActiveNav(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`relative w-full min-h-[40px] flex items-center justify-between gap-2 px-3.5 rounded-[6px] text-[12.5px] uppercase tracking-[0.015em] text-left cursor-pointer ${
                  active
                    ? 'bg-white border border-[var(--brand-200)] text-[var(--brand-800)] font-medium before:content-[""] before:absolute before:left-0 before:top-2 before:bottom-2 before:w-[3px] before:bg-[var(--brand-500)]'
                    : 'border border-transparent text-[var(--muted)] hover:text-[var(--ink)] hover:bg-white/10'
                }`}
              >
                <span className="truncate">{item.label}</span>
                {count !== null && (
                  <span className="font-mono text-[13px] tabular-nums text-[var(--muted)] shrink-0">
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="px-5 py-4 border-t border-white/15 space-y-2 shrink-0">
          <div className="min-w-0">
            <div className="text-[14px] font-medium text-[var(--ink)] truncate">
              {activeAccount.fullName}
            </div>
            <div className="text-[13px] text-[var(--muted)] truncate">
              {activeAccount.roleLabel === activeAccount.unit
                ? activeAccount.roleLabel
                : `${activeAccount.roleLabel} · ${activeAccount.unit}`}
            </div>
            {activeAccount.username && (
              <div className="text-[13px] font-mono text-[var(--muted)] truncate mt-0.5">
                @{activeAccount.username}
              </div>
            )}
          </div>

          <div className="flex items-center gap-3 pt-1 text-[13px]">
            <button
              type="button"
              onClick={() => {
                setPwError(null);
                setPwModalOpen(true);
                setMobileMenuOpen(false);
              }}
              className="link-draw text-[var(--ink)]"
            >
              Đổi mật khẩu
            </button>
            <span className="text-[var(--muted)]" aria-hidden="true">
              ·
            </span>
            <button
              type="button"
              onClick={handleLogout}
              className="link-draw text-[var(--muted)] hover:text-[var(--ink)]"
            >
              Đăng xuất
            </button>
          </div>
        </div>
      </aside>

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-14 border-b border-[var(--line)] bg-[var(--g-main)] shrink-0">
          <div className="wrap-page h-full flex items-center justify-between gap-4">
            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="w-11 h-11 -ml-2.5 inline-flex items-center justify-center text-[var(--muted)] hover:text-[var(--ink)] lg:hidden cursor-pointer shrink-0"
                aria-label="Mở thanh điều hướng"
                aria-expanded={mobileMenuOpen}
              >
                <Menu className="w-5 h-5" />
              </button>
              <span className="text-[13px] text-[var(--muted)] truncate">
                {currentNavMeta.breadcrumb}
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setPaletteOpen(true)}
                className="inline-flex items-center gap-2.5 min-h-[36px] px-3 rounded-[6px] bg-[#397ECF] border border-[#397ECF] text-[13px] font-semibold text-white hover:bg-[#2F6BB3] cursor-pointer"
                title="Tìm nhanh đề tài, bản thảo, giảng viên (Ctrl+K)"
              >
                <Search className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Tìm nhanh</span>
                <kbd className="font-mono text-[13px] text-white">Ctrl K</kbd>
              </button>
            </div>
          </div>
        </header>

        {toastMessage && (
          <div className="wrap-page pt-4">
            <div
              role="status"
              className="px-4 py-2.5 bg-[var(--ink)] text-[var(--g-main)] text-[14px] rounded-[6px] flex items-center justify-between gap-3"
            >
              <span>{toastMessage}</span>
              <button
                type="button"
                onClick={() => setToastMessage(null)}
                className="text-[13px] text-[var(--g-alt)]/80 hover:text-white shrink-0 cursor-pointer"
              >
                Đóng
              </button>
            </div>
          </div>
        )}

        <main id="workspace-main" className="flex-1 min-w-0 wrap-page py-6 sm:py-8 space-y-6">
          {piActionItems.length > 0 && (
            <div className="callout-ledger callout-ledger--action rounded-[8px] flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex items-center gap-2 text-[14px] font-medium text-[var(--ink)] shrink-0">
                <span className="status-dot status-dot--action" aria-hidden="true" />
                <span>Việc cần xử lý ({piActionItems.length})</span>
              </div>
              <div className="flex flex-wrap items-center gap-2 min-w-0 max-w-full">
                {piActionItems.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={item.onClick}
                    className="btn-secondary btn-sm max-w-full min-w-0 !whitespace-normal text-left py-1.5 leading-snug break-words"
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          <Suspense
            fallback={
              <div className="ledger-sheet p-8 text-center text-[14px] text-[var(--muted)]">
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
                onRequestExtension={handleRequestExtension}
                onDecideExtension={handleDecideExtension}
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
                onUnassignReviewer={handleUnassignReviewer}
                onSaveReviewSynthesis={handleSaveReviewSynthesis}
                onSyncDoiToProject={handleSyncDoiToProject}
                onRejectManuscript={handleRejectManuscript}
                onWithdrawManuscript={handleWithdrawManuscript}
                onCreateReviewer={handleCreateReviewer}
                onUpdateReviewer={handleUpdateReviewer}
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
                onUpdateOutput={handleUpdateOutput}
                onApproveOutput={handleApproveOutput}
                onRejectOutput={handleRejectOutput}
                onDeleteOutput={handleDeleteOutput}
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
                onUpdateReviewer={handleUpdateReviewer}
                onDeleteReviewer={handleDeleteReviewer}
                onNotify={showToast}
              />
            )}

            {activeNav === 'user_guide' && (
              <UserGuideView activeAccount={activeAccount} onNavigate={setActiveNav} />
            )}
          </Suspense>
        </main>
      </div>

      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        allowedNavs={activeAccount.allowedNavs}
        projects={projects}
        manuscripts={manuscripts}
        outputs={outputs}
        onNavigate={setActiveNav}
        onSelectProject={setSelectedProjectId}
        onSelectManuscript={setSelectedManuscriptId}
      />

      {pwModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-[var(--ink)]/35 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="change-password-title"
        >
          <div className="ledger-sheet border-[var(--line-strong)] w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b border-[var(--line)] flex items-center justify-between">
              <h2 id="change-password-title" className="font-editorial text-[22px] text-[var(--ink)]">
                Đổi mật khẩu tài khoản
              </h2>
              <button
                type="button"
                onClick={() => setPwModalOpen(false)}
                className="w-9 h-9 inline-flex items-center justify-center text-[var(--muted)] hover:text-[var(--ink)] rounded-[6px] cursor-pointer"
                aria-label="Đóng"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleChangePasswordSubmit} className="p-6 space-y-4">
              <div>
                <label htmlFor="cur-pw" className="field-label">
                  Mật khẩu hiện tại
                </label>
                <input
                  id="cur-pw"
                  type="password"
                  required
                  autoComplete="current-password"
                  value={currentPw}
                  onChange={(e) => setCurrentPw(e.target.value)}
                  className="field-input"
                />
              </div>

              <div>
                <label htmlFor="new-pw" className="field-label">
                  Mật khẩu mới (tối thiểu 8 ký tự)
                </label>
                <input
                  id="new-pw"
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={newPw}
                  onChange={(e) => setNewPw(e.target.value)}
                  className="field-input"
                />
              </div>

              <div>
                <label htmlFor="confirm-pw" className="field-label">
                  Nhập lại mật khẩu mới
                </label>
                <input
                  id="confirm-pw"
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={confirmPw}
                  onChange={(e) => setConfirmPw(e.target.value)}
                  className="field-input"
                />
              </div>

              {pwError && <div className="callout-ledger callout-ledger--danger">{pwError}</div>}

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPwModalOpen(false)}
                  className="btn-secondary"
                >
                  Hủy
                </button>
                <button type="submit" disabled={pwSaving} className="btn-primary">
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
