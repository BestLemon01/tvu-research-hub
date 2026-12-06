import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  FileDown,
  FileUp,
  Lock,
  Plus,
  Save,
  Search,
  Sparkles,
  UserCheck,
  XCircle,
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
    rawDossierText?: string;
  }) => Promise<boolean>;
  onUpdateProject: (projectId: string, rawDossierText: string) => Promise<boolean>;
  onUpdateChecklistItem: (projectId: string, itemCode: string, status: DossierItemStatus, note?: string) => Promise<boolean>;
  onAdvanceStage: (projectId: string, note: string) => Promise<boolean>;
  onRequestRevision: (projectId: string, note: string) => Promise<boolean>;
  onSyncToJournal: (projectId: string) => Promise<boolean>;
  onRejectProject?: (projectId: string, reason: string) => Promise<boolean>;
  onWithdrawProject?: (projectId: string, reason: string) => Promise<boolean>;
  onOpenLinkedManuscript: (manuscriptId: string) => void;
  onConfirmProposal: (proposalId: string) => Promise<boolean>;
  onRejectProposal: (proposalId: string) => Promise<boolean>;
  onAiCompleted?: () => void;
}

function StatusLabel({ status }: { status: DossierItemStatus }) {
  if (status === 'Đạt') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 whitespace-nowrap">
        <CheckCircle2 className="w-3.5 h-3.5" />
        Đạt
      </span>
    );
  }
  if (status === 'Cần làm rõ') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 whitespace-nowrap">
        <AlertTriangle className="w-3.5 h-3.5" />
        Cần làm rõ
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-red-700 whitespace-nowrap">
      <XCircle className="w-3.5 h-3.5" />
      Chưa đạt
    </span>
  );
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
  onSyncToJournal,
  onRejectProject,
  onWithdrawProject,
  onOpenLinkedManuscript,
  onConfirmProposal,
  onRejectProposal,
  onAiCompleted,
}: QD402ModuleViewProps) {
  const [stageFilter, setStageFilter] = useState<'ALL' | QD402Stage>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [showNewForm, setShowNewForm] = useState(false);
  const [savingDossier, setSavingDossier] = useState(false);
  const [creatingProject, setCreatingProject] = useState(false);
  const [updatingItem, setUpdatingItem] = useState<string | null>(null);

  const [newTitle, setNewTitle] = useState('');
  const [newPI, setNewPI] = useState(activeAccount.role === 'pi' ? activeAccount.fullName : '');
  const [newUnit, setNewUnit] = useState(activeAccount.role === 'pi' ? activeAccount.unit : 'Khoa Công nghệ Thông tin');
  const [newField, setNewField] = useState('');
  const [newBudget, setNewBudget] = useState('45');
  const [newRawText, setNewRawText] = useState('');

  const selectedProject =
    projects.find((p) => p.id === selectedProjectId) ?? projects[0];

  const [dossierInput, setDossierInput] = useState(selectedProject?.rawDossierText ?? '');
  const [aiResult, setAiResult] = useState<AIAnalyzeResponse | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [officerNote, setOfficerNote] = useState('');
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
    setAiResult(null);
    setAiError(null);
    setOfficerNote('');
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
    setShowNewForm(false);
  }, [activeAccount.role, activeAccount.fullName, activeAccount.unit]);

  const filteredProjects = projects.filter((p) => {
    const matchStage = stageFilter === 'ALL' || p.stage === stageFilter;
    const q = searchQuery.trim().toLowerCase();
    const matchSearch =
      !q ||
      p.code.toLowerCase().includes(q) ||
      p.title.toLowerCase().includes(q) ||
      p.principalInvestigator.toLowerCase().includes(q) ||
      p.unit.toLowerCase().includes(q);
    return matchStage && matchSearch;
  });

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
        setDossierInput(extracted.text);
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
    try {
      const res = await runAIAnalysis('qd402_review', text, {
        targetId,
        createProposal: true,
        signal: controller.signal,
      });
      setAiResult(res);
      onAiCompleted?.();
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      setAiError(err instanceof Error ? err.message : 'Không thể phân tích hồ sơ.');
    } finally {
      if (abortRef.current === controller) {
        setIsAnalyzing(false);
      }
    }
  };

  const isProjectClosed =
    selectedProject?.lifecycleStatus === 'REJECTED' || selectedProject?.lifecycleStatus === 'WITHDRAWN';

  const canEditDossier =
    Boolean(selectedProject) &&
    !isProjectClosed &&
    selectedProject?.stage !== 'Lưu trữ' &&
    (activeAccount.permissions.canApproveProjectStage ||
      (activeAccount.role === 'pi' &&
        selectedProject?.ownerUsername === activeAccount.username &&
        selectedProject.stage !== 'Nghiệm thu'));

  const canRejectSelected =
    Boolean(selectedProject) &&
    !isProjectClosed &&
    selectedProject.stage !== 'Lưu trữ' &&
    Boolean(activeAccount.permissions.canRejectProject || activeAccount.permissions.canApproveProjectStage) &&
    Boolean(onRejectProject);

  const canWithdrawSelected =
    Boolean(selectedProject) &&
    !isProjectClosed &&
    selectedProject.stage !== 'Lưu trữ' &&
    Boolean(onWithdrawProject) &&
    (activeAccount.role === 'research_manager' ||
      activeAccount.role === 'executive_board' ||
      (activeAccount.role === 'pi' &&
        selectedProject.ownerUsername === activeAccount.username &&
        selectedProject.stage !== 'Nghiệm thu' &&
        selectedProject.stage !== 'Hoàn thiện'));

  const handleSaveDossier = async () => {
    if (!selectedProject || !dossierInput.trim()) return;
    setSavingDossier(true);
    try {
      await onUpdateProject(selectedProject.id, dossierInput.trim());
    } finally {
      setSavingDossier(false);
    }
  };

  const handleChecklistStatusChange = async (itemCode: string, nextStatus: DossierItemStatus, currentNote: string) => {
    if (!selectedProject) return;
    setUpdatingItem(itemCode);
    try {
      await onUpdateChecklistItem(selectedProject.id, itemCode, nextStatus, currentNote);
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
        rawDossierText: newRawText.trim() || undefined,
      });
      if (ok) {
        setShowNewForm(false);
        setNewTitle('');
        setNewField('');
        setNewRawText('');
      }
    } finally {
      setCreatingProject(false);
    }
  };

  const runBusy = async (key: string, fn: () => Promise<boolean | void>, onSuccess?: () => void) => {
    if (busyAction) return;
    setBusyAction(key);
    try {
      const res = await fn();
      if (res !== false) {
        onSuccess?.();
      }
    } finally {
      setBusyAction(null);
    }
  };

  const currentStageIdx = selectedProject
    ? QD402_STAGES.indexOf(selectedProject.stage)
    : -1;
  const nextStage =
    currentStageIdx >= 0 && currentStageIdx < QD402_STAGES.length - 1
      ? QD402_STAGES[currentStageIdx + 1]
      : null;

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[240px] max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm mã đề tài, tên đề tài, chủ nhiệm, khoa..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-[#1E3A8A] focus:bg-white"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {activeAccount.role === 'pi' && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-600 bg-slate-100 rounded-lg">
                <Lock className="w-3.5 h-3.5 text-[#1E3A8A]" />
                <span>Chỉ hiển thị đề tài của bạn (Server RBAC)</span>
              </span>
            )}
            {activeAccount.permissions.canCreateProject && (
              <button
                type="button"
                onClick={() => setShowNewForm((prev) => !prev)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#1E3A8A] rounded-lg hover:bg-[#172D6B] transition-colors whitespace-nowrap shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>
                  {showNewForm
                    ? 'Đóng biểu mẫu'
                    : activeAccount.role === 'pi'
                      ? 'Đăng ký đề tài mới'
                      : 'Tiếp nhận hồ sơ mới'}
                </span>
              </button>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setStageFilter('ALL')}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
              stageFilter === 'ALL'
                ? 'bg-[#1E3A8A] text-white'
                : 'bg-slate-100 text-slate-600 hover:text-slate-900'
            }`}
          >
            Tất cả ({projects.length})
          </button>
          {QD402_STAGES.map((st) => {
            const count = projects.filter((p) => p.stage === st).length;
            return (
              <button
                key={st}
                type="button"
                onClick={() => setStageFilter(st)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  stageFilter === st
                    ? 'bg-[#1E3A8A] text-white'
                    : 'bg-slate-100 text-slate-600 hover:text-slate-900'
                }`}
              >
                {st} ({count})
              </button>
            );
          })}
        </div>

        {showNewForm && (
          <form
            onSubmit={(e) => void handleCreateSubmit(e)}
            className="pt-4 border-t border-slate-200 grid grid-cols-1 md:grid-cols-2 gap-4"
          >
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Tên đề tài KH&amp;CN cấp Trường *
              </label>
              <input
                type="text"
                required
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="VD: Ứng dụng AI đánh giá chất lượng học liệu số..."
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#1E3A8A]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Chủ nhiệm đề tài *</label>
              <input
                type="text"
                required
                disabled={activeAccount.role === 'pi'}
                value={newPI}
                onChange={(e) => setNewPI(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg disabled:bg-slate-100 focus:outline-none focus:border-[#1E3A8A]"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Đơn vị công tác</label>
                <input
                  type="text"
                  disabled={activeAccount.role === 'pi'}
                  value={newUnit}
                  onChange={(e) => setNewUnit(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg disabled:bg-slate-100 focus:outline-none focus:border-[#1E3A8A]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Kinh phí (triệu VNĐ)</label>
                <input
                  type="number"
                  min={0}
                  max={2000}
                  step="0.5"
                  value={newBudget}
                  onChange={(e) => setNewBudget(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono focus:outline-none focus:border-[#1E3A8A]"
                />
              </div>
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">Lĩnh vực nghiên cứu</label>
              <input
                type="text"
                value={newField}
                onChange={(e) => setNewField(e.target.value)}
                placeholder="VD: Khoa học dữ liệu & Giáo dục"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#1E3A8A]"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Nội dung Thuyết minh / Đăng ký (tùy chọn)
              </label>
              <textarea
                rows={3}
                value={newRawText}
                onChange={(e) => setNewRawText(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#1E3A8A]"
              />
            </div>
            <div className="md:col-span-2 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowNewForm(false)}
                className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={creatingProject}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#1E3A8A] rounded-lg hover:bg-[#172D6B] disabled:opacity-60"
              >
                {creatingProject ? 'Đang lưu...' : 'Lưu vào CSDL tiếp nhận'}
              </button>
            </div>
          </form>
        )}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <section className="xl:col-span-5 bg-white border border-slate-200 rounded-xl overflow-hidden xl:sticky xl:top-20 xl:max-h-[calc(100vh-6rem)] xl:overflow-y-auto">
          <div className="px-4 py-3 border-b border-slate-200 bg-slate-50/70 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">
              Danh mục Đề tài KH&amp;CN ({filteredProjects.length})
            </h2>
            <span className="text-xs text-slate-500">Theo quy trình QĐ 402</span>
          </div>

          {filteredProjects.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              Không có đề tài phù hợp với bộ lọc hiện tại.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {filteredProjects.map((p) => {
                const isSelected = selectedProject?.id === p.id;
                const isOverdue =
                  p.daysUntilDeadline < 0 &&
                  p.stage !== 'Lưu trữ' &&
                  p.lifecycleStatus !== 'REJECTED' &&
                  p.lifecycleStatus !== 'WITHDRAWN';
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => onSelectProject(p.id)}
                    className={`w-full text-left px-4 py-3.5 transition-colors block ${
                      isSelected ? 'bg-[#1E3A8A]/[0.05]' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                      <span className="font-mono font-semibold text-slate-900">{p.code}</span>
                      <span className="flex items-center gap-1.5">
                        {p.lifecycleStatus === 'REJECTED' && (
                          <span className="px-1.5 py-0.5 text-[10px] font-semibold bg-red-50 text-red-700 border border-red-200 rounded">
                            Từ chối
                          </span>
                        )}
                        {p.lifecycleStatus === 'WITHDRAWN' && (
                          <span className="px-1.5 py-0.5 text-[10px] font-semibold bg-slate-100 text-slate-600 border border-slate-200 rounded">
                            Đã rút
                          </span>
                        )}
                        <span className="font-medium text-[#1E3A8A]">{p.stage}</span>
                      </span>
                    </div>
                    <p className="text-sm font-semibold text-slate-900 mt-1 line-clamp-2">{p.title}</p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                      <span>{p.principalInvestigator}</span>
                      <span>·</span>
                      <span>{p.unit}</span>
                      <span>·</span>
                      <span className="font-mono tabular-nums">{p.budgetMillions} tr</span>
                      {isOverdue && (
                        <>
                          <span>·</span>
                          <span className="text-red-700 font-medium tabular-nums">
                            Quá hạn {Math.abs(p.daysUntilDeadline)} ngày
                          </span>
                        </>
                      )}
                      {p.publishedDoi && (
                        <>
                          <span>·</span>
                          <span className="font-mono text-emerald-700">DOI: {p.publishedDoi}</span>
                        </>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {selectedProject && (
          <div className="xl:col-span-7 space-y-6">
            <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="font-mono font-semibold text-slate-900">{selectedProject.code}</span>
                    <span>·</span>
                    <span>{selectedProject.field}</span>
                    <span>·</span>
                    <span className="font-mono tabular-nums">Kinh phí: {selectedProject.budgetMillions} triệu VNĐ</span>
                  </div>
                  <h2 className="text-lg font-bold text-slate-900 mt-1.5">{selectedProject.title}</h2>
                  <p className="text-xs text-slate-600 mt-1">
                    Chủ nhiệm: <strong className="font-semibold text-slate-900">{selectedProject.principalInvestigator}</strong> ({selectedProject.unit}) · Hạn mốc:{' '}
                    <span className="font-mono tabular-nums">{selectedProject.deadlineDate}</span>
                  </p>
                  {isProjectClosed && (
                    <div className="mt-2.5 px-3 py-2 rounded-lg text-xs bg-red-50 border border-red-200 text-red-800">
                      <strong>{selectedProject.lifecycleStatus === 'REJECTED' ? 'Hồ sơ đã bị từ chối / Không đạt' : 'Hồ sơ đã rút'}:</strong>{' '}
                      {selectedProject.closureReason || 'Không có ghi chú lý do.'}
                    </div>
                  )}
                </div>

                <div className="shrink-0">
                  {selectedProject.linkedManuscriptId ? (
                    <button
                      type="button"
                      onClick={() => onOpenLinkedManuscript(selectedProject.linkedManuscriptId!)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#1E3A8A] bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100 transition-colors whitespace-nowrap"
                    >
                      <span>Đã liên thông Tạp chí</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  ) : activeAccount.permissions.canSyncProjectToJournal && selectedProject.eligibleForJournalSync ? (
                    <button
                      type="button"
                      disabled={busyAction !== null}
                      onClick={() => void runBusy('sync', () => onSyncToJournal(selectedProject.id))}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#1E3A8A] bg-white border border-[#1E3A8A]/30 rounded-lg hover:bg-[#1E3A8A]/5 disabled:opacity-60 transition-colors whitespace-nowrap"
                    >
                      <span>{busyAction === 'sync' ? 'Đang liên thông...' : 'Chuyển Metadata sang Tạp chí (Chiều 1)'}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  ) : (
                    <span className="text-xs text-slate-500">
                      {activeAccount.permissions.canSyncProjectToJournal
                        ? 'Liên thông Chiều 1 mở từ giai đoạn Nghiệm thu'
                        : 'Chưa liên thông Tạp chí'}
                    </span>
                  )}
                </div>
              </div>

              <div>
                <p className="text-xs font-medium text-slate-500 mb-2">
                  Tiến trình 07 giai đoạn QĐ 402 (Hiện tại: <strong className="text-slate-900">{selectedProject.stage}</strong>)
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {QD402_STAGES.map((st, idx) => {
                    const active = st === selectedProject.stage;
                    const completed = idx < currentStageIdx;
                    return (
                      <div
                        key={st}
                        className={`px-2.5 py-2 rounded-lg border text-xs ${
                          active
                            ? 'bg-[#1E3A8A] text-white border-[#1E3A8A] font-semibold'
                            : completed
                              ? 'bg-emerald-50/70 text-emerald-800 border-emerald-200'
                              : 'bg-slate-50 text-slate-500 border-slate-200'
                        }`}
                      >
                        <div className="font-mono text-[11px] opacity-80">0{idx + 1}</div>
                        <div className="leading-snug mt-0.5">{st}</div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {selectedProject.publishedDoi && (
                <div className="p-3.5 bg-emerald-50/70 border border-emerald-200 rounded-lg text-xs text-emerald-900">
                  <span className="font-semibold">Đã đồng bộ minh chứng xuất bản (Chiều 2):</span>{' '}
                  <span className="font-mono font-semibold">{selectedProject.publishedDoi}</span>
                  {selectedProject.publishedCitation && (
                    <span className="text-emerald-800"> — {selectedProject.publishedCitation}</span>
                  )}
                </div>
              )}

              <div>
                <h3 className="text-sm font-semibold text-slate-900 mb-2.5">
                  Kiểm tra 07 thành phần hồ sơ bắt buộc (QĐ 402)
                </h3>
                <div className="border border-slate-200 rounded-lg overflow-hidden">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                        <th className="py-2 px-3">Thành phần hồ sơ</th>
                        <th className="py-2 px-3 w-36 whitespace-nowrap">Trạng thái</th>
                        <th className="py-2 px-3">Ghi chú minh chứng</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs">
                      {selectedProject.checklist.map((item) => (
                        <tr key={item.id} className="hover:bg-slate-50/60">
                          <td className="py-2 px-3 font-medium text-slate-800">{item.label}</td>
                          <td className="py-2 px-3 whitespace-nowrap">
                            {activeAccount.permissions.canApproveProjectStage ? (
                              <select
                                aria-label={`Trạng thái ${item.label}`}
                                disabled={updatingItem === item.id}
                                value={item.status}
                                onChange={(e) =>
                                  void handleChecklistStatusChange(
                                    item.id,
                                    e.target.value as DossierItemStatus,
                                    item.note,
                                  )
                                }
                                className="px-2 py-1 text-xs bg-white border border-slate-200 rounded-md focus:outline-none focus:border-[#1E3A8A] whitespace-nowrap min-w-[116px]"
                              >
                                <option value="Đạt">Đạt</option>
                                <option value="Cần làm rõ">Cần làm rõ</option>
                                <option value="Chưa đạt">Chưa đạt</option>
                              </select>
                            ) : (
                              <StatusLabel status={item.status} />
                            )}
                          </td>
                          <td className="py-2 px-3 text-slate-600">{item.note}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="space-y-2.5 pt-2 border-t border-slate-100">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs font-semibold text-slate-800">
                    Nội dung Thuyết minh / Hồ sơ đầu vào cho AI rà soát (Prompt 2.1 · Tự động che PII)
                  </label>
                  <label className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-md hover:bg-slate-100 cursor-pointer">
                    <FileUp className="w-3.5 h-3.5" />
                    <span>{isUploading ? 'Đang trích xuất...' : 'Tải .docx / .pdf / .txt'}</span>
                    <input
                      type="file"
                      accept=".docx,.pdf,.txt,.md,.csv"
                      onChange={(e) => void handleFileUpload(e)}
                      className="sr-only"
                    />
                  </label>
                </div>
                <textarea
                  rows={6}
                  value={dossierInput}
                  onChange={(e) => setDossierInput(e.target.value)}
                  className="w-full p-3 text-xs font-mono leading-relaxed text-slate-800 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-[#1E3A8A] focus:bg-white"
                  placeholder="Dán nội dung thuyết minh hoặc tải file Word (.docx) / PDF (.pdf)..."
                />
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs text-slate-500">
                    AI chỉ sinh dự thảo &amp; đề xuất <code className="font-mono">PENDING</code>, không tự thay đổi trạng thái hồ sơ.
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    {canEditDossier && (
                      <button
                        type="button"
                        onClick={() => void handleSaveDossier()}
                        disabled={savingDossier || dossierInput.trim() === selectedProject.rawDossierText.trim()}
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap"
                      >
                        <Save className="w-3.5 h-3.5" />
                        <span>{savingDossier ? 'Đang lưu...' : 'Lưu chỉnh sửa thuyết minh'}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => void handleRunAIReview()}
                      disabled={isAnalyzing || !dossierInput.trim()}
                      className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#1E3A8A] rounded-lg hover:bg-[#172D6B] disabled:opacity-60 transition-colors whitespace-nowrap"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>{isAnalyzing ? 'Đang rà soát QĐ 402...' : 'Rà soát Hồ sơ bằng AI (Prompt 2.1)'}</span>
                    </button>
                  </div>
                </div>
              </div>

              <AttachmentListPanel
                entityType="PROJECT"
                entityId={selectedProject.id}
                canUpload={canEditDossier}
                canDelete={canEditDossier}
              />

              <div className="pt-4 border-t border-slate-200 space-y-3">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-900">
                  <UserCheck className="w-4 h-4 text-[#1E3A8A]" />
                  <span>Quyết định của Cán bộ Quản lý KH&amp;CN (Con người phê duyệt)</span>
                </div>
                {isProjectClosed ? (
                  <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2.5">
                    Hồ sơ đã đóng ở trạng thái <strong>{selectedProject.lifecycleStatusLabel}</strong> — khóa mọi thao tác phê duyệt/chuyển giai đoạn.
                  </p>
                ) : activeAccount.permissions.canApproveProjectStage ? (
                  <div className="space-y-2.5">
                    <input
                      type="text"
                      value={officerNote}
                      onChange={(e) => setOfficerNote(e.target.value)}
                      placeholder="Ghi chú thẩm định của cán bộ..."
                      className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-[#1E3A8A]"
                    />
                    <div className="flex flex-wrap items-center justify-end gap-2">
                      <button
                        type="button"
                        disabled={busyAction !== null}
                        onClick={() =>
                          void runBusy('tmp04', async () => {
                            const { exportTmp04Docx } = await import('../utils/exportTmp04Docx');
                            await exportTmp04Docx(selectedProject, officerNote);
                          })
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-60 whitespace-nowrap"
                      >
                        <FileDown className="w-3.5 h-3.5" />
                        <span>{busyAction === 'tmp04' ? 'Đang xuất...' : 'Xuất TMP-04 (.docx)'}</span>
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
                                officerNote.trim() || 'Gửi thông báo yêu cầu bổ sung hồ sơ (Mẫu TMP-04).',
                              ),
                            () => setOfficerNote(''),
                          )
                        }
                        className="px-3 py-2 text-xs font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded-lg hover:bg-amber-100 disabled:opacity-60 whitespace-nowrap"
                      >
                        {busyAction === 'revision' ? 'Đang gửi...' : 'Yêu cầu bổ sung (TMP-04)'}
                      </button>
                      {nextStage && (
                        <button
                          type="button"
                          disabled={busyAction !== null}
                          onClick={() =>
                            void runBusy(
                              'advance',
                              () =>
                                onAdvanceStage(
                                  selectedProject.id,
                                  officerNote.trim() || `Phê duyệt chuyển sang giai đoạn ${nextStage}.`,
                                ),
                              () => setOfficerNote(''),
                            )
                          }
                          className="px-3.5 py-2 text-xs font-semibold text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 disabled:opacity-60 whitespace-nowrap"
                        >
                          {busyAction === 'advance' ? 'Đang phê duyệt...' : `Duyệt sang: ${nextStage}`}
                        </button>
                      )}
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-slate-500 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2.5">
                    Phân quyền hiện tại ({activeAccount.roleLabel}): Thẩm quyền phê duyệt giai đoạn thuộc về Quản lý NCKH (kiểm soát ở backend Spring Security).
                  </p>
                )}
                {selectedProject.humanApprovalNote && (
                  <p className="text-xs text-slate-600">
                    Cập nhật gần nhất: <span className="font-medium text-slate-900">{selectedProject.humanApprovalNote}</span>
                  </p>
                )}

                {(canRejectSelected || canWithdrawSelected) && (
                  <div className="pt-2 border-t border-slate-100 space-y-2">
                    <div className="flex flex-wrap items-center justify-end gap-2">
                      {canWithdrawSelected && (
                        <button
                          type="button"
                          disabled={busyAction !== null}
                          onClick={() => {
                            setCloseMode(closeMode === 'withdraw' ? null : 'withdraw');
                            setCloseReason('');
                          }}
                          className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-300 rounded-lg hover:bg-slate-100"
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
                          className="px-3 py-1.5 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100"
                        >
                          Từ chối / Không đạt
                        </button>
                      )}
                    </div>
                    {closeMode && (
                      <div className="p-3 bg-red-50/70 border border-red-200 rounded-lg space-y-2 text-xs">
                        <div className="font-semibold text-red-900">
                          {closeMode === 'reject' ? 'Xác nhận Từ chối / Không đạt đề tài' : 'Xác nhận Rút hồ sơ đề tài'} ({selectedProject.code})
                        </div>
                        <input
                          type="text"
                          value={closeReason}
                          onChange={(e) => setCloseReason(e.target.value)}
                          placeholder="Nhập lý do chi tiết (tối thiểu 5 ký tự)..."
                          className="w-full px-3 py-1.5 text-xs bg-white border border-red-200 rounded-md"
                        />
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setCloseMode(null)}
                            className="px-2.5 py-1 text-xs bg-white border border-slate-200 rounded-md"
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
                            className="px-3 py-1 text-xs font-semibold text-white bg-red-700 rounded-md hover:bg-red-800 disabled:opacity-50"
                          >
                            {closeMode === 'reject' ? 'Xác nhận Từ chối' : 'Xác nhận Rút hồ sơ'}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </section>

            <AIReportPanel
              title={`Kết quả Rà soát AI — ${selectedProject.code}`}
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
              canConfirmProposal={activeAccount.permissions.canApproveProjectStage}
              onConfirmProposal={onConfirmProposal}
              onRejectProposal={onRejectProposal}
              onRetry={() => void handleRunAIReview()}
              emptyDescription="Nhấn 'Rà soát Hồ sơ bằng AI (Prompt 2.1)' để chạy kiểm tra qua PiiGuard, tạo báo cáo 3 phần + JSON Schema và đề xuất dry_run."
            />
          </div>
        )}
      </div>
    </div>
  );
}
