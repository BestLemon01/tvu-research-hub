import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  CheckCircle2,
  Clock,
  FileUp,
  Plus,
  Save,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserPlus,
} from 'lucide-react';
import {
  JOURNAL_12_STEPS,
  type CrossrefVerificationResult,
  type JournalManuscript,
  type JournalStepIndex,
  type ReviewerProfile,
  type SimulatedAccount,
} from '../types/academic';
import { getLatestAIAnalysis, runAIAnalysis, type AIAnalyzeResponse } from '../services/aiClient';
import { apiClient } from '../services/apiClient';
import { checkConflictOfInterest, isReviewerAlreadyAssigned } from '../utils/coiChecker';
import { AIReportPanel } from './AIReportPanel';
import { AttachmentListPanel } from './AttachmentListPanel';

interface JournalModuleViewProps {
  activeAccount: SimulatedAccount;
  manuscripts: JournalManuscript[];
  reviewers: ReviewerProfile[];
  selectedManuscriptId: string;
  onSelectManuscript: (id: string) => void;
  onCreateManuscript: (payload: {
    titleVi: string;
    titleEn?: string;
    authors: string;
    affiliation: string;
    field?: string;
    rawManuscriptText?: string;
  }) => Promise<boolean>;
  onUpdateManuscript: (id: string, payload: { titleEn?: string; rawManuscriptText?: string }) => Promise<boolean>;
  onUpdateStep: (id: string, nextStep: JournalStepIndex) => Promise<boolean>;
  onAssignReviewer: (manuscriptId: string, reviewerId: string, acknowledgeWarning?: boolean) => Promise<boolean>;
  onSyncDoiToProject: (
    manuscriptId: string,
    doi: string,
    volumeIssue: string,
    year: number,
  ) => Promise<boolean>;
  onRejectManuscript?: (manuscriptId: string, reason: string) => Promise<boolean>;
  onWithdrawManuscript?: (manuscriptId: string, reason: string) => Promise<boolean>;
  onCreateReviewer?: (payload: {
    name: string;
    academicTitle: string;
    affiliation: string;
    internalTvu: boolean;
    unit: string;
    narrowSpecialties: string[];
    keywords: string[];
  }) => Promise<boolean>;
  onDeleteReviewer?: (reviewerId: string) => Promise<boolean>;
  onConfirmProposal: (proposalId: string) => Promise<boolean>;
  onRejectProposal: (proposalId: string) => Promise<boolean>;
  onAiCompleted?: () => void;
}

export function JournalModuleView({
  activeAccount,
  manuscripts,
  reviewers,
  selectedManuscriptId,
  onSelectManuscript,
  onCreateManuscript,
  onUpdateManuscript,
  onUpdateStep,
  onAssignReviewer,
  onSyncDoiToProject,
  onRejectManuscript,
  onWithdrawManuscript,
  onCreateReviewer,
  onDeleteReviewer,
  onConfirmProposal,
  onRejectProposal,
  onAiCompleted,
}: JournalModuleViewProps) {
  const [stepFilter, setStepFilter] = useState<'ALL' | 'TRIAGE' | 'REVIEW' | 'PUBLISH'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [showNewModal, setShowNewModal] = useState(false);

  const [newTitleVi, setNewTitleVi] = useState('');
  const [newTitleEn, setNewTitleEn] = useState('');
  const [newAuthors, setNewAuthors] = useState('');
  const [newAffiliation, setNewAffiliation] = useState('Khoa Kinh tế - QTKD, Trường Đại học Trưng Vương');
  const [newField, setNewField] = useState('');
  const [newRawText, setNewRawText] = useState('');

  const selectedMs =
    manuscripts.find((m) => m.id === selectedManuscriptId) ?? manuscripts[0];

  const [manuscriptInput, setManuscriptInput] = useState(selectedMs?.rawManuscriptText ?? '');
  const [editTitleEn, setEditTitleEn] = useState(selectedMs?.titleEn ?? '');
  const [savingMs, setSavingMs] = useState(false);
  const [creatingMs, setCreatingMs] = useState(false);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [pendingCoiReviewer, setPendingCoiReviewer] = useState<{ rev: ReviewerProfile; warning: string } | null>(null);
  const [aiResult, setAiResult] = useState<AIAnalyzeResponse | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const selectedMsIdRef = useRef<string>('');
  const abortRef = useRef<AbortController | null>(null);

  const [doiInput, setDoiInput] = useState('');
  const [volInput, setVolInput] = useState('Tập 12, Số 04');
  const [yearInput, setYearInput] = useState(new Date().getFullYear());
  const [doiCheck, setDoiCheck] = useState<CrossrefVerificationResult | null>(null);
  const [checkingDoi, setCheckingDoi] = useState(false);
  const [closeMode, setCloseMode] = useState<'reject' | 'withdraw' | null>(null);
  const [closeReason, setCloseReason] = useState('');
  const [showAddReviewer, setShowAddReviewer] = useState(false);
  const [rvName, setRvName] = useState('');
  const [rvTitle, setRvTitle] = useState('Tiến sĩ');
  const [rvAffiliation, setRvAffiliation] = useState('');
  const [rvUnit, setRvUnit] = useState('');
  const [rvInternal, setRvInternal] = useState(false);
  const [rvSpecs, setRvSpecs] = useState('');

  useEffect(() => {
    const msId = selectedMs?.id ?? '';
    selectedMsIdRef.current = msId;
    setPendingCoiReviewer(null);
    setCloseMode(null);
    setCloseReason('');
    abortRef.current?.abort();
    if (!selectedMs) return;

    setManuscriptInput(selectedMs.rawManuscriptText);
    setEditTitleEn(selectedMs.titleEn || '');
    setAiResult(null);
    setAiError(null);
    setIsAnalyzing(false);
    setDoiCheck(null);
    const numPart = selectedMs.code.split('-').pop() || '014';
    setDoiInput(selectedMs.doi || `10.64223/tvu-j.${new Date().getFullYear()}.04.${numPart}`);
    setVolInput(selectedMs.volumeIssue || 'Tập 12, Số 04');
    setYearInput(selectedMs.publicationYear || new Date().getFullYear());

    const controller = new AbortController();
    abortRef.current = controller;
    void getLatestAIAnalysis('journal_triage', msId, controller.signal)
      .then((latest) => {
        if (latest && selectedMsIdRef.current === msId && !controller.signal.aborted) {
          setAiResult(latest);
        }
      })
      .catch(() => {});
  }, [selectedMs?.id]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const filteredManuscripts = manuscripts.filter((m) => {
    const matchStep =
      stepFilter === 'ALL' ||
      (stepFilter === 'TRIAGE' && m.step <= 4) ||
      (stepFilter === 'REVIEW' && m.step >= 5 && m.step <= 9) ||
      (stepFilter === 'PUBLISH' && m.step >= 10);
    const q = searchQuery.trim().toLowerCase();
    const matchSearch =
      !q ||
      m.code.toLowerCase().includes(q) ||
      m.titleVi.toLowerCase().includes(q) ||
      m.authors.toLowerCase().includes(q) ||
      m.field.toLowerCase().includes(q);
    return matchStep && matchSearch;
  });

  const handleFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const activeMsId = selectedMs?.id ?? '';
    setIsUploading(true);
    setAiError(null);
    try {
      const extracted = await apiClient.extractDocument(file);
      if (selectedMsIdRef.current === activeMsId) {
        setManuscriptInput(extracted.text);
      }
    } catch (err) {
      if (selectedMsIdRef.current === activeMsId) {
        setAiError(err instanceof Error ? err.message : 'Không thể đọc tệp bản thảo.');
      }
    } finally {
      setIsUploading(false);
    }
  };

  const handleRunAITriage = async () => {
    if (!manuscriptInput.trim()) return;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setIsAnalyzing(true);
    setAiError(null);
    try {
      const res = await runAIAnalysis('journal_triage', manuscriptInput.trim(), {
        targetId: selectedMs?.id,
        createProposal: true,
        signal: controller.signal,
      });
      setAiResult(res);
      onAiCompleted?.();
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      setAiError(err instanceof Error ? err.message : 'Không thể sơ loại bản thảo.');
    } finally {
      if (abortRef.current === controller) {
        setIsAnalyzing(false);
      }
    }
  };

  const canEditManuscript =
    Boolean(selectedMs) &&
    (activeAccount.permissions.canManageJournalSteps ||
      (activeAccount.role === 'pi' && (selectedMs?.step ?? 12) < 10));

  const handleSaveManuscript = async () => {
    if (!selectedMs) return;
    setSavingMs(true);
    try {
      await onUpdateManuscript(selectedMs.id, {
        titleEn: editTitleEn.trim(),
        rawManuscriptText: manuscriptInput.trim(),
      });
    } finally {
      setSavingMs(false);
    }
  };

  const handleVerifyDoi = async () => {
    if (!doiInput.trim()) return;
    setCheckingDoi(true);
    try {
      const res = await apiClient.verifyDoi(doiInput.trim());
      setDoiCheck(res);
    } catch (err) {
      setDoiCheck({
        normalizedDoi: doiInput.trim(),
        validSyntax: false,
        liveChecked: false,
        foundInCrossref: false,
        statusNote: err instanceof Error ? err.message : 'Không thể kiểm tra DOI lúc này.',
      });
    } finally {
      setCheckingDoi(false);
    }
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (creatingMs || !newTitleVi.trim() || !newAuthors.trim() || !newAffiliation.trim()) return;
    setCreatingMs(true);
    try {
      const ok = await onCreateManuscript({
        titleVi: newTitleVi.trim(),
        titleEn: newTitleEn.trim() || undefined,
        authors: newAuthors.trim(),
        affiliation: newAffiliation.trim(),
        field: newField.trim() || 'Khoa học ứng dụng',
        rawManuscriptText: newRawText.trim() || undefined,
      });
      if (ok) {
        setShowNewModal(false);
        setNewTitleVi('');
        setNewTitleEn('');
        setNewAuthors('');
        setNewField('');
        setNewRawText('');
      }
    } finally {
      setCreatingMs(false);
    }
  };

  const runBusy = async (key: string, fn: () => Promise<boolean>) => {
    if (busyAction) return;
    setBusyAction(key);
    try {
      await fn();
    } finally {
      setBusyAction(null);
    }
  };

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
              placeholder="Tìm mã bản thảo, tiêu đề, tác giả, lĩnh vực..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-[#1E3A8A] focus:bg-white"
            />
          </div>
          {activeAccount.permissions.canSubmitManuscript && (
            <button
              type="button"
              onClick={() => setShowNewModal((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#1E3A8A] rounded-lg hover:bg-[#172D6B] transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>
                {showNewModal
                  ? 'Đóng biểu mẫu'
                  : activeAccount.role === 'pi'
                    ? 'Gửi bản thảo mới'
                    : 'Tiếp nhận bản thảo mới'}
              </span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {[
            { id: 'ALL' as const, label: `Tất cả (${manuscripts.length})` },
            { id: 'TRIAGE' as const, label: 'Bước 1–4: Sơ loại & BTV' },
            { id: 'REVIEW' as const, label: 'Bước 5–9: Phản biện kín' },
            { id: 'PUBLISH' as const, label: 'Bước 10–12: Duyệt đăng & DOI' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStepFilter(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                stepFilter === tab.id
                  ? 'bg-[#1E3A8A] text-white'
                  : 'bg-slate-100 text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {showNewModal && (
          <form
            onSubmit={(e) => void handleCreateSubmit(e)}
            className="pt-4 border-t border-slate-200 grid grid-cols-1 md:grid-cols-2 gap-4"
          >
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">Tiêu đề tiếng Việt *</label>
              <input
                type="text"
                required
                value={newTitleVi}
                onChange={(e) => setNewTitleVi(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#1E3A8A]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Tiêu đề tiếng Anh</label>
              <input
                type="text"
                value={newTitleEn}
                onChange={(e) => setNewTitleEn(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#1E3A8A]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Tác giả *</label>
              <input
                type="text"
                required
                value={newAuthors}
                onChange={(e) => setNewAuthors(e.target.value)}
                placeholder="VD: ThS. Trần Văn Minh, TS. Lê Thị Hoa"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#1E3A8A]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Đơn vị công tác *</label>
              <input
                type="text"
                required
                value={newAffiliation}
                onChange={(e) => setNewAffiliation(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#1E3A8A]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Lĩnh vực chuyên môn</label>
              <input
                type="text"
                value={newField}
                onChange={(e) => setNewField(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#1E3A8A]"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">Nội dung bản thảo</label>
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
                onClick={() => setShowNewModal(false)}
                className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={creatingMs}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#1E3A8A] rounded-lg hover:bg-[#172D6B] disabled:opacity-60"
              >
                {creatingMs ? 'Đang lưu...' : 'Lưu bản thảo vào CSDL'}
              </button>
            </div>
          </form>
        )}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <section className="xl:col-span-5 bg-white border border-slate-200 rounded-xl overflow-hidden xl:sticky xl:top-20 xl:max-h-[calc(100vh-6rem)] xl:overflow-y-auto">
          <div className="px-4 py-3 border-b border-slate-200 bg-slate-50/70 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">Hàng đợi Tòa soạn ({filteredManuscripts.length})</h2>
            <span className="text-xs text-slate-500">Quy trình 12 bước (State Machine)</span>
          </div>

          <div className="divide-y divide-slate-100">
            {filteredManuscripts.map((m) => {
              const isSelected = selectedMs?.id === m.id;
              const isStalled =
                m.step === 6 &&
                m.daysInCurrentStep > 14 &&
                m.lifecycleStatus !== 'REJECTED' &&
                m.lifecycleStatus !== 'WITHDRAWN';
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onSelectManuscript(m.id)}
                  className={`w-full text-left px-4 py-3.5 transition-colors block ${
                    isSelected ? 'bg-[#1E3A8A]/[0.05]' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                    <span className="font-mono font-semibold text-slate-900">{m.code}</span>
                    <span className="font-medium text-[#1E3A8A]">{JOURNAL_12_STEPS[m.step - 1]}</span>
                  </div>
                  <p className="text-sm font-semibold text-slate-900 mt-1 line-clamp-2">{m.titleVi}</p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                    <span>{m.authors}</span>
                    {m.linkedProjectCode && (
                      <>
                        <span>·</span>
                        <span className="font-mono text-[#1E3A8A]">Từ đề tài {m.linkedProjectCode}</span>
                      </>
                    )}
                    {isStalled && (
                      <>
                        <span>·</span>
                        <span className="inline-flex items-center gap-1 text-red-700 font-medium tabular-nums">
                          <Clock className="w-3 h-3" />
                          Quá 14 ngày ({m.daysInCurrentStep} ngày)
                        </span>
                      </>
                    )}
                    {m.doi && (
                      <>
                        <span>·</span>
                        <span className="font-mono text-emerald-700">DOI: {m.doi}</span>
                      </>
                    )}
                    {m.lifecycleStatus === 'REJECTED' && (
                      <>
                        <span>·</span>
                        <span className="font-semibold text-red-700">Từ chối đăng</span>
                      </>
                    )}
                    {m.lifecycleStatus === 'WITHDRAWN' && (
                      <>
                        <span>·</span>
                        <span className="font-semibold text-slate-600">Đã rút bài</span>
                      </>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {selectedMs && (
          <div className="xl:col-span-7 space-y-6">
            <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-5">
              <div className="border-b border-slate-100 pb-4">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <span className="font-mono font-semibold text-slate-900">{selectedMs.code}</span>
                  <span>·</span>
                  <span>{selectedMs.field}</span>
                  <span>·</span>
                  <span className="tabular-nums">Nộp ngày {selectedMs.submittedDate}</span>
                </div>
                <h2 className="text-lg font-bold text-slate-900 mt-1.5">{selectedMs.titleVi}</h2>
                <p className="text-xs text-slate-500 italic mt-0.5">
                  {selectedMs.titleEn || 'Chưa có tiêu đề tiếng Anh trong hồ sơ bản thảo'}
                </p>
                <p className="text-xs text-slate-600 mt-1.5">
                  Tác giả: <strong className="font-semibold text-slate-900">{selectedMs.authors}</strong> · {selectedMs.affiliation}
                </p>
                {(selectedMs.lifecycleStatus === 'REJECTED' || selectedMs.lifecycleStatus === 'WITHDRAWN') && (
                  <div className="mt-2.5 px-3 py-2 rounded-lg text-xs bg-red-50 border border-red-200 text-red-800">
                    <strong>{selectedMs.lifecycleStatus === 'REJECTED' ? 'Bản thảo đã bị từ chối đăng' : 'Bản thảo đã rút'}:</strong>{' '}
                    {selectedMs.closureReason || 'Không có ghi chú lý do.'}
                  </div>
                )}
              </div>

              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <span className="text-xs font-medium text-slate-600">
                    {activeAccount.permissions.canManageJournalSteps
                      ? 'Quy trình 12 bước (Backend chặn nhảy cóc: chỉ tiến/lùi từng bước hợp lệ)'
                      : `Tiến trình Tòa soạn 12 bước (Chế độ ${activeAccount.roleLabel}: Chỉ theo dõi)`}
                  </span>
                  {activeAccount.permissions.canManageJournalSteps &&
                    selectedMs.step < 12 &&
                    selectedMs.lifecycleStatus !== 'REJECTED' &&
                    selectedMs.lifecycleStatus !== 'WITHDRAWN' && (
                    <button
                      type="button"
                      disabled={busyAction !== null}
                      onClick={() =>
                        void runBusy('nextStep', () =>
                          onUpdateStep(selectedMs.id, (selectedMs.step + 1) as JournalStepIndex),
                        )
                      }
                      className="px-3 py-1.5 text-xs font-semibold text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 disabled:opacity-60 whitespace-nowrap"
                    >
                      {busyAction === 'nextStep' ? 'Đang chuyển...' : `Chuyển sang Bước ${selectedMs.step + 1}`}
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-1.5">
                  {JOURNAL_12_STEPS.map((label, idx) => {
                    const stepNum = (idx + 1) as JournalStepIndex;
                    const active = selectedMs.step === stepNum;
                    const passed = stepNum < selectedMs.step;
                    const allowedJump =
                      activeAccount.permissions.canManageJournalSteps &&
                      selectedMs.lifecycleStatus !== 'REJECTED' &&
                      selectedMs.lifecycleStatus !== 'WITHDRAWN' &&
                      selectedMs.step < 12 &&
                      (stepNum === selectedMs.step + 1 ||
                        stepNum === selectedMs.step - 1 ||
                        ((selectedMs.step === 7 || selectedMs.step === 9) && stepNum === 8));
                    return (
                      <button
                        key={label}
                        type="button"
                        disabled={!allowedJump || busyAction !== null}
                        onClick={() => allowedJump && void runBusy(`step-${stepNum}`, () => onUpdateStep(selectedMs.id, stepNum))}
                        className={`text-left px-2.5 py-2 rounded-lg border text-xs transition-colors ${
                          active
                            ? 'bg-[#1E3A8A] text-white border-[#1E3A8A] font-semibold'
                            : passed
                              ? 'bg-emerald-50/70 text-emerald-800 border-emerald-200'
                              : 'bg-slate-50 text-slate-600 border-slate-200'
                        } ${allowedJump ? 'hover:opacity-90 cursor-pointer' : 'cursor-default opacity-80'}`}
                      >
                        <span className="line-clamp-1">{label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {selectedMs.step >= 10 && (
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <ArrowLeftRight className="w-4 h-4 text-[#1E3A8A]" />
                      <h3 className="text-xs font-semibold text-slate-900">
                        Liên thông Chiều 2: Cấp DOI, Đối soát Crossref &amp; Đồng bộ về Đề tài / QĐ 287 (Chờ thẩm định)
                      </h3>
                    </div>
                    {selectedMs.syncedToProject && (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Đã đồng bộ Chiều 2
                      </span>
                    )}
                  </div>

                  {activeAccount.permissions.canPublishAndSyncDoi ? (
                    <>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                          <label className="block text-[11px] font-medium text-slate-600 mb-1">Mã DOI xuất bản</label>
                          <input
                            type="text"
                            value={doiInput}
                            onChange={(e) => setDoiInput(e.target.value)}
                            className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-200 rounded-md focus:outline-none focus:border-[#1E3A8A]"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-medium text-slate-600 mb-1">Tập / Số xuất bản</label>
                          <input
                            type="text"
                            value={volInput}
                            onChange={(e) => setVolInput(e.target.value)}
                            className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-md focus:outline-none focus:border-[#1E3A8A]"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-medium text-slate-600 mb-1">Năm xuất bản</label>
                          <input
                            type="number"
                            min={2000}
                            max={2100}
                            value={yearInput}
                            onChange={(e) => {
                              const parsed = Number(e.target.value);
                              if (Number.isFinite(parsed)) setYearInput(parsed);
                            }}
                            className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-200 rounded-md focus:outline-none focus:border-[#1E3A8A]"
                          />
                        </div>
                      </div>

                      {doiCheck && (
                        <div className="p-2.5 rounded-md bg-white border border-slate-200 text-xs text-slate-700">
                          <span className="font-semibold">Crossref Check:</span> {doiCheck.statusNote}
                          {doiCheck.title && <span className="block text-slate-500 mt-0.5">{doiCheck.title} ({doiCheck.publisher})</span>}
                        </div>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <button
                          type="button"
                          disabled={checkingDoi}
                          onClick={() => void handleVerifyDoi()}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
                        >
                          <ShieldCheck className="w-3.5 h-3.5 text-[#1E3A8A]" />
                          <span>{checkingDoi ? 'Đang kiểm Crossref...' : 'Kiểm DOI qua Crossref'}</span>
                        </button>
                        <button
                          type="button"
                          disabled={busyAction !== null}
                          onClick={() =>
                            void runBusy('doi', () =>
                              onSyncDoiToProject(
                                selectedMs.id,
                                doiInput.trim(),
                                volInput.trim(),
                                Math.max(2000, Math.min(2100, yearInput || new Date().getFullYear())),
                              ),
                            )
                          }
                          className="px-3.5 py-2 text-xs font-semibold text-white bg-[#1E3A8A] rounded-lg hover:bg-[#172D6B] disabled:opacity-60 whitespace-nowrap"
                        >
                          {busyAction === 'doi'
                            ? 'Đang đồng bộ...'
                            : selectedMs.syncedToProject
                              ? 'Cập nhật lại DOI (Chiều 2)'
                              : 'Cấp DOI & Đồng bộ Chiều 2'}
                        </button>
                      </div>
                    </>
                  ) : (
                    <p className="text-xs text-slate-600">
                      {selectedMs.doi
                        ? `Mã DOI đã cấp: ${selectedMs.doi} (${selectedMs.volumeIssue || '2026'}).`
                        : 'Thẩm quyền cấp mã DOI và đồng bộ Chiều 2 thuộc về Quản lý Tạp chí.'}
                    </p>
                  )}
                </div>
              )}

              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-slate-900">
                    CSDL Chuyên gia Phản biện &amp; Kiểm tra Xung đột lợi ích (Server-Enforced COI)
                  </h3>
                  <span className="text-xs text-slate-500">
                    Đã gán: {selectedMs.assignedReviewers.length > 0 ? selectedMs.assignedReviewers.join('; ') : 'Chưa gán'}
                  </span>
                </div>

                {(activeAccount.permissions.canManageReviewers || activeAccount.permissions.canAssignReviewers) && onCreateReviewer && (
                  <div className="space-y-2">
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => setShowAddReviewer((v) => !v)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-[#1E3A8A] bg-blue-50 border border-blue-200 rounded-md hover:bg-blue-100"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>{showAddReviewer ? 'Đóng biểu mẫu' : 'Thêm chuyên gia phản biện'}</span>
                      </button>
                    </div>
                    {showAddReviewer && (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          void runBusy('add-rev', async () => {
                            const ok = await onCreateReviewer({
                              name: rvName.trim(),
                              academicTitle: rvTitle.trim(),
                              affiliation: rvAffiliation.trim(),
                              internalTvu: rvInternal,
                              unit: rvUnit.trim(),
                              narrowSpecialties: rvSpecs.split(',').map((s) => s.trim()).filter(Boolean),
                              keywords: [],
                            });
                            if (ok) {
                              setRvName('');
                              setRvAffiliation('');
                              setRvUnit('');
                              setRvSpecs('');
                              setShowAddReviewer(false);
                            }
                            return ok;
                          });
                        }}
                        className="p-3 bg-slate-50 border border-slate-200 rounded-lg grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs"
                      >
                        <input
                          type="text"
                          required
                          value={rvName}
                          onChange={(e) => setRvName(e.target.value)}
                          placeholder="Họ tên chuyên gia *"
                          className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-md"
                        />
                        <input
                          type="text"
                          required
                          value={rvTitle}
                          onChange={(e) => setRvTitle(e.target.value)}
                          placeholder="Học hàm / học vị *"
                          className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-md"
                        />
                        <input
                          type="text"
                          required
                          value={rvAffiliation}
                          onChange={(e) => setRvAffiliation(e.target.value)}
                          placeholder="Cơ quan công tác *"
                          className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-md"
                        />
                        <input
                          type="text"
                          required
                          value={rvUnit}
                          onChange={(e) => setRvUnit(e.target.value)}
                          placeholder="Đơn vị / Khoa *"
                          className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-md"
                        />
                        <input
                          type="text"
                          value={rvSpecs}
                          onChange={(e) => setRvSpecs(e.target.value)}
                          placeholder="Chuyên môn hẹp (cách nhau dấu phẩy)"
                          className="sm:col-span-2 px-2.5 py-1.5 bg-white border border-slate-200 rounded-md"
                        />
                        <label className="flex items-center gap-1.5 text-slate-700">
                          <input type="checkbox" checked={rvInternal} onChange={(e) => setRvInternal(e.target.checked)} />
                          <span>Nội bộ ĐH Trưng Vương</span>
                        </label>
                        <div className="flex justify-end gap-2">
                          <button
                            type="submit"
                            disabled={busyAction === 'add-rev'}
                            className="px-3 py-1 font-semibold text-white bg-emerald-700 rounded-md hover:bg-emerald-800 disabled:opacity-50"
                          >
                            {busyAction === 'add-rev' ? 'Đang lưu...' : 'Lưu phản biện'}
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                )}

                <div className="border border-slate-200 rounded-lg overflow-hidden">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                        <th className="py-2 px-3">Chuyên gia / Đơn vị</th>
                        <th className="py-2 px-3">Chuyên môn hẹp</th>
                        <th className="py-2 px-3">Cảnh báo COI</th>
                        <th className="py-2 px-3 text-right">Thao tác</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs">
                      {reviewers.map((rev) => {
                        const coi = checkConflictOfInterest(selectedMs, rev);
                        const alreadyAssigned = isReviewerAlreadyAssigned(selectedMs.assignedReviewers, rev);
                        const lockedByStep =
                          selectedMs.step >= 10 ||
                          selectedMs.lifecycleStatus === 'REJECTED' ||
                          selectedMs.lifecycleStatus === 'WITHDRAWN';
                        return (
                          <tr key={rev.id} className="hover:bg-slate-50/60">
                            <td className="py-2 px-3">
                              <div className="font-medium text-slate-900">{rev.name}</div>
                              <div className="text-slate-500">{rev.affiliation}</div>
                            </td>
                            <td className="py-2 px-3 text-slate-600">
                              {rev.narrowSpecialties.slice(0, 2).join(', ')}
                            </td>
                            <td className="py-2 px-3">
                              {coi.text ? (
                                <span className={`inline-flex items-center gap-1 font-medium ${coi.level === 'HARD' ? 'text-red-700' : 'text-amber-700'}`}>
                                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                                  <span>{coi.text}</span>
                                </span>
                              ) : (
                                <span className="text-emerald-700 font-medium">Độc lập (Hợp lệ)</span>
                              )}
                            </td>
                            <td className="py-2 px-3 text-right whitespace-nowrap">
                              {activeAccount.permissions.canAssignReviewers ? (
                                <div className="inline-flex items-center justify-end gap-1.5">
                                  <button
                                    type="button"
                                    disabled={alreadyAssigned || lockedByStep || coi.level === 'HARD' || busyAction !== null}
                                    onClick={() => {
                                      if (coi.level === 'HIGH') {
                                        setPendingCoiReviewer({
                                          rev,
                                          warning: coi.text || 'Cảnh báo xung đột lợi ích cùng đơn vị.',
                                        });
                                        return;
                                      }
                                      void runBusy(`rev-${rev.id}`, () =>
                                        onAssignReviewer(selectedMs.id, rev.id, false),
                                      );
                                    }}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap"
                                  >
                                    <UserPlus className="w-3 h-3" />
                                    <span>
                                      {busyAction === `rev-${rev.id}`
                                        ? 'Đang mời...'
                                        : alreadyAssigned
                                          ? 'Đã mời'
                                          : lockedByStep
                                            ? 'Đã khóa (B10+)'
                                            : coi.level === 'HARD'
                                              ? 'Bị chặn COI'
                                              : coi.level === 'HIGH'
                                                ? 'Cảnh báo COI...'
                                                : 'Mời phản biện'}
                                    </span>
                                  </button>
                                  {onDeleteReviewer && (
                                    <button
                                      type="button"
                                      disabled={rev.activeReviews > 0 || alreadyAssigned || busyAction !== null}
                                      onClick={() =>
                                        void runBusy(`del-rev-${rev.id}`, () => onDeleteReviewer(rev.id))
                                      }
                                      title={
                                        rev.activeReviews > 0 || alreadyAssigned
                                          ? 'Không thể xóa chuyên gia đang được phân công phản biện'
                                          : 'Xóa chuyên gia khỏi CSDL'
                                      }
                                      className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-md hover:bg-red-100 disabled:opacity-40 whitespace-nowrap"
                                    >
                                      <Trash2 className="w-3 h-3" />
                                      <span>{busyAction === `del-rev-${rev.id}` ? 'Đang xóa...' : 'Xóa'}</span>
                                    </button>
                                  )}
                                </div>
                              ) : (
                                <span className="text-slate-500">
                                  {alreadyAssigned ? 'Đã phân công' : 'Chỉ xem'}
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {pendingCoiReviewer && (
                  <div className="p-3.5 rounded-lg bg-amber-50 border border-amber-300 space-y-2.5 text-xs">
                    <div className="flex items-start gap-2 text-amber-900">
                      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
                      <div>
                        <div className="font-semibold">
                          Xác nhận ngoại lệ Xung đột lợi ích (COI) — {pendingCoiReviewer.rev.name}
                        </div>
                        <p className="mt-0.5 text-amber-800">
                          {pendingCoiReviewer.warning}. Theo quy trình phản biện kín, bạn phải xác nhận tường minh lý do ngoại lệ trước khi hệ thống ghi nhận phân công.
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setPendingCoiReviewer(null)}
                        className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50"
                      >
                        Hủy
                      </button>
                      <button
                        type="button"
                        disabled={busyAction !== null}
                        onClick={() => {
                          const targetRev = pendingCoiReviewer.rev;
                          setPendingCoiReviewer(null);
                          void runBusy(`rev-${targetRev.id}`, () =>
                            onAssignReviewer(selectedMs.id, targetRev.id, true),
                          );
                        }}
                        className="px-3 py-1.5 text-xs font-semibold text-white bg-amber-700 rounded-md hover:bg-amber-800 disabled:opacity-60"
                      >
                        Xác nhận ngoại lệ COI &amp; Mời phản biện
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <div className="space-y-2.5 pt-2 border-t border-slate-100">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs font-semibold text-slate-800">
                    Nội dung Bản thảo đầu vào cho AI Sơ loại &amp; Gợi ý Phản biện (Prompt 2.2 · PiiGuard)
                  </label>
                  <label className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-md hover:bg-slate-100 cursor-pointer">
                    <FileUp className="w-3.5 h-3.5" />
                    <span>{isUploading ? 'Đang trích xuất...' : 'Tải .docx / .pdf / .txt'}</span>
                    <input
                      type="file"
                      accept=".docx,.pdf,.txt,.md"
                      onChange={(e) => void handleFileUpload(e)}
                      className="sr-only"
                    />
                  </label>
                </div>
                {canEditManuscript && (
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Tiêu đề tiếng Anh (Title EN — bổ sung khi thiếu Abstract/Title EN)
                    </label>
                    <input
                      type="text"
                      value={editTitleEn}
                      onChange={(e) => setEditTitleEn(e.target.value)}
                      placeholder="Nhập tiêu đề tiếng Anh chuẩn hóa..."
                      className="w-full px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-[#1E3A8A] focus:bg-white"
                    />
                  </div>
                )}
                <textarea
                  rows={6}
                  value={manuscriptInput}
                  onChange={(e) => setManuscriptInput(e.target.value)}
                  className="w-full p-3 text-xs font-mono leading-relaxed text-slate-800 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-[#1E3A8A] focus:bg-white"
                />
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs text-slate-500">
                    Máy chủ tự đối chiếu CSDL chuyên gia &amp; COI trước khi gửi bản thảo đã che PII tới AI.
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    {canEditManuscript &&
                      selectedMs.lifecycleStatus !== 'REJECTED' &&
                      selectedMs.lifecycleStatus !== 'WITHDRAWN' && (
                      <button
                        type="button"
                        onClick={() => void handleSaveManuscript()}
                        disabled={
                          savingMs ||
                          (manuscriptInput.trim() === selectedMs.rawManuscriptText.trim() &&
                            editTitleEn.trim() === (selectedMs.titleEn || '').trim())
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap"
                      >
                        <Save className="w-3.5 h-3.5" />
                        <span>{savingMs ? 'Đang lưu...' : 'Lưu chỉnh sửa bản thảo'}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => void handleRunAITriage()}
                      disabled={isAnalyzing || !manuscriptInput.trim()}
                      className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#1E3A8A] rounded-lg hover:bg-[#172D6B] disabled:opacity-60 transition-colors whitespace-nowrap"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>{isAnalyzing ? 'Đang sơ loại bản thảo...' : 'Sơ loại & Gợi ý Phản biện AI (Prompt 2.2)'}</span>
                    </button>
                  </div>
                </div>
              </div>

              <AttachmentListPanel
                entityType="MANUSCRIPT"
                entityId={selectedMs.id}
                canUpload={
                  canEditManuscript &&
                  selectedMs.step < 12 &&
                  selectedMs.lifecycleStatus !== 'REJECTED' &&
                  selectedMs.lifecycleStatus !== 'WITHDRAWN'
                }
                canDelete={
                  canEditManuscript &&
                  selectedMs.step < 12 &&
                  selectedMs.lifecycleStatus !== 'REJECTED' &&
                  selectedMs.lifecycleStatus !== 'WITHDRAWN'
                }
              />

              {selectedMs.lifecycleStatus !== 'REJECTED' &&
                selectedMs.lifecycleStatus !== 'WITHDRAWN' &&
                selectedMs.step < 12 &&
                ((onRejectManuscript && (activeAccount.permissions.canRejectManuscript || activeAccount.permissions.canManageJournalSteps)) ||
                  (onWithdrawManuscript &&
                    (activeAccount.role === 'journal_manager' ||
                      activeAccount.role === 'executive_board' ||
                      (activeAccount.role === 'pi' &&
                        selectedMs.ownerUsername === activeAccount.username &&
                        selectedMs.step < 10)))) && (
                  <div className="pt-3 border-t border-slate-200 space-y-2">
                    <div className="flex flex-wrap items-center justify-end gap-2">
                      {onWithdrawManuscript &&
                        (activeAccount.role === 'journal_manager' ||
                          activeAccount.role === 'executive_board' ||
                          (activeAccount.role === 'pi' &&
                            selectedMs.ownerUsername === activeAccount.username &&
                            selectedMs.step < 10)) && (
                          <button
                            type="button"
                            disabled={busyAction !== null}
                            onClick={() => {
                              setCloseMode(closeMode === 'withdraw' ? null : 'withdraw');
                              setCloseReason('');
                            }}
                            className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-300 rounded-lg hover:bg-slate-100"
                          >
                            Rút bản thảo bài báo
                          </button>
                        )}
                      {onRejectManuscript &&
                        (activeAccount.permissions.canRejectManuscript || activeAccount.permissions.canManageJournalSteps) && (
                          <button
                            type="button"
                            disabled={busyAction !== null}
                            onClick={() => {
                              setCloseMode(closeMode === 'reject' ? null : 'reject');
                              setCloseReason('');
                            }}
                            className="px-3 py-1.5 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100"
                          >
                            Từ chối đăng bài
                          </button>
                        )}
                    </div>
                    {closeMode && (
                      <div className="p-3 bg-red-50/70 border border-red-200 rounded-lg space-y-2 text-xs">
                        <div className="font-semibold text-red-900">
                          {closeMode === 'reject' ? 'Xác nhận Từ chối đăng bản thảo' : 'Xác nhận Rút bản thảo'} ({selectedMs.code})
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
                              void runBusy(mode, async () => {
                                const ok =
                                  mode === 'reject'
                                    ? await onRejectManuscript!(selectedMs.id, reason)
                                    : await onWithdrawManuscript!(selectedMs.id, reason);
                                if (ok) {
                                  setCloseMode(null);
                                  setCloseReason('');
                                }
                                return ok;
                              });
                            }}
                            className="px-3 py-1 text-xs font-semibold text-white bg-red-700 rounded-md hover:bg-red-800 disabled:opacity-50"
                          >
                            {closeMode === 'reject' ? 'Xác nhận Từ chối đăng' : 'Xác nhận Rút bài'}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
            </section>

            <AIReportPanel
              title={`Kết quả Sơ loại Bản thảo AI — ${selectedMs.code}`}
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
              canConfirmProposal={activeAccount.permissions.canManageJournalSteps}
              onConfirmProposal={onConfirmProposal}
              onRejectProposal={onRejectProposal}
              onRetry={() => void handleRunAITriage()}
              emptyDescription="Nhấn 'Sơ loại & Gợi ý Phản biện AI (Prompt 2.2)' để rà soát thể thức, đối chiếu COI trên máy chủ và nhận JSON Schema."
            />
          </div>
        )}
      </div>
    </div>
  );
}
