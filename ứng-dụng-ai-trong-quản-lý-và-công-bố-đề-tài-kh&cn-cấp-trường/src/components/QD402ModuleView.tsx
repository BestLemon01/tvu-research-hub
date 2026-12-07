import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  CalendarClock,
  Check,
  FileDown,
  FileUp,
  Plus,
  Save,
  Search,
  X,
} from 'lucide-react';
import {
  QD402_STAGES,
  type DossierItemStatus,
  type QD402Stage,
  type ResearchProject,
  type SimulatedAccount,
} from '../types/academic';
import { getLatestAIAnalysis, runAIAnalysis, type AIAnalyzeResponse } from '../services/aiClient';
import { apiClient } from '../services/apiClient';
import { AIReportPanel } from './AIReportPanel';
import { AttachmentListPanel } from './AttachmentListPanel';
import { RecordTimelinePanel } from './ui/RecordTimelinePanel';
import { SlideOverDrawer } from './ui/SlideOverDrawer';

interface QD402ModuleViewProps {
  activeAccount: SimulatedAccount;
  projects: ResearchProject[];
  selectedProjectId: string;
  onSelectProject: (id: string) => void;
  onCreateProject: (payload: {
    title: string;
    principalInvestigator: string;
    unit: string;
    field: string;
    budgetMillions: number;
    startDate?: string;
    deadlineDate?: string;
    abstractText?: string;
    rawDossierText?: string;
  }) => Promise<boolean>;
  onUpdateProject: (
    projectId: string,
    payload: {
      title?: string;
      field?: string;
      budgetMillions?: number;
      deadlineDate?: string;
      rawDossierText?: string;
    },
  ) => Promise<boolean>;
  onUpdateChecklistItem: (
    projectId: string,
    itemCode: string,
    status: DossierItemStatus,
    note?: string,
  ) => Promise<boolean>;
  onAdvanceStage: (
    projectId: string,
    note: string,
    options?: { acceptanceGrade?: string; councilDecisionCode?: string },
  ) => Promise<boolean>;
  onRequestRevision: (projectId: string, note: string) => Promise<boolean>;
  onRequestExtension?: (
    projectId: string,
    requestedDeadlineDate: string,
    reason: string,
  ) => Promise<boolean>;
  onDecideExtension?: (
    projectId: string,
    approve: boolean,
    note?: string,
  ) => Promise<boolean>;
  onSyncToJournal: (projectId: string) => Promise<boolean>;
  onRejectProject?: (projectId: string, reason: string) => Promise<boolean>;
  onWithdrawProject?: (projectId: string, reason: string) => Promise<boolean>;
  onOpenLinkedManuscript: (manuscriptId: string) => void;
  onConfirmProposal: (proposalId: string) => Promise<boolean>;
  onRejectProposal: (proposalId: string) => Promise<boolean>;
  onAiCompleted?: () => void;
}

type InspectorTab = 'overview' | 'dossier' | 'ai' | 'timeline';
type StatusFilter = 'ALL' | 'ACTIVE' | 'EXTENSION_PENDING' | 'CLOSED';

function StatusLabel({ status }: { status: DossierItemStatus }) {
  if (status === 'Đạt') {
    return (
      <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[var(--ink)] whitespace-nowrap">
        <span className="status-dot status-dot--ink" aria-hidden="true" />
        Đạt
      </span>
    );
  }
  if (status === 'Cần làm rõ') {
    return (
      <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[var(--action)] whitespace-nowrap">
        <span className="status-dot status-dot--action" aria-hidden="true" />
        Cần làm rõ
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#9E2A2B] whitespace-nowrap">
      <span className="status-dot status-dot--danger" aria-hidden="true" />
      Chưa đạt
    </span>
  );
}

function addDaysIso(baseIso: string | undefined, days: number): string {
  const base = baseIso ? new Date(`${baseIso}T00:00:00`) : new Date();
  const safe = Number.isNaN(base.getTime()) ? new Date() : base;
  safe.setDate(safe.getDate() + days);
  return safe.toISOString().slice(0, 10);
}

export function QD402ModuleView({
  activeAccount,
  projects,
  selectedProjectId,
  onSelectProject,
  onCreateProject,
  onUpdateProject,
  onUpdateChecklistItem,
  onAdvanceStage,
  onRequestRevision,
  onRequestExtension,
  onDecideExtension,
  onSyncToJournal,
  onRejectProject,
  onWithdrawProject,
  onOpenLinkedManuscript,
  onConfirmProposal,
  onRejectProposal,
  onAiCompleted,
}: QD402ModuleViewProps) {
  const [stageFilter, setStageFilter] = useState<'ALL' | QD402Stage>('ALL');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<InspectorTab>('overview');

  const [newDrawerOpen, setNewDrawerOpen] = useState(false);
  const [creatingProject, setCreatingProject] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newPI, setNewPI] = useState(activeAccount.role === 'pi' ? activeAccount.fullName : '');
  const [newUnit, setNewUnit] = useState(
    activeAccount.role === 'pi' ? activeAccount.unit : 'Khoa Công nghệ Thông tin',
  );
  const [newField, setNewField] = useState('');
  const [newBudget, setNewBudget] = useState('45');
  const [newStartDate, setNewStartDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [newDeadlineDate, setNewDeadlineDate] = useState(() => addDaysIso(undefined, 180));
  const [newAbstract, setNewAbstract] = useState('');
  const [newRawText, setNewRawText] = useState('');

  const [extDrawerOpen, setExtDrawerOpen] = useState(false);
  const [extRequestedDate, setExtRequestedDate] = useState('');
  const [extReason, setExtReason] = useState('');
  const [extDecisionNote, setExtDecisionNote] = useState('');

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return projects.filter((p) => {
      const closed = p.lifecycleStatus === 'REJECTED' || p.lifecycleStatus === 'WITHDRAWN';
      if (statusFilter === 'ACTIVE' && closed) return false;
      if (statusFilter === 'CLOSED' && !closed) return false;
      if (statusFilter === 'EXTENSION_PENDING' && (closed || p.extensionStatus !== 'PENDING')) {
        return false;
      }
      if (stageFilter !== 'ALL' && p.stage !== stageFilter) return false;
      if (!q) return true;
      return (
        p.code.toLowerCase().includes(q) ||
        p.title.toLowerCase().includes(q) ||
        p.principalInvestigator.toLowerCase().includes(q) ||
        p.unit.toLowerCase().includes(q) ||
        p.field.toLowerCase().includes(q)
      );
    });
  }, [projects, stageFilter, statusFilter, searchQuery]);

  const selectedProject =
    filteredProjects.find((p) => p.id === selectedProjectId) ?? filteredProjects[0] ?? null;

  const [dossierInput, setDossierInput] = useState('');
  const [editTitle, setEditTitle] = useState('');
  const [editField, setEditField] = useState('');
  const [editBudget, setEditBudget] = useState('');
  const [editDeadline, setEditDeadline] = useState('');
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [savingDossier, setSavingDossier] = useState(false);
  const [updatingItem, setUpdatingItem] = useState<string | null>(null);

  const [aiResult, setAiResult] = useState<AIAnalyzeResponse | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const [officerNote, setOfficerNote] = useState('');
  const [acceptanceGrade, setAcceptanceGrade] = useState('Đạt');
  const [councilDecisionCode, setCouncilDecisionCode] = useState('');
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [closeMode, setCloseMode] = useState<'reject' | 'withdraw' | null>(null);
  const [closeReason, setCloseReason] = useState('');

  const selectedIdRef = useRef<string>('');
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const projectId = selectedProject?.id ?? '';
    selectedIdRef.current = projectId;
    abortRef.current?.abort();
    if (!selectedProject) return;

    setDossierInput(selectedProject.rawDossierText);
    setEditTitle(selectedProject.title);
    setEditField(selectedProject.field);
    setEditBudget(String(selectedProject.budgetMillions));
    setEditDeadline(selectedProject.deadlineDate);
    setNoteDrafts(
      Object.fromEntries(selectedProject.checklist.map((c) => [c.id, c.note || ''])),
    );
    setAiResult(null);
    setAiError(null);
    setOfficerNote('');
    setAcceptanceGrade(selectedProject.acceptanceGrade || 'Đạt');
    setCouncilDecisionCode(selectedProject.councilDecisionCode || '');
    setExtDecisionNote('');
    setCloseMode(null);
    setCloseReason('');
    setIsAnalyzing(false);

    const controller = new AbortController();
    abortRef.current = controller;
    void getLatestAIAnalysis('qd402_review', projectId, controller.signal)
      .then((latest) => {
        if (latest && selectedIdRef.current === projectId && !controller.signal.aborted) {
          setAiResult(latest);
        }
      })
      .catch(() => {});
  }, [selectedProject?.id]);

  // Keep checklist drafts synced when checklist changes on server
  useEffect(() => {
    if (!selectedProject) return;
    setNoteDrafts(
      Object.fromEntries(selectedProject.checklist.map((c) => [c.id, c.note || ''])),
    );
    setEditDeadline(selectedProject.deadlineDate);
  }, [selectedProject?.checklist, selectedProject?.deadlineDate]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    if (activeAccount.role === 'pi') {
      setNewPI(activeAccount.fullName);
      setNewUnit(activeAccount.unit);
    } else {
      setNewPI('');
    }
    setNewDrawerOpen(false);
  }, [activeAccount.role, activeAccount.fullName, activeAccount.unit]);

  const pendingExtCount = useMemo(
    () =>
      projects.filter(
        (p) =>
          p.lifecycleStatus !== 'REJECTED' &&
          p.lifecycleStatus !== 'WITHDRAWN' &&
          p.extensionStatus === 'PENDING',
      ).length,
    [projects],
  );

  const isProjectClosed =
    selectedProject?.lifecycleStatus === 'REJECTED' ||
    selectedProject?.lifecycleStatus === 'WITHDRAWN';

  const canRunQd402AI =
    activeAccount.role === 'pi' ||
    activeAccount.role === 'research_specialist' ||
    activeAccount.role === 'research_manager';

  const canEditDossier =
    Boolean(selectedProject) &&
    !isProjectClosed &&
    selectedProject?.stage !== 'Lưu trữ' &&
    (Boolean(activeAccount.permissions.canEditProjectDossier) ||
      (activeAccount.role === 'pi' &&
        selectedProject?.ownerUsername === activeAccount.username &&
        selectedProject.stage !== 'Nghiệm thu'));

  const canEditBasicMeta = Boolean(canEditDossier && selectedProject?.stage === 'Tiếp nhận');
  const canEditDeadline = Boolean(
    selectedProject &&
      !isProjectClosed &&
      selectedProject.stage !== 'Lưu trữ' &&
      activeAccount.permissions.canEditProjectDossier,
  );

  const canRequestExtension =
    Boolean(selectedProject) &&
    !isProjectClosed &&
    selectedProject?.stage !== 'Lưu trữ' &&
    selectedProject?.extensionStatus !== 'PENDING' &&
    Boolean(onRequestExtension) &&
    (Boolean(activeAccount.permissions.canEditProjectDossier) ||
      (activeAccount.role === 'pi' && selectedProject?.ownerUsername === activeAccount.username));

  const canRejectSelected =
    Boolean(selectedProject) &&
    !isProjectClosed &&
    selectedProject?.stage !== 'Lưu trữ' &&
    Boolean(activeAccount.permissions.canRejectProject) &&
    Boolean(onRejectProject);

  const canWithdrawSelected =
    Boolean(selectedProject) &&
    !isProjectClosed &&
    selectedProject?.stage !== 'Lưu trữ' &&
    Boolean(onWithdrawProject) &&
    (activeAccount.role === 'research_manager' ||
      (activeAccount.role === 'pi' &&
        selectedProject?.ownerUsername === activeAccount.username &&
        selectedProject?.stage !== 'Nghiệm thu' &&
        selectedProject?.stage !== 'Hoàn thiện'));

  const currentStageIdx = selectedProject ? QD402_STAGES.indexOf(selectedProject.stage) : -1;
  const nextStage =
    currentStageIdx >= 0 && currentStageIdx < QD402_STAGES.length - 1
      ? QD402_STAGES[currentStageIdx + 1]
      : null;

  const hasC1toC6Failed = Boolean(
    selectedProject?.checklist
      .filter((c) => ['c1', 'c2', 'c3', 'c4', 'c5', 'c6'].includes(c.id))
      .some((c) => c.status === 'Chưa đạt'),
  );
  const notAllPassed = Boolean(selectedProject?.checklist.some((c) => c.status !== 'Đạt'));

  const runBusy = async (key: string, fn: () => Promise<boolean | void>, onSuccess?: () => void) => {
    if (busyAction) return;
    setBusyAction(key);
    try {
      const res = await fn();
      if (res !== false) onSuccess?.();
    } finally {
      setBusyAction(null);
    }
  };

  const handleFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const activeProjectId = selectedProject?.id ?? '';
    setIsUploading(true);
    setAiError(null);
    try {
      const extracted = await apiClient.extractDocument(file);
      if (selectedIdRef.current === activeProjectId) {
        setDossierInput(extracted.text.slice(0, 120000));
      }
    } catch (err) {
      if (selectedIdRef.current === activeProjectId) {
        setAiError(err instanceof Error ? err.message : 'Không thể trích xuất tệp tải lên.');
      }
    } finally {
      setIsUploading(false);
    }
  };

  const handleRunAIReview = async () => {
    const text = dossierInput.trim();
    const targetId = selectedProject?.id;
    if (!text) return;

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setIsAnalyzing(true);
    setAiError(null);
    setActiveTab('ai');
    try {
      const res = await runAIAnalysis('qd402_review', text, {
        targetId,
        createProposal: activeAccount.role !== 'pi',
        signal: controller.signal,
      });
      setAiResult(res);
      onAiCompleted?.();
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      setAiError(err instanceof Error ? err.message : 'Không thể phân tích hồ sơ.');
    } finally {
      if (abortRef.current === controller) setIsAnalyzing(false);
    }
  };

  const handleSaveDossierAndMeta = async () => {
    if (!selectedProject) return;
    const payload: {
      title?: string;
      field?: string;
      budgetMillions?: number;
      deadlineDate?: string;
      rawDossierText?: string;
    } = {};

    if (dossierInput.trim() && dossierInput.trim() !== selectedProject.rawDossierText.trim()) {
      payload.rawDossierText = dossierInput.trim();
    }
    if (canEditBasicMeta) {
      if (editTitle.trim() && editTitle.trim() !== selectedProject.title) {
        payload.title = editTitle.trim();
      }
      if (editField.trim() && editField.trim() !== selectedProject.field) {
        payload.field = editField.trim();
      }
      const parsedBudget = Number(editBudget);
      if (Number.isFinite(parsedBudget) && parsedBudget !== selectedProject.budgetMillions) {
        payload.budgetMillions = parsedBudget;
      }
    }
    if (canEditDeadline && editDeadline && editDeadline !== selectedProject.deadlineDate) {
      payload.deadlineDate = editDeadline;
    }

    if (Object.keys(payload).length === 0) return;

    setSavingDossier(true);
    try {
      await onUpdateProject(selectedProject.id, payload);
    } finally {
      setSavingDossier(false);
    }
  };

  const hasUnsavedDossierChanges = Boolean(
    selectedProject &&
      (dossierInput.trim() !== selectedProject.rawDossierText.trim() ||
        (canEditBasicMeta &&
          (editTitle.trim() !== selectedProject.title ||
            editField.trim() !== selectedProject.field ||
            Number(editBudget) !== selectedProject.budgetMillions)) ||
        (canEditDeadline && editDeadline !== selectedProject.deadlineDate)),
  );

  const handleChecklistUpdate = async (
    itemCode: string,
    nextStatus: DossierItemStatus,
    nextNote: string,
  ) => {
    if (!selectedProject) return;
    setUpdatingItem(itemCode);
    try {
      await onUpdateChecklistItem(selectedProject.id, itemCode, nextStatus, nextNote);
    } finally {
      setUpdatingItem(null);
    }
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (creatingProject || !newTitle.trim() || !newPI.trim()) return;
    const parsedBudget = newBudget.trim() === '' ? 40 : Number(newBudget);
    setCreatingProject(true);
    try {
      const ok = await onCreateProject({
        title: newTitle.trim(),
        principalInvestigator: newPI.trim(),
        unit: newUnit.trim() || 'Đơn vị chuyên môn',
        field: newField.trim() || 'Khoa học ứng dụng',
        budgetMillions: Number.isFinite(parsedBudget) ? parsedBudget : 40,
        startDate: newStartDate || undefined,
        deadlineDate: newDeadlineDate || undefined,
        abstractText: newAbstract.trim() || undefined,
        rawDossierText: newRawText.trim() || undefined,
      });
      if (ok) {
        setNewDrawerOpen(false);
        setNewTitle('');
        setNewField('');
        setNewAbstract('');
        setNewRawText('');
        setStageFilter('ALL');
        setStatusFilter('ALL');
        setSearchQuery('');
      }
    } finally {
      setCreatingProject(false);
    }
  };

  const handleExtensionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProject || !onRequestExtension || !extRequestedDate || extReason.trim().length < 5) {
      return;
    }
    await runBusy(
      'request-ext',
      () => onRequestExtension(selectedProject.id, extRequestedDate, extReason.trim()),
      () => {
        setExtDrawerOpen(false);
        setExtReason('');
      },
    );
  };

  const detailHasPrimary = Boolean(
    selectedProject &&
      ((activeTab === 'overview' &&
        !isProjectClosed &&
        activeAccount.permissions.canApproveProjectStage &&
        nextStage) ||
        (activeTab === 'dossier' && canEditDossier) ||
        (activeTab === 'ai' && canRunQd402AI)),
  );

  return (
    <div className="space-y-6">
      {/* View Header */}
      <div className="flex flex-wrap items-end justify-between gap-4" data-enter="">
        <div className="max-w-2xl">
          <h1 className="font-editorial text-[30px] sm:text-[34px] text-[var(--ink)]">
            Đề tài KH&amp;CN cấp trường
          </h1>
          <p className="text-[15px] text-[var(--muted)] mt-1">
            Quản lý vòng đời đề tài theo 7 giai đoạn từ thuyết minh đến nghiệm thu
          </p>
        </div>

        {activeAccount.permissions.canCreateProject && (
          <button
            type="button"
            onClick={() => setNewDrawerOpen(true)}
            className={detailHasPrimary ? 'btn-secondary shrink-0' : 'btn-primary shrink-0'}
          >
            <Plus className="w-4 h-4" />
            <span>
              {activeAccount.role === 'pi' ? 'Đăng ký đề tài mới' : 'Tiếp nhận hồ sơ mới'}
            </span>
          </button>
        )}
      </div>

      {/* Flat Filter Bar: Underline Stage Tabs + Search/Status Row */}
      <div className="space-y-3">
        <div className="border-b border-[var(--line)] flex items-center gap-5 overflow-x-auto">
          <button
            type="button"
            onClick={() => setStageFilter('ALL')}
            className={`tab-underline ${stageFilter === 'ALL' ? 'tab-underline--active' : ''}`}
          >
            <span>Tất cả</span>
            <span className="font-mono text-[13px] text-[var(--muted)] tabular-nums">
              {projects.length}
            </span>
          </button>
          {QD402_STAGES.map((st) => {
            const count = projects.filter((p) => p.stage === st).length;
            return (
              <button
                key={st}
                type="button"
                onClick={() => setStageFilter(st)}
                className={`tab-underline ${stageFilter === st ? 'tab-underline--active' : ''}`}
              >
                <span>{st}</span>
                <span className="font-mono text-[13px] text-[var(--muted)] tabular-nums">
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="w-4 h-4 text-[var(--muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm mã đề tài, tên đề tài, chủ nhiệm, khoa..."
              className="field-input pl-9"
            />
          </div>

          <select
            aria-label="Lọc trạng thái hồ sơ"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
            className="field-input w-auto"
          >
            <option value="ALL">Tất cả trạng thái</option>
            <option value="ACTIVE">Đang thực hiện</option>
            <option value="EXTENSION_PENDING">
              {pendingExtCount > 0 ? `Chờ duyệt gia hạn (${pendingExtCount})` : 'Chờ duyệt gia hạn'}
            </option>
            <option value="CLOSED">Đã đóng (Từ chối / Đã rút)</option>
          </select>
        </div>
      </div>

      {/* Unified Master-Detail Ledger Sheet */}
      <section className="ledger-sheet overflow-hidden grid grid-cols-1 xl:grid-cols-12 xl:divide-x xl:divide-[var(--line)]">
        {/* Left Queue (4 cols) */}
        <div className="xl:col-span-4 border-b xl:border-b-0 border-[var(--line)] max-h-[560px] xl:max-h-[1100px] overflow-y-auto">
          <div className="px-5 py-3.5 border-b border-[var(--line)] bg-[var(--g-main)]/55 flex items-baseline justify-between gap-2">
            <h2 className="text-[14px] font-sans font-medium text-[var(--ink)]">
              Danh mục đề tài ({filteredProjects.length})
            </h2>
            <span className="font-mono text-[13px] text-[var(--muted)]">QĐ 402</span>
          </div>

          {filteredProjects.length === 0 ? (
            <div className="p-8 text-center space-y-3">
              <p className="text-[14px] text-[var(--muted)]">
                {projects.length === 0
                  ? 'Chưa có đề tài nào trong phạm vi của bạn.'
                  : 'Không có đề tài phù hợp với bộ lọc hiện tại.'}
              </p>
              {projects.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setStageFilter('ALL');
                    setStatusFilter('ALL');
                    setSearchQuery('');
                  }}
                  className="btn-secondary btn-sm"
                >
                  Đặt lại bộ lọc
                </button>
              )}
            </div>
          ) : (
            <div className="divide-y divide-[var(--line)]">
              {filteredProjects.map((p) => {
                const isSelected = selectedProject?.id === p.id;
                const closed =
                  p.lifecycleStatus === 'REJECTED' || p.lifecycleStatus === 'WITHDRAWN';
                const isOverdue = p.daysUntilDeadline < 0 && p.stage !== 'Lưu trữ' && !closed;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => onSelectProject(p.id)}
                    className={`w-full text-left px-5 py-4 block border-l-2 transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[var(--g-main)]/85 border-l-[var(--action)]'
                        : 'border-l-transparent hover:bg-[var(--g-main)]/50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[13px]">
                      <span className="font-mono font-medium text-[var(--ink)]">{p.code}</span>
                      <span className="text-[var(--muted)] truncate">{p.stage}</span>
                    </div>
                    <p className="text-[15px] font-medium text-[var(--ink)] mt-1 line-clamp-2 leading-snug">
                      {p.title}
                    </p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[13px] text-[var(--muted)]">
                      <span>{p.principalInvestigator}</span>
                      <span>·</span>
                      <span className="font-mono tabular-nums">{p.budgetMillions} tr</span>
                      {p.extensionStatus === 'PENDING' && !closed && (
                        <span className="inline-flex items-center gap-1.5 text-[var(--action)] font-medium">
                          <span className="status-dot status-dot--action" aria-hidden="true" />
                          Chờ gia hạn
                        </span>
                      )}
                      {p.lifecycleStatus === 'REJECTED' && (
                        <span className="inline-flex items-center gap-1.5 text-[#9E2A2B] font-medium">
                          <span className="status-dot status-dot--danger" aria-hidden="true" />
                          Từ chối
                        </span>
                      )}
                      {p.lifecycleStatus === 'WITHDRAWN' && (
                        <span className="inline-flex items-center gap-1.5 text-[var(--muted)]">
                          <span className="status-dot status-dot--open" aria-hidden="true" />
                          Đã rút
                        </span>
                      )}
                      {isOverdue && (
                        <span className="inline-flex items-center gap-1.5 text-[#9E2A2B] font-medium tabular-nums">
                          <span className="status-dot status-dot--danger" aria-hidden="true" />
                          Quá hạn {Math.abs(p.daysUntilDeadline)} ngày
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Pane: 4-Tab Dossier Inspector (8 cols) */}
        <div className="xl:col-span-8 min-w-0">
          {!selectedProject ? (
            <div className="p-10 text-center space-y-3">
              <p className="text-[15px] text-[var(--muted)]">
                Chọn một đề tài ở danh mục bên trái hoặc tiếp nhận hồ sơ mới để xem chi tiết.
              </p>
              {activeAccount.permissions.canCreateProject && (
                <button
                  type="button"
                  onClick={() => setNewDrawerOpen(true)}
                  className="btn-primary"
                >
                  <Plus className="w-4 h-4" />
                  <span>Đăng ký đề tài mới</span>
                </button>
              )}
            </div>
          ) : (
            <div>
              {/* Record Header */}
              <div className="px-6 py-5 border-b border-[var(--line)] space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-[13px] text-[var(--muted)]">
                      <span className="font-mono font-medium text-[var(--ink)]">
                        {selectedProject.code}
                      </span>
                      <span>·</span>
                      <span>{selectedProject.field}</span>
                      <span>·</span>
                      <span className="font-mono tabular-nums">
                        {selectedProject.budgetMillions} triệu VNĐ
                      </span>
                      {selectedProject.acceptanceGrade && (
                        <>
                          <span>·</span>
                          <span className="font-medium text-[var(--ink)]">
                            Nghiệm thu: {selectedProject.acceptanceGrade}
                            {selectedProject.councilDecisionCode
                              ? ` (${selectedProject.councilDecisionCode})`
                              : ''}
                          </span>
                        </>
                      )}
                    </div>
                    <h2 className="font-editorial text-[24px] text-[var(--ink)] mt-2 leading-snug">
                      {selectedProject.title}
                    </h2>
                    <p className="text-[14px] text-[var(--muted)] mt-1.5">
                      Chủ nhiệm:{' '}
                      <span className="font-medium text-[var(--ink)]">
                        {selectedProject.principalInvestigator}
                      </span>{' '}
                      ({selectedProject.unit}) · Hạn mốc:{' '}
                      <span className="font-mono tabular-nums text-[var(--ink)]">
                        {selectedProject.deadlineDate}
                      </span>
                      {(selectedProject.extensionCount ?? 0) > 0 && (
                        <span className="ml-2 text-[var(--ink)] font-medium">
                          (Đã gia hạn {selectedProject.extensionCount} lần)
                        </span>
                      )}
                    </p>
                  </div>

                  <div className="shrink-0 flex flex-wrap items-center gap-2">
                    {canRequestExtension && (
                      <button
                        type="button"
                        onClick={() => {
                          setExtRequestedDate(addDaysIso(selectedProject.deadlineDate, 60));
                          setExtReason('');
                          setExtDrawerOpen(true);
                        }}
                        className="btn-secondary btn-sm"
                      >
                        <CalendarClock className="w-3.5 h-3.5" />
                        <span>Xin gia hạn</span>
                      </button>
                    )}

                    {selectedProject.linkedManuscriptId ? (
                      activeAccount.allowedNavs.includes('journal') ? (
                        <button
                          type="button"
                          onClick={() => onOpenLinkedManuscript(selectedProject.linkedManuscriptId!)}
                          className="btn-secondary btn-sm"
                        >
                          <span>Mở bài báo liên kết</span>
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </button>
                      ) : (
                        // Phòng KH,CN&ĐMST sees only that the hand-off happened, not Tạp chí's internal record.
                        <span className="inline-flex items-center min-h-[32px] px-2.5 rounded-[6px] bg-[#EAF2FC] text-[#1F4E8C] text-[13px] font-medium">
                          Đã liên thông sang Tạp chí Khoa học
                        </span>
                      )
                    ) : (
                      activeAccount.permissions.canSyncProjectToJournal &&
                      selectedProject.eligibleForJournalSync && (
                        <button
                          type="button"
                          disabled={busyAction !== null}
                          onClick={() =>
                            void runBusy('sync', () => onSyncToJournal(selectedProject.id))
                          }
                          className="btn-secondary btn-sm"
                        >
                          <span>
                            {busyAction === 'sync'
                              ? 'Đang chuyển...'
                              : 'Chuyển sang Tạp chí (Chiều 1)'}
                          </span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      )
                    )}
                  </div>
                </div>

                {isProjectClosed && (
                  <div className="callout-ledger callout-ledger--danger">
                    <span className="font-medium">
                      {selectedProject.lifecycleStatus === 'REJECTED'
                        ? 'Hồ sơ đã bị từ chối / Không đạt'
                        : 'Hồ sơ đã rút'}
                      :
                    </span>{' '}
                    {selectedProject.closureReason || 'Không có ghi chú lý do.'}
                  </div>
                )}

                {selectedProject.publishedDoi && (
                  <div className="callout-ledger callout-ledger--action">
                    <span className="font-medium">Minh chứng xuất bản (Chiều 2):</span>{' '}
                    <span className="font-mono font-medium">{selectedProject.publishedDoi}</span>
                    {selectedProject.publishedCitation && (
                      <span className="text-[var(--muted)]">
                        {' '}
                        — {selectedProject.publishedCitation}
                      </span>
                    )}
                  </div>
                )}
              </div>

              {/* Clean 4-Tab Bar */}
              <div
                className="px-6 border-b border-[var(--line)] flex items-center gap-6 overflow-x-auto"
                role="tablist"
                aria-label="Chi tiết hồ sơ đề tài"
              >
                {(
                  [
                    { id: 'overview', label: 'Tổng quan & Xử lý' },
                    { id: 'dossier', label: 'Thuyết minh & Đính kèm' },
                    { id: 'ai', label: 'Trợ lý AI' },
                    { id: 'timeline', label: 'Lịch sử hồ sơ' },
                  ] as const
                ).map((t) => {
                  const active = activeTab === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setActiveTab(t.id)}
                      className={`tab-underline ${active ? 'tab-underline--active' : ''}`}
                    >
                      <span>{t.label}</span>
                      {t.id === 'ai' && aiResult && (
                        <span
                          className="status-dot status-dot--action"
                          aria-label="Đã có báo cáo AI"
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Tab Content */}
              <div className="p-6 space-y-6">
                {activeTab === 'overview' && (
                  <>
                    {/* Flat 07-Stage Typographic Rail (NO boxes!) */}
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <h3 className="text-[15px] font-medium text-[var(--ink)]">
                          Tiến trình 07 giai đoạn QĐ 402
                        </h3>
                        <span className="text-[13px] text-[var(--muted)]">
                          Hiện tại:{' '}
                          <span className="font-medium text-[var(--ink)]">
                            {selectedProject.stage}
                          </span>
                        </span>
                      </div>
                      <ol className="border-y border-[var(--line)] py-3.5 flex flex-wrap items-center gap-x-5 gap-y-2 text-[14px]">
                        {QD402_STAGES.map((st, idx) => {
                          const active = st === selectedProject.stage;
                          const completed = idx < currentStageIdx;
                          return (
                            <li
                              key={st}
                              className={`inline-flex items-center gap-1.5 ${
                                active
                                  ? 'text-[var(--ink)] font-medium'
                                  : completed
                                    ? 'text-[var(--ink)]'
                                    : 'text-[var(--muted)]'
                              }`}
                            >
                              {completed ? (
                                <Check className="w-3.5 h-3.5 text-[var(--ink)]" aria-hidden="true" />
                              ) : active ? (
                                <span
                                  className="status-dot status-dot--action"
                                  aria-hidden="true"
                                />
                              ) : (
                                <span className="font-mono text-[13px]">0{idx + 1}</span>
                              )}
                              <span className={active ? 'border-b border-[var(--action)]' : ''}>
                                {st}
                              </span>
                            </li>
                          );
                        })}
                      </ol>
                    </div>

                    {/* Pending Extension Callout */}
                    {selectedProject.extensionStatus === 'PENDING' && !isProjectClosed && (
                      <div className="callout-ledger callout-ledger--action space-y-3">
                        <div className="space-y-1">
                          <div className="text-[15px] font-medium text-[var(--ink)]">
                            Đề nghị gia hạn thời gian thực hiện (Chờ phê duyệt)
                          </div>
                          <p className="text-[14px] text-[var(--ink)]">
                            Hạn hiện tại:{' '}
                            <span className="font-mono">{selectedProject.deadlineDate}</span> → Đề
                            nghị gia hạn đến:{' '}
                            <span className="font-mono font-medium">
                              {selectedProject.extensionRequestedDate}
                            </span>
                          </p>
                          {selectedProject.extensionReason && (
                            <p className="text-[14px] text-[var(--muted)]">
                              Lý do: {selectedProject.extensionReason}
                            </p>
                          )}
                        </div>

                        {activeAccount.permissions.canApproveProjectStage && onDecideExtension && (
                          <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[var(--line)]">
                            <input
                              type="text"
                              value={extDecisionNote}
                              onChange={(e) => setExtDecisionNote(e.target.value)}
                              placeholder="Ghi chú quyết định gia hạn (tùy chọn)..."
                              className="field-input flex-1 min-w-[200px]"
                            />
                            <button
                              type="button"
                              disabled={busyAction !== null}
                              onClick={() =>
                                void runBusy(
                                  'ext-reject',
                                  () =>
                                    onDecideExtension(
                                      selectedProject.id,
                                      false,
                                      extDecisionNote.trim() || undefined,
                                    ),
                                  () => setExtDecisionNote(''),
                                )
                              }
                              className="btn-secondary btn-sm"
                            >
                              Từ chối gia hạn
                            </button>
                            <button
                              type="button"
                              disabled={busyAction !== null}
                              onClick={() =>
                                void runBusy(
                                  'ext-approve',
                                  () =>
                                    onDecideExtension(
                                      selectedProject.id,
                                      true,
                                      extDecisionNote.trim() || undefined,
                                    ),
                                  () => setExtDecisionNote(''),
                                )
                              }
                              className="btn-secondary btn-sm border-[var(--ink)]/45"
                            >
                              Duyệt gia hạn
                            </button>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Flat 07-Item Checklist Table (.rows, no nested outer box!) */}
                    <div className="space-y-2.5">
                      <h3 className="text-[15px] font-medium text-[var(--ink)]">
                        Kiểm tra 07 thành phần hồ sơ bắt buộc (QĐ 402)
                      </h3>
                      <div className="border-y border-[var(--line)] overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className="border-b border-[var(--line)] text-[13px] font-medium text-[var(--muted)]">
                              <th className="py-2.5 pr-3 font-medium">Thành phần hồ sơ</th>
                              <th className="py-2.5 px-3 w-40 whitespace-nowrap font-medium">
                                Trạng thái
                              </th>
                              <th className="py-2.5 pl-3 font-medium">Ghi chú minh chứng</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[var(--line)] text-[14px]">
                            {selectedProject.checklist.map((item) => {
                              const draft = noteDrafts[item.id] ?? item.note ?? '';
                              const noteDirty = draft.trim() !== (item.note || '').trim();
                              const canEditItem =
                                Boolean(activeAccount.permissions.canEditChecklist) &&
                                !isProjectClosed &&
                                selectedProject.stage !== 'Lưu trữ';
                              return (
                                <tr key={item.id} className="hover:bg-[var(--g-main)]/40">
                                  <td className="py-3 pr-3 font-medium text-[var(--ink)]">
                                    {item.label}
                                  </td>
                                  <td className="py-3 px-3 whitespace-nowrap">
                                    {canEditItem ? (
                                      <select
                                        aria-label={`Trạng thái ${item.label}`}
                                        disabled={updatingItem === item.id}
                                        value={item.status}
                                        onChange={(e) =>
                                          void handleChecklistUpdate(
                                            item.id,
                                            e.target.value as DossierItemStatus,
                                            draft,
                                          )
                                        }
                                        className="field-input min-h-[34px] py-1 text-[13px] min-w-[128px]"
                                      >
                                        <option value="Đạt">Đạt</option>
                                        <option value="Cần làm rõ">Cần làm rõ</option>
                                        <option value="Chưa đạt">Chưa đạt</option>
                                      </select>
                                    ) : (
                                      <StatusLabel status={item.status} />
                                    )}
                                  </td>
                                  <td className="py-3 pl-3 text-[var(--muted)]">
                                    {canEditItem ? (
                                      <div className="flex items-center gap-1.5">
                                        <input
                                          type="text"
                                          aria-label={`Ghi chú ${item.label}`}
                                          value={draft}
                                          onChange={(e) =>
                                            setNoteDrafts((prev) => ({
                                              ...prev,
                                              [item.id]: e.target.value,
                                            }))
                                          }
                                          onKeyDown={(e) => {
                                            if (e.key === 'Enter' && noteDirty) {
                                              e.preventDefault();
                                              void handleChecklistUpdate(
                                                item.id,
                                                item.status,
                                                draft.trim(),
                                              );
                                            }
                                          }}
                                          placeholder="Nhập ghi chú kiểm tra..."
                                          className="field-input min-h-[34px] py-1 text-[13px] flex-1 min-w-[160px]"
                                        />
                                        {noteDirty && (
                                          <button
                                            type="button"
                                            disabled={updatingItem === item.id}
                                            onClick={() =>
                                              void handleChecklistUpdate(
                                                item.id,
                                                item.status,
                                                draft.trim(),
                                              )
                                            }
                                            title="Lưu ghi chú"
                                            className="btn-secondary btn-sm border-[var(--ink)]/45 shrink-0"
                                          >
                                            <Check className="w-3.5 h-3.5" />
                                            <span>Lưu</span>
                                          </button>
                                        )}
                                      </div>
                                    ) : (
                                      <span>{item.note || '—'}</span>
                                    )}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* Officer Decision Block */}
                    <div className="pt-2 space-y-4">
                      <h3 className="text-[15px] font-medium text-[var(--ink)]">
                        Quyết định của Cán bộ Quản lý KH&amp;CN
                      </h3>

                      {isProjectClosed ? (
                        <div className="callout-ledger callout-ledger--danger">
                          Hồ sơ đã đóng ở trạng thái{' '}
                          <span className="font-medium">
                            {selectedProject.lifecycleStatusLabel}
                          </span>{' '}
                          — đã khóa thao tác chuyển giai đoạn.
                        </div>
                      ) : activeAccount.permissions.canApproveProjectStage ||
                        activeAccount.permissions.canRequestRevisionTmp04 ? (
                        <div className="space-y-3.5">
                          {activeAccount.permissions.canApproveProjectStage &&
                            nextStage === 'Nghiệm thu' && (
                              <div className="callout-ledger space-y-3">
                                <div className="text-[14px] font-medium text-[var(--ink)]">
                                  Biên bản Hội đồng Nghiệm thu (tự động ghi nhận 240h QĐ 287 Sheet
                                  NV)
                                </div>
                                {hasC1toC6Failed && (
                                  <p className="text-[13px] text-[#9E2A2B]">
                                    Đang có thành phần từ mục 1–6 ở trạng thái Chưa đạt. Cần hoàn
                                    thiện trước khi phê duyệt sang Nghiệm thu.
                                  </p>
                                )}
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                  <div>
                                    <label className="field-label text-[13px]">
                                      Xếp loại nghiệm thu
                                    </label>
                                    <select
                                      value={acceptanceGrade}
                                      onChange={(e) => setAcceptanceGrade(e.target.value)}
                                      className="field-input"
                                    >
                                      <option value="Xuất sắc">Xuất sắc</option>
                                      <option value="Khá">Khá</option>
                                      <option value="Đạt">Đạt</option>
                                    </select>
                                  </div>
                                  <div>
                                    <label className="field-label text-[13px]">
                                      Số Quyết định Hội đồng
                                    </label>
                                    <input
                                      type="text"
                                      value={councilDecisionCode}
                                      onChange={(e) => setCouncilDecisionCode(e.target.value)}
                                      placeholder="QĐ-NT-2026/12"
                                      className="field-input font-mono"
                                    />
                                  </div>
                                </div>
                              </div>
                            )}

                          {activeAccount.permissions.canApproveProjectStage &&
                            nextStage === 'Lưu trữ' &&
                            notAllPassed && (
                              <div className="callout-ledger callout-ledger--danger">
                                Cần đủ 7/7 thành phần hồ sơ QĐ 402 đạt trạng thái Đạt trước khi
                                chuyển sang giai đoạn Lưu trữ.
                              </div>
                            )}

                          <input
                            type="text"
                            value={officerNote}
                            onChange={(e) => setOfficerNote(e.target.value)}
                            placeholder="Ghi chú thẩm định / yêu cầu bổ sung của cán bộ..."
                            className="field-input"
                          />

                          <div className="flex flex-wrap items-center justify-end gap-2">
                            {activeAccount.permissions.canRequestRevisionTmp04 && (
                              <>
                                <button
                                  type="button"
                                  disabled={busyAction !== null}
                                  onClick={() =>
                                    void runBusy('tmp04', async () => {
                                      const { exportTmp04Docx } = await import(
                                        '../utils/exportTmp04Docx'
                                      );
                                      await exportTmp04Docx(selectedProject, officerNote);
                                    })
                                  }
                                  className="btn-secondary"
                                >
                                  <FileDown className="w-4 h-4" />
                                  <span>
                                    {busyAction === 'tmp04' ? 'Đang xuất...' : 'Xuất TMP-04 (.docx)'}
                                  </span>
                                </button>

                                <button
                                  type="button"
                                  disabled={busyAction !== null}
                                  onClick={() =>
                                    void runBusy(
                                      'revision',
                                      () =>
                                        onRequestRevision(
                                          selectedProject.id,
                                          officerNote.trim() ||
                                            'Gửi thông báo yêu cầu bổ sung hồ sơ (Mẫu TMP-04).',
                                        ),
                                      () => setOfficerNote(''),
                                    )
                                  }
                                  className="btn-secondary"
                                >
                                  {busyAction === 'revision'
                                    ? 'Đang gửi...'
                                    : 'Yêu cầu bổ sung (TMP-04)'}
                                </button>
                              </>
                            )}

                            {activeAccount.permissions.canApproveProjectStage && nextStage && (
                              <button
                                type="button"
                                disabled={
                                  busyAction !== null ||
                                  (nextStage === 'Nghiệm thu' && hasC1toC6Failed) ||
                                  (nextStage === 'Lưu trữ' && notAllPassed)
                                }
                                onClick={() =>
                                  void runBusy(
                                    'advance',
                                    () =>
                                      onAdvanceStage(
                                        selectedProject.id,
                                        officerNote.trim() ||
                                          `Phê duyệt chuyển sang giai đoạn ${nextStage}.`,
                                        nextStage === 'Nghiệm thu'
                                          ? {
                                              acceptanceGrade,
                                              councilDecisionCode:
                                                councilDecisionCode.trim() || undefined,
                                            }
                                          : undefined,
                                      ),
                                    () => setOfficerNote(''),
                                  )
                                }
                                className="btn-primary"
                              >
                                {busyAction === 'advance'
                                  ? 'Đang phê duyệt...'
                                  : `Duyệt sang: ${nextStage}`}
                              </button>
                            )}
                          </div>
                        </div>
                      ) : (
                        <div className="callout-ledger">
                          Thẩm quyền phê duyệt chuyển giai đoạn thuộc về Quản lý KH&amp;CN (Trưởng
                          phòng KH,CN&amp;ĐMST).
                        </div>
                      )}

                      {selectedProject.humanApprovalNote && (
                        <p className="text-[14px] text-[var(--muted)]">
                          Ghi nhận gần nhất:{' '}
                          <span className="font-medium text-[var(--ink)]">
                            {selectedProject.humanApprovalNote}
                          </span>
                        </p>
                      )}

                      {(canRejectSelected || canWithdrawSelected) && (
                        <div className="pt-4 border-t border-[var(--line)] space-y-3">
                          <div className="flex flex-wrap items-center justify-end gap-2">
                            {canWithdrawSelected && (
                              <button
                                type="button"
                                disabled={busyAction !== null}
                                onClick={() => {
                                  setCloseMode(closeMode === 'withdraw' ? null : 'withdraw');
                                  setCloseReason('');
                                }}
                                className="btn-secondary btn-sm"
                              >
                                Rút hồ sơ đề tài
                              </button>
                            )}
                            {canRejectSelected && (
                              <button
                                type="button"
                                disabled={busyAction !== null}
                                onClick={() => {
                                  setCloseMode(closeMode === 'reject' ? null : 'reject');
                                  setCloseReason('');
                                }}
                                className="btn-secondary btn-sm hover:text-[#9E2A2B]"
                              >
                                Từ chối / Không đạt
                              </button>
                            )}
                          </div>
                          {closeMode && (
                            <div className="callout-ledger callout-ledger--danger space-y-3">
                              <div className="font-medium text-[var(--ink)]">
                                {closeMode === 'reject'
                                  ? 'Xác nhận từ chối / không đạt đề tài'
                                  : 'Xác nhận rút hồ sơ đề tài'}{' '}
                                ({selectedProject.code})
                              </div>
                              <input
                                type="text"
                                value={closeReason}
                                onChange={(e) => setCloseReason(e.target.value)}
                                placeholder="Nhập lý do chi tiết (tối thiểu 5 ký tự)..."
                                className="field-input"
                              />
                              <div className="flex justify-end gap-2">
                                <button
                                  type="button"
                                  onClick={() => setCloseMode(null)}
                                  className="btn-secondary btn-sm"
                                >
                                  Hủy
                                </button>
                                <button
                                  type="button"
                                  disabled={closeReason.trim().length < 5 || busyAction !== null}
                                  onClick={() => {
                                    const mode = closeMode;
                                    const reason = closeReason.trim();
                                    void runBusy(
                                      mode,
                                      () =>
                                        mode === 'reject'
                                          ? onRejectProject!(selectedProject.id, reason)
                                          : onWithdrawProject!(selectedProject.id, reason),
                                      () => {
                                        setCloseMode(null);
                                        setCloseReason('');
                                      },
                                    );
                                  }}
                                  className="btn-danger-outline"
                                >
                                  {closeMode === 'reject'
                                    ? 'Xác nhận từ chối'
                                    : 'Xác nhận rút hồ sơ'}
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </>
                )}

                {activeTab === 'dossier' && (
                  <div className="space-y-5">
                    {(canEditBasicMeta || canEditDeadline) && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pb-5 border-b border-[var(--line)]">
                        {canEditBasicMeta && (
                          <>
                            <div className="sm:col-span-2">
                              <label className="field-label">
                                Tên đề tài (chỉnh sửa được ở giai đoạn Tiếp nhận)
                              </label>
                              <input
                                type="text"
                                value={editTitle}
                                onChange={(e) => setEditTitle(e.target.value)}
                                className="field-input"
                              />
                            </div>
                            <div>
                              <label className="field-label">Lĩnh vực nghiên cứu</label>
                              <input
                                type="text"
                                value={editField}
                                onChange={(e) => setEditField(e.target.value)}
                                className="field-input"
                              />
                            </div>
                            <div>
                              <label className="field-label">Kinh phí đề xuất (triệu VNĐ)</label>
                              <input
                                type="number"
                                min={0}
                                max={2000}
                                step="0.5"
                                value={editBudget}
                                onChange={(e) => setEditBudget(e.target.value)}
                                className="field-input font-mono"
                              />
                            </div>
                          </>
                        )}
                        {canEditDeadline && (
                          <div>
                            <label className="field-label">Hạn hoàn thành chính thức</label>
                            <input
                              type="date"
                              value={editDeadline}
                              onChange={(e) => setEditDeadline(e.target.value)}
                              className="field-input font-mono"
                            />
                          </div>
                        )}
                      </div>
                    )}

                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label className="text-[15px] font-medium text-[var(--ink)]">
                          Nội dung thuyết minh đề cương
                        </label>
                        <div className="flex items-center gap-3">
                          <span className="text-[13px] font-mono tabular-nums text-[var(--muted)]">
                            {dossierInput.length.toLocaleString('vi-VN')} / 120.000 ký tự
                          </span>
                          {canEditDossier && (
                            <label className="btn-secondary btn-sm">
                              <FileUp className="w-3.5 h-3.5" />
                              <span>
                                {isUploading ? 'Đang trích xuất...' : 'Trích xuất .docx / .pdf'}
                              </span>
                              <input
                                type="file"
                                accept=".docx,.pdf,.txt,.md,.csv"
                                onChange={(e) => void handleFileUpload(e)}
                                className="sr-only"
                              />
                            </label>
                          )}
                        </div>
                      </div>

                      <textarea
                        rows={10}
                        maxLength={120000}
                        readOnly={!canEditDossier}
                        value={dossierInput}
                        onChange={(e) => setDossierInput(e.target.value)}
                        className="field-input font-mono text-[13px] leading-relaxed bg-[var(--g-main)]/60 focus:bg-white"
                        placeholder="Dán nội dung thuyết minh hoặc tải tệp Word (.docx) / PDF (.pdf)..."
                      />

                      <div className="flex flex-wrap items-center justify-end gap-2">
                        {(canEditDossier || canEditDeadline) && (
                          <button
                            type="button"
                            onClick={() => void handleSaveDossierAndMeta()}
                            disabled={savingDossier || !hasUnsavedDossierChanges}
                            className="btn-secondary"
                          >
                            <Save className="w-4 h-4" />
                            <span>{savingDossier ? 'Đang lưu...' : 'Lưu thay đổi'}</span>
                          </button>
                        )}
                        {canRunQd402AI && (
                          <button
                            type="button"
                            onClick={() => void handleRunAIReview()}
                            disabled={isAnalyzing || !dossierInput.trim()}
                            className="btn-primary"
                          >
                            <span>
                              {isAnalyzing ? 'Đang rà soát QĐ 402...' : 'Rà soát hồ sơ bằng AI'}
                            </span>
                          </button>
                        )}
                      </div>
                    </div>

                    <AttachmentListPanel
                      entityType="PROJECT"
                      entityId={selectedProject.id}
                      canUpload={canEditDossier}
                      canDelete={canEditDossier}
                    />
                  </div>
                )}

                {activeTab === 'ai' && (
                  <div className="space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[var(--line)]">
                      <div className="max-w-xl">
                        <h3 className="text-[15px] font-medium text-[var(--ink)]">
                          Rà soát 07 thành phần hồ sơ QĐ 402 &amp; dự thảo TMP-04
                        </h3>
                        <p className="text-[14px] text-[var(--muted)] mt-0.5">
                          Tự động che thông tin cá nhân nhạy cảm trước khi phân tích và tạo đề xuất
                          chờ cán bộ phê duyệt.
                        </p>
                      </div>
                      {canRunQd402AI && (
                        <button
                          type="button"
                          onClick={() => void handleRunAIReview()}
                          disabled={isAnalyzing || !dossierInput.trim()}
                          className="btn-primary shrink-0"
                        >
                          <span>
                            {isAnalyzing ? 'Đang phân tích...' : 'Chạy rà soát AI (Prompt 2.1)'}
                          </span>
                        </button>
                      )}
                    </div>

                    <AIReportPanel
                      title={`Kết quả rà soát AI — ${selectedProject.code}`}
                      markdown={aiResult?.markdown ?? null}
                      structuredJson={aiResult?.structuredJson ?? null}
                      isLoading={isAnalyzing}
                      error={aiError}
                      generatedAt={aiResult?.generatedAt ?? null}
                      modelDisplayName={aiResult?.modelDisplayName ?? null}
                      piiMaskedCount={aiResult?.piiMaskedCount ?? 0}
                      promptInjectionDetected={aiResult?.promptInjectionDetected ?? false}
                      proposalId={aiResult?.proposalId ?? null}
                      proposalStatus={aiResult?.proposalStatus ?? null}
                      canConfirmProposal={Boolean(
                        activeAccount.permissions.canConfirmProposalQD402 ??
                          activeAccount.permissions.canApproveProjectStage,
                      )}
                      onConfirmProposal={onConfirmProposal}
                      onRejectProposal={onRejectProposal}
                      onRetry={canRunQd402AI ? () => void handleRunAIReview() : undefined}
                      emptyDescription="Chưa có kết quả rà soát AI cho hồ sơ này. Chọn Chạy rà soát AI ở trên để kiểm tra 07 thành phần QĐ 402."
                    />
                  </div>
                )}

                {activeTab === 'timeline' && (
                  <RecordTimelinePanel
                    entityType="PROJECT"
                    entityId={selectedProject.id}
                    refreshKey={`${selectedProject.stage}-${selectedProject.extensionStatus}-${selectedProject.humanApprovalNote ?? ''}`}
                  />
                )}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Create Project Slide-Over Drawer */}
      <SlideOverDrawer
        open={newDrawerOpen}
        onClose={() => setNewDrawerOpen(false)}
        title={activeAccount.role === 'pi' ? 'Đăng ký đề tài KH&CN mới' : 'Tiếp nhận hồ sơ đề tài mới'}
        subtitle="Hồ sơ sẽ được khởi tạo ở giai đoạn 01 — Tiếp nhận theo quy trình QĐ 402."
      >
        <form onSubmit={(e) => void handleCreateSubmit(e)} className="space-y-4">
          <div>
            <label className="field-label">Tên đề tài KH&amp;CN cấp Trường *</label>
            <input
              type="text"
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Ứng dụng AI đánh giá chất lượng học liệu số..."
              className="field-input"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="field-label">Chủ nhiệm đề tài *</label>
              <input
                type="text"
                required
                disabled={activeAccount.role === 'pi'}
                value={newPI}
                onChange={(e) => setNewPI(e.target.value)}
                className="field-input"
              />
            </div>
            <div>
              <label className="field-label">Đơn vị công tác</label>
              <input
                type="text"
                disabled={activeAccount.role === 'pi'}
                value={newUnit}
                onChange={(e) => setNewUnit(e.target.value)}
                className="field-input"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="field-label">Lĩnh vực nghiên cứu</label>
              <input
                type="text"
                value={newField}
                onChange={(e) => setNewField(e.target.value)}
                placeholder="Khoa học dữ liệu & Giáo dục"
                className="field-input"
              />
            </div>
            <div>
              <label className="field-label">Kinh phí đề xuất (triệu VNĐ)</label>
              <input
                type="number"
                min={0}
                max={2000}
                step="0.5"
                value={newBudget}
                onChange={(e) => setNewBudget(e.target.value)}
                className="field-input font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="field-label">Ngày bắt đầu dự kiến</label>
              <input
                type="date"
                value={newStartDate}
                onChange={(e) => setNewStartDate(e.target.value)}
                className="field-input font-mono"
              />
            </div>
            <div>
              <label className="field-label">Hạn hoàn thành dự kiến</label>
              <input
                type="date"
                value={newDeadlineDate}
                onChange={(e) => setNewDeadlineDate(e.target.value)}
                className="field-input font-mono"
              />
            </div>
          </div>

          <div>
            <label className="field-label">Tóm tắt mục tiêu nghiên cứu (tùy chọn)</label>
            <textarea
              rows={2}
              value={newAbstract}
              onChange={(e) => setNewAbstract(e.target.value)}
              placeholder="Mô tả ngắn gọn mục tiêu và sản phẩm dự kiến..."
              className="field-input"
            />
          </div>

          <div>
            <label className="field-label">Nội dung thuyết minh chi tiết (tùy chọn)</label>
            <textarea
              rows={5}
              maxLength={120000}
              value={newRawText}
              onChange={(e) => setNewRawText(e.target.value)}
              placeholder="Dán thuyết minh ngay tại đây hoặc trích xuất từ .docx/.pdf sau khi tạo..."
              className="field-input font-mono text-[13px]"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-[var(--line)]">
            <button
              type="button"
              onClick={() => setNewDrawerOpen(false)}
              className="btn-secondary"
            >
              Hủy
            </button>
            <button type="submit" disabled={creatingProject} className="btn-primary">
              {creatingProject ? 'Đang lưu...' : 'Lưu hồ sơ tiếp nhận'}
            </button>
          </div>
        </form>
      </SlideOverDrawer>

      {/* Extension Request Slide-Over Drawer */}
      <SlideOverDrawer
        open={extDrawerOpen && Boolean(selectedProject)}
        onClose={() => setExtDrawerOpen(false)}
        title={`Đề nghị gia hạn đề tài ${selectedProject?.code ?? ''}`}
        subtitle="Yêu cầu gia hạn sẽ được chuyển đến Phòng KH,CN&ĐMST xem xét và phê duyệt."
      >
        <form onSubmit={(e) => void handleExtensionSubmit(e)} className="space-y-4">
          <div className="callout-ledger">
            Hạn mốc hiện tại:{' '}
            <span className="font-mono font-medium text-[var(--ink)]">
              {selectedProject?.deadlineDate}
            </span>
          </div>
          <div>
            <label className="field-label">Ngày hết hạn đề nghị mới *</label>
            <input
              type="date"
              required
              min={selectedProject?.deadlineDate}
              value={extRequestedDate}
              onChange={(e) => setExtRequestedDate(e.target.value)}
              className="field-input font-mono"
            />
          </div>
          <div>
            <label className="field-label">Lý do &amp; kế hoạch hoàn thiện (tối thiểu 5 ký tự) *</label>
            <textarea
              rows={4}
              required
              minLength={5}
              value={extReason}
              onChange={(e) => setExtReason(e.target.value)}
              placeholder="Nêu rõ nguyên nhân khách quan và tiến độ hoàn thành phần việc còn lại..."
              className="field-input"
            />
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-[var(--line)]">
            <button
              type="button"
              onClick={() => setExtDrawerOpen(false)}
              className="btn-secondary"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={busyAction === 'request-ext' || extReason.trim().length < 5}
              className="btn-primary"
            >
              {busyAction === 'request-ext' ? 'Đang gửi...' : 'Gửi đề nghị gia hạn'}
            </button>
          </div>
        </form>
      </SlideOverDrawer>
    </div>
  );
}
