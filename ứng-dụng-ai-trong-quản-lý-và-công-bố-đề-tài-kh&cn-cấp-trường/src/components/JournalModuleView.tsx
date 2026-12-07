import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import { Check, FileUp, Pencil, Plus, Save, Search, Trash2, X } from 'lucide-react';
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
import { RecordTimelinePanel } from './ui/RecordTimelinePanel';
import { SlideOverDrawer } from './ui/SlideOverDrawer';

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
  onUpdateManuscript: (
    id: string,
    payload: {
      titleVi?: string;
      titleEn?: string;
      authors?: string;
      affiliation?: string;
      field?: string;
      abstractVi?: string;
      similarityPercent?: number;
      rawManuscriptText?: string;
      authorRevisionResponse?: string;
    },
  ) => Promise<boolean>;
  onUpdateStep: (id: string, nextStep: JournalStepIndex) => Promise<boolean>;
  onAssignReviewer: (
    manuscriptId: string,
    reviewerId: string,
    acknowledgeWarning?: boolean,
  ) => Promise<boolean>;
  onUnassignReviewer?: (manuscriptId: string, reviewerId: string) => Promise<boolean>;
  onSaveReviewSynthesis?: (
    manuscriptId: string,
    payload: { recommendation: string; blindedSummary: string; startNextRound?: boolean },
  ) => Promise<boolean>;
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
  onConfirmProposal: (proposalId: string) => Promise<boolean>;
  onRejectProposal: (proposalId: string) => Promise<boolean>;
  onAiCompleted?: () => void;
}

type InspectorTab = 'workflow' | 'review' | 'manuscript_ai' | 'timeline';

const RECOMMENDATION_LABELS: Record<string, string> = {
  ACCEPT: 'Chấp nhận đăng',
  MINOR_REVISION: 'Chỉnh sửa nhỏ (Minor Revision)',
  MAJOR_REVISION: 'Chỉnh sửa lớn (Major Revision)',
  REJECT: 'Đề nghị từ chối đăng',
};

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
  onUnassignReviewer,
  onSaveReviewSynthesis,
  onSyncDoiToProject,
  onRejectManuscript,
  onWithdrawManuscript,
  onCreateReviewer,
  onUpdateReviewer,
  onDeleteReviewer,
  onConfirmProposal,
  onRejectProposal,
  onAiCompleted,
}: JournalModuleViewProps) {
  const canOpenDirectory = Boolean(
    activeAccount.role !== 'pi' &&
      (activeAccount.permissions.canViewReviewers ||
        activeAccount.permissions.canManageReviewers ||
        activeAccount.permissions.canAssignReviewers),
  );
  const canRunJournalAI =
    activeAccount.role === 'pi' ||
    activeAccount.role === 'journal_specialist' ||
    activeAccount.role === 'journal_manager';

  const [viewMode, setViewMode] = useState<'manuscripts' | 'reviewers'>('manuscripts');
  const [stepFilter, setStepFilter] = useState<'ALL' | 'TRIAGE' | 'REVIEW' | 'PUBLISH' | 'CLOSED'>(
    'ALL',
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<InspectorTab>('workflow');

  // Create Manuscript Drawer
  const [newDrawerOpen, setNewDrawerOpen] = useState(false);
  const [creatingMs, setCreatingMs] = useState(false);
  const [newTitleVi, setNewTitleVi] = useState('');
  const [newTitleEn, setNewTitleEn] = useState('');
  const [newAuthors, setNewAuthors] = useState(
    activeAccount.role === 'pi' ? activeAccount.fullName : '',
  );
  const [newAffiliation, setNewAffiliation] = useState(
    activeAccount.role === 'pi'
      ? `${activeAccount.unit}, Trường Đại học Trưng Vương`
      : 'Khoa Kinh tế - QTKD, Trường Đại học Trưng Vương',
  );
  const [newField, setNewField] = useState('');
  const [newRawText, setNewRawText] = useState('');

  // Reviewer Directory Drawer (Create & Edit)
  const [reviewerSearch, setReviewerSearch] = useState('');
  const [reviewerDrawerOpen, setReviewerDrawerOpen] = useState(false);
  const [editingReviewer, setEditingReviewer] = useState<ReviewerProfile | null>(null);
  const [rvName, setRvName] = useState('');
  const [rvTitle, setRvTitle] = useState('Tiến sĩ');
  const [rvAffiliation, setRvAffiliation] = useState('');
  const [rvUnit, setRvUnit] = useState('');
  const [rvInternal, setRvInternal] = useState(false);
  const [rvSpecs, setRvSpecs] = useState('');
  const [rvKeywords, setRvKeywords] = useState('');

  const filteredManuscripts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return manuscripts.filter((m) => {
      const closed = m.lifecycleStatus === 'REJECTED' || m.lifecycleStatus === 'WITHDRAWN';
      if (stepFilter === 'CLOSED' && !closed) return false;
      if (stepFilter === 'TRIAGE' && (closed || m.step > 4)) return false;
      if (stepFilter === 'REVIEW' && (closed || m.step < 5 || m.step > 9)) return false;
      if (stepFilter === 'PUBLISH' && (closed || m.step < 10)) return false;
      if (!q) return true;
      return (
        m.code.toLowerCase().includes(q) ||
        m.titleVi.toLowerCase().includes(q) ||
        m.authors.toLowerCase().includes(q) ||
        m.field.toLowerCase().includes(q) ||
        (m.doi ?? '').toLowerCase().includes(q)
      );
    });
  }, [manuscripts, stepFilter, searchQuery]);

  const selectedMs =
    filteredManuscripts.find((m) => m.id === selectedManuscriptId) ?? filteredManuscripts[0] ?? null;

  // Manuscript detail editor states
  const [manuscriptInput, setManuscriptInput] = useState('');
  const [editTitleVi, setEditTitleVi] = useState('');
  const [editTitleEn, setEditTitleEn] = useState('');
  const [editAuthors, setEditAuthors] = useState('');
  const [editAffiliation, setEditAffiliation] = useState('');
  const [editField, setEditField] = useState('');
  const [editAbstractVi, setEditAbstractVi] = useState('');
  const [similarityInput, setSimilarityInput] = useState('');
  const [savingMs, setSavingMs] = useState(false);

  // Review synthesis & author revision states
  const [synthRec, setSynthRec] = useState('MINOR_REVISION');
  const [synthSummary, setSynthSummary] = useState('');
  const [synthNextRound, setSynthNextRound] = useState(false);
  const [authorRevisionInput, setAuthorRevisionInput] = useState('');

  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [pendingCoiReviewer, setPendingCoiReviewer] = useState<{
    rev: ReviewerProfile;
    warning: string;
  } | null>(null);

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

  useEffect(() => {
    if (!canOpenDirectory && viewMode === 'reviewers') {
      setViewMode('manuscripts');
    }
  }, [canOpenDirectory, viewMode]);

  useEffect(() => {
    const msId = selectedMs?.id ?? '';
    selectedMsIdRef.current = msId;
    setPendingCoiReviewer(null);
    setCloseMode(null);
    setCloseReason('');
    abortRef.current?.abort();
    if (!selectedMs) return;

    setManuscriptInput(selectedMs.rawManuscriptText);
    setEditTitleVi(selectedMs.titleVi || '');
    setEditTitleEn(selectedMs.titleEn || '');
    setEditAuthors(selectedMs.authors || '');
    setEditAffiliation(selectedMs.affiliation || '');
    setEditField(selectedMs.field || '');
    setEditAbstractVi(selectedMs.abstractVi || '');
    setSimilarityInput(
      selectedMs.similarityPercent != null ? String(selectedMs.similarityPercent) : '',
    );
    setSynthRec(selectedMs.reviewRecommendation || 'MINOR_REVISION');
    setSynthSummary(selectedMs.blindedReviewSummary || '');
    setSynthNextRound(false);
    setAuthorRevisionInput(selectedMs.authorRevisionResponse || '');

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

  const filteredReviewers = useMemo(() => {
    const q = reviewerSearch.trim().toLowerCase();
    if (!q) return reviewers;
    return reviewers.filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        r.affiliation.toLowerCase().includes(q) ||
        r.unit.toLowerCase().includes(q) ||
        r.narrowSpecialties.some((s) => s.toLowerCase().includes(q)),
    );
  }, [reviewers, reviewerSearch]);

  const isClosed =
    selectedMs?.lifecycleStatus === 'REJECTED' || selectedMs?.lifecycleStatus === 'WITHDRAWN';

  const canEditManuscript =
    Boolean(selectedMs) &&
    !isClosed &&
    selectedMs!.step < 12 &&
    (Boolean(activeAccount.permissions.canEditManuscript) ||
      (activeAccount.role === 'pi' && selectedMs!.step < 10));

  const canTransitionStep = (currentStep: number, targetStep: number): boolean => {
    if (isClosed || currentStep >= 12 || targetStep >= 12) return false;
    const validJump =
      targetStep === currentStep + 1 ||
      targetStep === currentStep - 1 ||
      ((currentStep === 7 || currentStep === 9) && targetStep === 8);
    if (!validJump) return false;
    if ((currentStep === 9 && targetStep === 10) || (currentStep === 10 && targetStep === 9)) {
      return Boolean(activeAccount.permissions.canApproveJournalPublication);
    }
    return Boolean(activeAccount.permissions.canManageJournalSteps);
  };

  const lockedReviewerAssignment = Boolean(
    !selectedMs || selectedMs.step >= 10 || isClosed,
  );

  const runBusy = async (key: string, fn: () => Promise<boolean>, onSuccess?: () => void) => {
    if (busyAction) return;
    setBusyAction(key);
    try {
      const ok = await fn();
      if (ok) onSuccess?.();
    } finally {
      setBusyAction(null);
    }
  };

  const openCreateReviewerDrawer = () => {
    setEditingReviewer(null);
    setRvName('');
    setRvTitle('Tiến sĩ');
    setRvAffiliation('');
    setRvUnit('');
    setRvInternal(false);
    setRvSpecs('');
    setRvKeywords('');
    setReviewerDrawerOpen(true);
  };

  const openEditReviewerDrawer = (rev: ReviewerProfile) => {
    setEditingReviewer(rev);
    setRvName(rev.name);
    setRvTitle(rev.academicTitle);
    setRvAffiliation(rev.affiliation);
    setRvUnit(rev.unit);
    setRvInternal(rev.isInternalTVU);
    setRvSpecs(rev.narrowSpecialties.join(', '));
    setRvKeywords(rev.keywords.join(', '));
    setReviewerDrawerOpen(true);
  };

  const handleSaveReviewerSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      name: rvName.trim(),
      academicTitle: rvTitle.trim(),
      affiliation: rvAffiliation.trim(),
      internalTvu: rvInternal,
      unit: rvUnit.trim(),
      narrowSpecialties: rvSpecs
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      keywords: rvKeywords
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    };
    if (editingReviewer && onUpdateReviewer) {
      await runBusy(
        'save-rev',
        () => onUpdateReviewer(editingReviewer.id, payload),
        () => setReviewerDrawerOpen(false),
      );
    } else if (onCreateReviewer) {
      await runBusy(
        'save-rev',
        () => onCreateReviewer(payload),
        () => setReviewerDrawerOpen(false),
      );
    }
  };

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
        setManuscriptInput(extracted.text.slice(0, 120000));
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
        createProposal: activeAccount.role !== 'pi',
        signal: controller.signal,
      });
      setAiResult(res);
      onAiCompleted?.();
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      setAiError(err instanceof Error ? err.message : 'Không thể sơ loại bản thảo.');
    } finally {
      if (abortRef.current === controller) setIsAnalyzing(false);
    }
  };

  const handleSaveManuscript = async () => {
    if (!selectedMs) return;
    const payload: Parameters<JournalModuleViewProps['onUpdateManuscript']>[1] = {
      titleEn: editTitleEn.trim(),
      rawManuscriptText: manuscriptInput.trim(),
    };
    if (activeAccount.permissions.canEditManuscript) {
      if (editTitleVi.trim()) payload.titleVi = editTitleVi.trim();
      if (editAuthors.trim()) payload.authors = editAuthors.trim();
      if (editAffiliation.trim()) payload.affiliation = editAffiliation.trim();
      if (editField.trim()) payload.field = editField.trim();
      payload.abstractVi = editAbstractVi.trim();
    }
    setSavingMs(true);
    try {
      await onUpdateManuscript(selectedMs.id, payload);
    } finally {
      setSavingMs(false);
    }
  };

  const handleSaveSimilarity = async () => {
    if (!selectedMs) return;
    const parsed = Number(similarityInput);
    if (!Number.isFinite(parsed) || parsed < 0 || parsed > 100) return;
    await runBusy('similarity', () =>
      onUpdateManuscript(selectedMs.id, { similarityPercent: Math.round(parsed) }),
    );
  };

  const handleSaveSynthesis = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMs || !onSaveReviewSynthesis || synthSummary.trim().length < 5) return;
    await runBusy('synthesis', () =>
      onSaveReviewSynthesis(selectedMs.id, {
        recommendation: synthRec,
        blindedSummary: synthSummary.trim(),
        startNextRound: synthNextRound,
      }),
    );
  };

  const handleSubmitAuthorRevision = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMs || authorRevisionInput.trim().length < 5) return;
    await runBusy('author-rev', () =>
      onUpdateManuscript(selectedMs.id, {
        authorRevisionResponse: authorRevisionInput.trim(),
        rawManuscriptText: manuscriptInput.trim() || selectedMs.rawManuscriptText,
      }),
    );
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
        setNewDrawerOpen(false);
        setNewTitleVi('');
        setNewTitleEn('');
        setNewField('');
        setNewRawText('');
        setStepFilter('ALL');
        setSearchQuery('');
      }
    } finally {
      setCreatingMs(false);
    }
  };

  const findReviewerByLabel = (label: string): ReviewerProfile | undefined => {
    return reviewers.find((r) => label.toLowerCase().includes(r.name.toLowerCase()));
  };

  const doiIsPrimary = Boolean(
    selectedMs &&
      !isClosed &&
      selectedMs.step >= 10 &&
      activeAccount.permissions.canPublishAndSyncDoi,
  );

  const detailHasPrimary =
    viewMode === 'manuscripts' &&
    Boolean(
      selectedMs &&
        ((activeTab === 'workflow' &&
          !isClosed &&
          ((selectedMs.step < 12 && canTransitionStep(selectedMs.step, selectedMs.step + 1)) ||
            doiIsPrimary)) ||
          (activeTab === 'review' &&
            !isClosed &&
            ((activeAccount.role === 'pi' &&
              selectedMs.step === 8 &&
              selectedMs.ownerUsername === activeAccount.username) ||
              (activeAccount.role !== 'pi' &&
                activeAccount.permissions.canManageJournalSteps &&
                Boolean(onSaveReviewSynthesis)))) ||
          (activeTab === 'manuscript_ai' && canRunJournalAI)),
    );

  return (
    <div className="space-y-6">
      {/* View Header */}
      <div className="flex flex-wrap items-end justify-between gap-4" data-enter="">
        <div className="max-w-2xl">
          <h1 className="font-editorial text-[30px] sm:text-[34px] text-[var(--ink)]">
            Xuất bản Tạp chí
          </h1>
          <p className="text-[15px] text-[var(--muted)] mt-1">
            Quản lý quy trình xuất bản 12 bước, phản biện kín hai chiều và kiểm soát xung đột lợi ích
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {viewMode === 'reviewers' &&
            Boolean(activeAccount.permissions.canManageReviewers) &&
            onCreateReviewer && (
            <button
              type="button"
              onClick={openCreateReviewerDrawer}
              className="btn-primary"
            >
              <Plus className="w-4 h-4" />
              <span>Thêm chuyên gia phản biện</span>
            </button>
          )}
          {viewMode === 'manuscripts' && activeAccount.permissions.canSubmitManuscript && (
            <button
              type="button"
              onClick={() => setNewDrawerOpen(true)}
              className={detailHasPrimary ? 'btn-secondary' : 'btn-primary'}
            >
              <Plus className="w-4 h-4" />
              <span>
                {activeAccount.role === 'pi' ? 'Nộp bản thảo mới' : 'Tiếp nhận bản thảo mới'}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Staff View Mode Tabs */}
      {canOpenDirectory && (
        <div className="border-b border-[var(--line)] flex items-center gap-6 overflow-x-auto">
          <button
            type="button"
            onClick={() => setViewMode('manuscripts')}
            className={`tab-underline ${viewMode === 'manuscripts' ? 'tab-underline--active' : ''}`}
          >
            <span>Danh sách bản thảo</span>
            <span className="font-mono text-[13px] text-[var(--muted)] tabular-nums">
              {manuscripts.length}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('reviewers')}
            className={`tab-underline ${viewMode === 'reviewers' ? 'tab-underline--active' : ''}`}
          >
            <span>Danh mục chuyên gia</span>
            <span className="font-mono text-[13px] text-[var(--muted)] tabular-nums">
              {reviewers.length}
            </span>
          </button>
        </div>
      )}

      {/* VIEW 2: DEDICATED REVIEWER DIRECTORY */}
      {viewMode === 'reviewers' && canOpenDirectory ? (
        <section className="ledger-sheet overflow-hidden">
          <div className="p-4 border-b border-[var(--line)]">
            <div className="relative max-w-sm">
              <Search className="w-4 h-4 text-[var(--muted)] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={reviewerSearch}
                onChange={(e) => setReviewerSearch(e.target.value)}
                placeholder="Tìm tên chuyên gia, cơ quan, khoa, chuyên môn..."
                className="field-input pl-9"
              />
            </div>
          </div>

          {filteredReviewers.length === 0 ? (
            <div className="p-10 text-center text-[15px] text-[var(--muted)]">
              Không tìm thấy chuyên gia phản biện nào phù hợp.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-[14px]">
                <thead>
                  <tr className="bg-[var(--g-main)]/55 border-b border-[var(--line)] text-[13px] font-medium text-[var(--muted)]">
                    <th className="py-3 px-4 font-medium">Chuyên gia</th>
                    <th className="py-3 px-4 font-medium">Cơ quan &amp; Đơn vị</th>
                    <th className="py-3 px-4 font-medium">Chuyên môn hẹp</th>
                    <th className="py-3 px-3 font-medium text-center">Đang phản biện</th>
                    <th className="py-3 px-4 font-medium text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--line)]">
                  {filteredReviewers.map((rev) => (
                    <tr key={rev.id} className="hover:bg-[var(--g-main)]/50">
                      <td className="py-3.5 px-4">
                        <div className="font-medium text-[var(--ink)]">{rev.name}</div>
                        <div className="text-[13px] text-[var(--muted)]">{rev.academicTitle}</div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="text-[var(--ink)]">{rev.affiliation}</div>
                        <div className="text-[13px] text-[var(--muted)]">
                          {rev.unit} · {rev.isInternalTVU ? 'Nội bộ TVU' : 'Ngoài trường'}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-[13px] text-[var(--muted)]">
                        {rev.narrowSpecialties.join(', ') || '—'}
                      </td>
                      <td className="py-3.5 px-3 text-center font-mono tabular-nums font-medium text-[var(--ink)]">
                        {rev.activeReviews}
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        {activeAccount.permissions.canManageReviewers ? (
                          <div className="inline-flex items-center gap-1.5">
                            {onUpdateReviewer && (
                              <button
                                type="button"
                                onClick={() => openEditReviewerDrawer(rev)}
                                className="btn-secondary btn-sm"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                                <span>Sửa</span>
                              </button>
                            )}
                            {onDeleteReviewer && (
                              <button
                                type="button"
                                disabled={rev.activeReviews > 0 || busyAction !== null}
                                onClick={() =>
                                  void runBusy(`del-rev-${rev.id}`, () => onDeleteReviewer(rev.id))
                                }
                                title={
                                  rev.activeReviews > 0
                                    ? 'Không thể xóa chuyên gia đang được phân công phản biện'
                                    : 'Xóa chuyên gia khỏi danh mục'
                                }
                                className="btn-secondary btn-sm text-[var(--muted)] hover:text-[#9E2A2B]"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>Xóa</span>
                              </button>
                            )}
                          </div>
                        ) : (
                          <span className="text-[13px] text-[var(--muted)]">Chỉ xem</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      ) : (
        /* VIEW 1: MANUSCRIPT QUEUE + 4-TAB INSPECTOR */
        <>
          <div className="space-y-3">
            <div className="border-b border-[var(--line)] flex items-center gap-5 overflow-x-auto">
              {(
                [
                  { id: 'ALL', label: 'Tất cả', count: manuscripts.length },
                  { id: 'TRIAGE', label: 'Bước 1–4: Sơ loại & BTV' },
                  { id: 'REVIEW', label: 'Bước 5–9: Phản biện kín' },
                  { id: 'PUBLISH', label: 'Bước 10–12: Duyệt đăng & DOI' },
                  { id: 'CLOSED', label: 'Đã đóng / Từ chối' },
                ] as Array<{ id: typeof stepFilter; label: string; count?: number }>
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStepFilter(tab.id)}
                  className={`tab-underline ${stepFilter === tab.id ? 'tab-underline--active' : ''}`}
                >
                  <span>{tab.label}</span>
                  {tab.count !== undefined && (
                    <span className="font-mono text-[13px] text-[var(--muted)] tabular-nums">
                      {tab.count}
                    </span>
                  )}
                </button>
              ))}
            </div>

            <div className="relative max-w-sm">
              <Search className="w-4 h-4 text-[var(--muted)] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm mã bản thảo, tiêu đề, tác giả, lĩnh vực, DOI..."
                className="field-input pl-9"
              />
            </div>
          </div>

          <section className="ledger-sheet overflow-hidden grid grid-cols-1 xl:grid-cols-12 xl:divide-x xl:divide-[var(--line)]">
            {/* Left Queue (4 cols) */}
            <div className="xl:col-span-4 border-b xl:border-b-0 border-[var(--line)] max-h-[560px] xl:max-h-[1100px] overflow-y-auto">
              <div className="px-5 py-3.5 border-b border-[var(--line)] bg-[var(--g-main)]/55 flex items-baseline justify-between">
                <h2 className="text-[14px] font-sans font-medium text-[var(--ink)]">
                  Bản thảo đang xử lý ({filteredManuscripts.length})
                </h2>
                <span className="font-mono text-[13px] text-[var(--muted)]">12 bước</span>
              </div>

              {filteredManuscripts.length === 0 ? (
                <div className="p-8 text-center space-y-3">
                  <p className="text-[14px] text-[var(--muted)]">
                    {manuscripts.length === 0
                      ? 'Chưa có bản thảo nào trong danh sách.'
                      : 'Không có bản thảo nào khớp bộ lọc.'}
                  </p>
                  {manuscripts.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setStepFilter('ALL');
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
                  {filteredManuscripts.map((m) => {
                    const isSelected = selectedMs?.id === m.id;
                    const closed =
                      m.lifecycleStatus === 'REJECTED' || m.lifecycleStatus === 'WITHDRAWN';
                    const isStalled = m.step === 6 && m.daysInCurrentStep > 14 && !closed;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => onSelectManuscript(m.id)}
                        className={`w-full text-left px-5 py-4 block border-l-2 transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-[var(--g-main)]/85 border-l-[var(--action)]'
                            : 'border-l-transparent hover:bg-[var(--g-main)]/50'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 text-[13px]">
                          <span className="font-mono font-medium text-[var(--ink)]">{m.code}</span>
                          <span className="font-mono text-[var(--muted)] truncate tabular-nums">
                            Bước {m.step}/12 · R{m.reviewRound ?? 1}
                          </span>
                        </div>
                        <p className="text-[15px] font-medium text-[var(--ink)] mt-1 line-clamp-2 leading-snug">
                          {m.titleVi}
                        </p>
                        <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[13px] text-[var(--muted)]">
                          <span className="truncate max-w-[200px]">{m.authors}</span>
                          {isStalled && (
                            <span className="inline-flex items-center gap-1.5 text-[#9E2A2B] font-medium tabular-nums">
                              <span className="status-dot status-dot--danger" aria-hidden="true" />
                              Chờ {m.daysInCurrentStep} ngày
                            </span>
                          )}
                          {m.step === 8 && !closed && (
                            <span className="inline-flex items-center gap-1.5 text-[var(--action)] font-medium">
                              <span className="status-dot status-dot--action" aria-hidden="true" />
                              Chờ tác giả sửa
                            </span>
                          )}
                          {m.doi && (
                            <span className="font-mono text-[var(--ink)] truncate">
                              DOI: {m.doi}
                            </span>
                          )}
                          {m.lifecycleStatus === 'REJECTED' && (
                            <span className="inline-flex items-center gap-1.5 text-[#9E2A2B] font-medium">
                              <span className="status-dot status-dot--danger" aria-hidden="true" />
                              Từ chối đăng
                            </span>
                          )}
                          {m.lifecycleStatus === 'WITHDRAWN' && (
                            <span className="inline-flex items-center gap-1.5 text-[var(--muted)]">
                              <span className="status-dot status-dot--open" aria-hidden="true" />
                              Đã rút bài
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Right Pane: 4-Tab Inspector (8 cols) */}
            <div className="xl:col-span-8 min-w-0">
              {!selectedMs ? (
                <div className="p-10 text-center space-y-3">
                  <p className="text-[15px] text-[var(--muted)]">
                    Chọn một bản thảo từ hàng đợi bên trái hoặc nộp bản thảo mới.
                  </p>
                  {activeAccount.permissions.canSubmitManuscript && (
                    <button
                      type="button"
                      onClick={() => setNewDrawerOpen(true)}
                      className="btn-primary"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Nộp bản thảo mới</span>
                    </button>
                  )}
                </div>
              ) : (
                <div>
                  {/* Record Header */}
                  <div className="px-6 py-5 border-b border-[var(--line)] space-y-2.5">
                    <div className="flex flex-wrap items-center gap-2 text-[13px] text-[var(--muted)]">
                      <span className="font-mono font-medium text-[var(--ink)]">
                        {selectedMs.code}
                      </span>
                      <span>·</span>
                      <span>{selectedMs.field}</span>
                      <span>·</span>
                      <span className="font-mono tabular-nums">Nộp {selectedMs.submittedDate}</span>
                      <span>·</span>
                      <span className="font-mono text-[var(--ink)] font-medium">
                        Vòng R{selectedMs.reviewRound ?? 1}
                      </span>
                      {selectedMs.similarityPercent != null && (
                        <>
                          <span>·</span>
                          <span
                            className={`inline-flex items-center gap-1.5 font-mono tabular-nums font-medium ${
                              selectedMs.similarityPercent >= 20
                                ? 'text-[#9E2A2B]'
                                : 'text-[var(--ink)]'
                            }`}
                          >
                            <span
                              className={
                                selectedMs.similarityPercent >= 20
                                  ? 'status-dot status-dot--danger'
                                  : 'status-dot status-dot--ink'
                              }
                              aria-hidden="true"
                            />
                            Trùng lặp: {selectedMs.similarityPercent}%
                          </span>
                        </>
                      )}
                      {selectedMs.linkedProjectCode && (
                        <>
                          <span>·</span>
                          <span className="font-mono text-[var(--ink)]">
                            Đề tài {selectedMs.linkedProjectCode}
                          </span>
                        </>
                      )}
                    </div>

                    <h2 className="font-editorial text-[24px] text-[var(--ink)] leading-snug">
                      {selectedMs.titleVi}
                    </h2>
                    <p className="font-editorial italic text-[16px] text-[var(--muted)]">
                      {selectedMs.titleEn || 'Chưa có tiêu đề tiếng Anh'}
                    </p>
                    <p className="text-[14px] text-[var(--muted)]">
                      Tác giả:{' '}
                      <span className="font-medium text-[var(--ink)]">{selectedMs.authors}</span> ·{' '}
                      {selectedMs.affiliation}
                    </p>

                    {isClosed && (
                      <div className="callout-ledger callout-ledger--danger">
                        <span className="font-medium">
                          {selectedMs.lifecycleStatus === 'REJECTED'
                            ? 'Bản thảo đã bị từ chối đăng'
                            : 'Bản thảo đã rút'}
                          :
                        </span>{' '}
                        {selectedMs.closureReason || 'Không có ghi chú lý do.'}
                      </div>
                    )}
                  </div>

                  {/* Clean 4-Tab Bar */}
                  <div
                    className="px-6 border-b border-[var(--line)] flex items-center gap-6 overflow-x-auto"
                    role="tablist"
                    aria-label="Chi tiết bản thảo"
                  >
                    {(
                      [
                        { id: 'workflow', label: 'Quy trình & Xuất bản' },
                        { id: 'review', label: 'Phản biện & Chỉnh sửa' },
                        { id: 'manuscript_ai', label: 'Bản thảo & Trợ lý AI' },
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
                        </button>
                      );
                    })}
                  </div>

                  <div className="p-6 space-y-6">
                    {/* TAB 1: WORKFLOW & PUBLISH */}
                    {activeTab === 'workflow' && (
                      <>
                        <div className="space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <div>
                              <h3 className="text-[15px] font-medium text-[var(--ink)]">
                                Tiến trình 12 bước Tòa soạn
                              </h3>
                              <p className="text-[13px] text-[var(--muted)] mt-0.5">
                                Hiện tại: {JOURNAL_12_STEPS[selectedMs.step - 1]}
                              </p>
                            </div>
                            {selectedMs.step < 12 &&
                              canTransitionStep(selectedMs.step, selectedMs.step + 1) && (
                                <button
                                  type="button"
                                  disabled={busyAction !== null}
                                  onClick={() =>
                                    void runBusy('nextStep', () =>
                                      onUpdateStep(
                                        selectedMs.id,
                                        (selectedMs.step + 1) as JournalStepIndex,
                                      ),
                                    )
                                  }
                                  className={doiIsPrimary ? 'btn-secondary' : 'btn-primary'}
                                >
                                  {busyAction === 'nextStep'
                                    ? 'Đang chuyển...'
                                    : selectedMs.step === 9
                                      ? 'Duyệt đăng số (Bước 10)'
                                      : `Chuyển sang Bước ${selectedMs.step + 1}`}
                                </button>
                              )}
                          </div>

                          {/* Flat 12-Step Editorial Typographic Ledger (NO green boxes!) */}
                          <div className="border-y border-[var(--line)] py-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-2.5 text-[14px]">
                            {JOURNAL_12_STEPS.map((label, idx) => {
                              const stepNum = (idx + 1) as JournalStepIndex;
                              const active = selectedMs.step === stepNum;
                              const passed = stepNum < selectedMs.step;
                              const allowedJump = canTransitionStep(selectedMs.step, stepNum);
                              const cleanLabel = label.replace(/^\d+\.\s*/, '');
                              return (
                                <button
                                  key={label}
                                  type="button"
                                  disabled={!allowedJump || busyAction !== null}
                                  onClick={() =>
                                    allowedJump &&
                                    void runBusy(`step-${stepNum}`, () =>
                                      onUpdateStep(selectedMs.id, stepNum),
                                    )
                                  }
                                  className={`text-left py-1 inline-flex items-baseline gap-2 ${
                                    active
                                      ? 'text-[var(--ink)] font-medium'
                                      : passed
                                        ? 'text-[var(--ink)]'
                                        : 'text-[var(--muted)]'
                                  } ${
                                    allowedJump
                                      ? 'hover:text-[var(--action)] cursor-pointer'
                                      : 'cursor-default'
                                  }`}
                                >
                                  {passed ? (
                                    <Check
                                      className="w-3.5 h-3.5 text-[var(--ink)] shrink-0 self-center"
                                      aria-hidden="true"
                                    />
                                  ) : active ? (
                                    <span
                                      className="status-dot status-dot--action self-center"
                                      aria-hidden="true"
                                    />
                                  ) : (
                                    <span className="font-mono text-[13px] shrink-0 tabular-nums">
                                      {String(stepNum).padStart(2, '0')}
                                    </span>
                                  )}
                                  <span
                                    className={`truncate ${
                                      active ? 'border-b border-[var(--action)]' : ''
                                    }`}
                                  >
                                    {cleanLabel}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {/* Step 3 Similarity Percent Editor */}
                        {activeAccount.permissions.canManageJournalSteps &&
                          !isClosed &&
                          selectedMs.step < 12 && (
                            <div className="pt-2 flex flex-wrap items-end justify-between gap-3">
                              <div>
                                <h3 className="text-[15px] font-medium text-[var(--ink)]">
                                  Kết quả kiểm tra trùng lặp (Bước 3)
                                </h3>
                                <p className="text-[13px] text-[var(--muted)] mt-0.5">
                                  Ghi nhận tỷ lệ trùng lặp (%) từ phần mềm kiểm tra đạo văn (ngưỡng
                                  cảnh báo ≥ 20%).
                                </p>
                              </div>
                              <div className="flex items-center gap-2">
                                <input
                                  type="number"
                                  min={0}
                                  max={100}
                                  step="1"
                                  value={similarityInput}
                                  onChange={(e) => setSimilarityInput(e.target.value)}
                                  placeholder="12"
                                  className="field-input w-24 font-mono"
                                />
                                <span className="text-[14px] text-[var(--muted)]">%</span>
                                <button
                                  type="button"
                                  disabled={busyAction === 'similarity' || similarityInput === ''}
                                  onClick={() => void handleSaveSimilarity()}
                                  className="btn-secondary"
                                >
                                  {busyAction === 'similarity' ? 'Đang lưu...' : 'Lưu tỷ lệ'}
                                </button>
                              </div>
                            </div>
                          )}

                        {/* Chiều 2 DOI Block */}
                        {selectedMs.step >= 10 && !isClosed && (
                          <div className="pt-5 border-t border-[var(--line)] space-y-4">
                            <div className="flex flex-wrap items-baseline justify-between gap-2">
                              <h3 className="text-[15px] font-medium text-[var(--ink)]">
                                Cấp DOI, đối soát Crossref &amp; Liên thông Chiều 2
                              </h3>
                              {selectedMs.syncedToProject && (
                                <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[var(--ink)]">
                                  <span className="status-dot status-dot--ink" aria-hidden="true" />
                                  Đã đồng bộ Chiều 2
                                </span>
                              )}
                            </div>

                            {activeAccount.permissions.canPublishAndSyncDoi ? (
                              <>
                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                                  <div>
                                    <label className="field-label text-[13px]">
                                      Mã DOI xuất bản
                                    </label>
                                    <input
                                      type="text"
                                      value={doiInput}
                                      onChange={(e) => setDoiInput(e.target.value)}
                                      className="field-input font-mono"
                                    />
                                  </div>
                                  <div>
                                    <label className="field-label text-[13px]">
                                      Tập / Số xuất bản
                                    </label>
                                    <input
                                      type="text"
                                      value={volInput}
                                      onChange={(e) => setVolInput(e.target.value)}
                                      className="field-input"
                                    />
                                  </div>
                                  <div>
                                    <label className="field-label text-[13px]">Năm xuất bản</label>
                                    <input
                                      type="number"
                                      min={2000}
                                      max={2100}
                                      value={yearInput}
                                      onChange={(e) => {
                                        const parsed = Number(e.target.value);
                                        if (Number.isFinite(parsed)) setYearInput(parsed);
                                      }}
                                      className="field-input font-mono"
                                    />
                                  </div>
                                </div>

                                {doiCheck && (
                                  <div className="callout-ledger">
                                    <span className="font-medium">Đối soát Crossref:</span>{' '}
                                    {doiCheck.statusNote}
                                    {doiCheck.title && (
                                      <span className="block text-[var(--muted)] mt-0.5">
                                        {doiCheck.title} ({doiCheck.publisher})
                                      </span>
                                    )}
                                  </div>
                                )}

                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <button
                                    type="button"
                                    disabled={checkingDoi}
                                    onClick={() => void handleVerifyDoi()}
                                    className="btn-secondary"
                                  >
                                    {checkingDoi ? 'Đang kiểm Crossref...' : 'Kiểm DOI Crossref'}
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
                                          Math.max(
                                            2000,
                                            Math.min(2100, yearInput || new Date().getFullYear()),
                                          ),
                                        ),
                                      )
                                    }
                                    className="btn-primary"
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
                              <p className="text-[14px] text-[var(--muted)]">
                                {selectedMs.doi
                                  ? `Mã DOI đã cấp: ${selectedMs.doi} (${selectedMs.volumeIssue || ''}).`
                                  : 'Thẩm quyền cấp mã DOI và đồng bộ Chiều 2 thuộc về Tòa soạn Tạp chí.'}
                              </p>
                            )}
                          </div>
                        )}

                        {/* Reject / Withdraw */}
                        {!isClosed &&
                          selectedMs.step < 12 &&
                          ((onRejectManuscript && Boolean(activeAccount.permissions.canRejectManuscript)) ||
                            (onWithdrawManuscript &&
                              (activeAccount.role === 'journal_manager' ||
                                (activeAccount.role === 'pi' &&
                                  selectedMs.ownerUsername === activeAccount.username &&
                                  selectedMs.step < 10)))) && (
                            <div className="pt-4 border-t border-[var(--line)] space-y-3">
                              <div className="flex flex-wrap items-center justify-end gap-2">
                                {onWithdrawManuscript &&
                                  (activeAccount.role === 'journal_manager' ||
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
                                      className="btn-secondary btn-sm"
                                    >
                                      Rút bản thảo bài báo
                                    </button>
                                  )}
                                {onRejectManuscript &&
                                  Boolean(activeAccount.permissions.canRejectManuscript) && (
                                    <button
                                      type="button"
                                      disabled={busyAction !== null}
                                      onClick={() => {
                                        setCloseMode(closeMode === 'reject' ? null : 'reject');
                                        setCloseReason('');
                                      }}
                                      className="btn-secondary btn-sm hover:text-[#9E2A2B]"
                                    >
                                      Từ chối đăng bài
                                    </button>
                                  )}
                              </div>

                              {closeMode && (
                                <div className="callout-ledger callout-ledger--danger space-y-3">
                                  <div className="font-medium text-[var(--ink)]">
                                    {closeMode === 'reject'
                                      ? 'Xác nhận từ chối đăng bản thảo'
                                      : 'Xác nhận rút bản thảo'}{' '}
                                    ({selectedMs.code})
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
                                              ? onRejectManuscript!(selectedMs.id, reason)
                                              : onWithdrawManuscript!(selectedMs.id, reason),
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
                                        : 'Xác nhận rút bài'}
                                    </button>
                                  </div>
                                </div>
                              )}
                            </div>
                          )}
                      </>
                    )}

                    {/* TAB 2: PEER REVIEW & AUTHOR REVISION */}
                    {activeTab === 'review' && (
                      <>
                        {!activeAccount.permissions.canViewReviewers ? (
                          <div className="space-y-5">
                            <div className="callout-ledger">
                              Quy trình phản biện kín hai chiều — danh tính chuyên gia phản biện được
                              bảo mật tuyệt đối.
                            </div>

                            <div className="space-y-2.5">
                              <div className="flex flex-wrap items-baseline justify-between gap-2">
                                <h3 className="text-[15px] font-medium text-[var(--ink)]">
                                  Ý kiến phản biện ẩn danh (Vòng R{selectedMs.reviewRound ?? 1})
                                </h3>
                                {selectedMs.reviewRecommendation && (
                                  <span className="text-[13px] font-medium text-[var(--action)]">
                                    Khuyến nghị:{' '}
                                    {RECOMMENDATION_LABELS[selectedMs.reviewRecommendation] ??
                                      selectedMs.reviewRecommendation}
                                  </span>
                                )}
                              </div>
                              {selectedMs.blindedReviewSummary ? (
                                <div className="py-4 border-y border-[var(--line)] text-[15px] text-[var(--ink)] whitespace-pre-wrap leading-relaxed">
                                  {selectedMs.blindedReviewSummary}
                                </div>
                              ) : (
                                <div className="py-5 border-y border-[var(--line)] text-[14px] text-[var(--muted)]">
                                  Tòa soạn chưa công bố phiếu tổng hợp ý kiến phản biện cho vòng này.
                                </div>
                              )}
                            </div>

                            {/* Author Step-8 Revision Submission */}
                            {activeAccount.role === 'pi' &&
                              selectedMs.step === 8 &&
                              !isClosed &&
                              selectedMs.ownerUsername === activeAccount.username && (
                                <form
                                  onSubmit={(e) => void handleSubmitAuthorRevision(e)}
                                  className="pt-4 border-t border-[var(--line)] space-y-3"
                                >
                                  <div>
                                    <h3 className="text-[15px] font-medium text-[var(--ink)]">
                                      Nộp bản chỉnh sửa &amp; Giải trình phản biện (Bước 8 → Bước 9)
                                    </h3>
                                    <p className="text-[14px] text-[var(--muted)] mt-0.5">
                                      Gửi bảng giải trình từng điểm chỉnh sửa theo ý kiến phản biện.
                                      Bản thảo sẽ tự động chuyển sang Bước 9 (Thẩm định sau sửa).
                                    </p>
                                  </div>
                                  <textarea
                                    rows={5}
                                    required
                                    minLength={5}
                                    value={authorRevisionInput}
                                    onChange={(e) => setAuthorRevisionInput(e.target.value)}
                                    placeholder="Trình bày cụ thể các điểm đã chỉnh sửa, bổ sung theo từng góp ý của phản biện..."
                                    className="field-input"
                                  />
                                  <div className="flex justify-end">
                                    <button
                                      type="submit"
                                      disabled={
                                        busyAction === 'author-rev' ||
                                        authorRevisionInput.trim().length < 5
                                      }
                                      className="btn-primary"
                                    >
                                      <span>
                                        {busyAction === 'author-rev'
                                          ? 'Đang gửi...'
                                          : 'Gửi giải trình & chuyển thẩm định'}
                                      </span>
                                    </button>
                                  </div>
                                </form>
                              )}

                            {selectedMs.authorRevisionResponse && selectedMs.step !== 8 && (
                              <div className="pt-4 border-t border-[var(--line)] space-y-2">
                                <h4 className="text-[15px] font-medium text-[var(--ink)]">
                                  Giải trình chỉnh sửa đã gửi
                                </h4>
                                <div className="callout-ledger whitespace-pre-wrap">
                                  {selectedMs.authorRevisionResponse}
                                </div>
                              </div>
                            )}
                          </div>
                        ) : (
                          /* STAFF PEER REVIEW WORKBENCH */
                          <div className="space-y-6">
                            {/* Assigned Reviewers */}
                            <div className="space-y-2.5">
                              <div className="flex flex-wrap items-baseline justify-between gap-2">
                                <h3 className="text-[15px] font-medium text-[var(--ink)]">
                                  Chuyên gia đang được phân công ({selectedMs.assignedReviewers.length})
                                </h3>
                                {canOpenDirectory && (
                                  <button
                                    type="button"
                                    onClick={() => setViewMode('reviewers')}
                                    className="link-draw text-[13px] font-medium text-[var(--action)]"
                                  >
                                    Quản lý danh mục chuyên gia →
                                  </button>
                                )}
                              </div>

                              {selectedMs.assignedReviewers.length === 0 ? (
                                <p className="text-[14px] text-[var(--muted)]">
                                  Chưa phân công chuyên gia phản biện cho bản thảo này.
                                </p>
                              ) : (
                                <div className="flex flex-wrap gap-2">
                                  {selectedMs.assignedReviewers.map((label) => {
                                    const matched = findReviewerByLabel(label);
                                    return (
                                      <span
                                        key={label}
                                        className="inline-flex items-center gap-2 px-3 py-1.5 text-[13px] bg-[var(--g-main)] text-[var(--ink)] border border-[var(--line)] rounded-[6px]"
                                      >
                                        <span className="font-medium">{label}</span>
                                        {activeAccount.permissions.canAssignReviewers &&
                                          onUnassignReviewer &&
                                          matched &&
                                          !lockedReviewerAssignment && (
                                            <button
                                              type="button"
                                              disabled={busyAction !== null}
                                              onClick={() =>
                                                void runBusy(`unassign-${matched.id}`, () =>
                                                  onUnassignReviewer(selectedMs.id, matched.id),
                                                )
                                              }
                                              title="Gỡ phân công chuyên gia khỏi bản thảo này"
                                              className="inline-flex items-center gap-0.5 text-[13px] text-[var(--muted)] hover:text-[#9E2A2B] disabled:opacity-40 cursor-pointer"
                                            >
                                              <X className="w-3.5 h-3.5" />
                                              <span>Gỡ</span>
                                            </button>
                                          )}
                                      </span>
                                    );
                                  })}
                                </div>
                              )}
                            </div>

                            {/* Flat COI Assignment Table */}
                            <div className="space-y-2.5">
                              <h3 className="text-[15px] font-medium text-[var(--ink)]">
                                Mời phản biện &amp; Kiểm tra xung đột lợi ích (COI)
                              </h3>
                              <div className="border-y border-[var(--line)] overflow-x-auto">
                                <table className="w-full text-left border-collapse text-[14px]">
                                  <thead>
                                    <tr className="border-b border-[var(--line)] text-[13px] font-medium text-[var(--muted)]">
                                      <th className="py-2.5 pr-3 font-medium">Chuyên gia / Đơn vị</th>
                                      <th className="py-2.5 px-3 font-medium">Chuyên môn hẹp</th>
                                      <th className="py-2.5 px-3 font-medium">Kiểm tra COI</th>
                                      <th className="py-2.5 pl-3 font-medium text-right">
                                        Phân công
                                      </th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-[var(--line)]">
                                    {reviewers.map((rev) => {
                                      const coi = checkConflictOfInterest(selectedMs, rev);
                                      const alreadyAssigned = isReviewerAlreadyAssigned(
                                        selectedMs.assignedReviewers,
                                        rev,
                                      );
                                      return (
                                        <tr key={rev.id} className="hover:bg-[var(--g-main)]/40">
                                          <td className="py-3 pr-3">
                                            <div className="font-medium text-[var(--ink)]">
                                              {rev.name}
                                            </div>
                                            <div className="text-[13px] text-[var(--muted)]">
                                              {rev.affiliation}
                                            </div>
                                          </td>
                                          <td className="py-3 px-3 text-[13px] text-[var(--muted)]">
                                            {rev.narrowSpecialties.slice(0, 2).join(', ') || '—'}
                                          </td>
                                          <td className="py-3 px-3">
                                            {coi.text ? (
                                              <span
                                                className={`inline-flex items-center gap-1.5 text-[13px] font-medium ${
                                                  coi.level === 'HARD'
                                                    ? 'text-[#9E2A2B]'
                                                    : 'text-[var(--ink)]'
                                                }`}
                                              >
                                                <span
                                                  className={
                                                    coi.level === 'HARD'
                                                      ? 'status-dot status-dot--danger'
                                                      : 'status-dot status-dot--open'
                                                  }
                                                  aria-hidden="true"
                                                />
                                                <span>{coi.text}</span>
                                              </span>
                                            ) : (
                                              <span className="inline-flex items-center gap-1.5 text-[13px] text-[var(--ink)]">
                                                <span
                                                  className="status-dot status-dot--ink"
                                                  aria-hidden="true"
                                                />
                                                Độc lập (Hợp lệ)
                                              </span>
                                            )}
                                          </td>
                                          <td className="py-3 pl-3 text-right whitespace-nowrap">
                                            {activeAccount.permissions.canAssignReviewers ? (
                                              <button
                                                type="button"
                                                disabled={
                                                  alreadyAssigned ||
                                                  lockedReviewerAssignment ||
                                                  coi.level === 'HARD' ||
                                                  busyAction !== null
                                                }
                                                onClick={() => {
                                                  if (coi.level === 'HIGH') {
                                                    setPendingCoiReviewer({
                                                      rev,
                                                      warning:
                                                        coi.text ||
                                                        'Cảnh báo xung đột lợi ích cùng đơn vị.',
                                                    });
                                                    return;
                                                  }
                                                  void runBusy(`rev-${rev.id}`, () =>
                                                    onAssignReviewer(selectedMs.id, rev.id, false),
                                                  );
                                                }}
                                                className="btn-secondary btn-sm"
                                              >
                                                {busyAction === `rev-${rev.id}`
                                                  ? 'Đang mời...'
                                                  : alreadyAssigned
                                                    ? 'Đã mời'
                                                    : lockedReviewerAssignment
                                                      ? 'Đã khóa'
                                                      : coi.level === 'HARD'
                                                        ? 'Bị chặn COI'
                                                        : coi.level === 'HIGH'
                                                          ? 'Cảnh báo COI...'
                                                          : 'Mời phản biện'}
                                              </button>
                                            ) : (
                                              <span className="text-[13px] text-[var(--muted)]">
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
                                <div className="callout-ledger callout-ledger--action space-y-3">
                                  <div>
                                    <div className="font-medium text-[var(--ink)]">
                                      Xác nhận ngoại lệ COI — {pendingCoiReviewer.rev.name}
                                    </div>
                                    <p className="text-[14px] text-[var(--muted)] mt-0.5">
                                      {pendingCoiReviewer.warning}. Xác nhận rõ lý do ngoại lệ trước
                                      khi hệ thống ghi nhận phân công.
                                    </p>
                                  </div>
                                  <div className="flex items-center justify-end gap-2">
                                    <button
                                      type="button"
                                      onClick={() => setPendingCoiReviewer(null)}
                                      className="btn-secondary btn-sm"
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
                                      className="btn-secondary btn-sm border-[var(--ink)]/50"
                                    >
                                      Xác nhận ngoại lệ &amp; Mời phản biện
                                    </button>
                                  </div>
                                </div>
                              )}
                            </div>

                            {/* Blinded Review Synthesis Form (R1/R2) */}
                            {activeAccount.permissions.canManageJournalSteps &&
                              onSaveReviewSynthesis &&
                              !isClosed && (
                                <form
                                  onSubmit={(e) => void handleSaveSynthesis(e)}
                                  className="pt-5 border-t border-[var(--line)] space-y-3.5"
                                >
                                  <div>
                                    <h3 className="text-[15px] font-medium text-[var(--ink)]">
                                      Phiếu tổng hợp phản biện ẩn danh (Vòng R
                                      {selectedMs.reviewRound ?? 1})
                                    </h3>
                                    <p className="text-[13px] text-[var(--muted)] mt-0.5">
                                      Tên chuyên gia phản biện tự động được ẩn danh thành [Phản biện
                                      ẩn danh] trước khi hiển thị cho tác giả.
                                    </p>
                                  </div>

                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                                    <div>
                                      <label className="field-label text-[13px]">
                                        Khuyến nghị biên tập
                                      </label>
                                      <select
                                        value={synthRec}
                                        onChange={(e) => setSynthRec(e.target.value)}
                                        className="field-input"
                                      >
                                        <option value="ACCEPT">Chấp nhận đăng</option>
                                        <option value="MINOR_REVISION">
                                          Chỉnh sửa nhỏ (Minor Revision)
                                        </option>
                                        <option value="MAJOR_REVISION">
                                          Chỉnh sửa lớn (Major Revision)
                                        </option>
                                        <option value="REJECT">Đề nghị từ chối đăng</option>
                                      </select>
                                    </div>
                                    <div className="flex items-end pb-2">
                                      <label className="inline-flex items-center gap-2 text-[14px] text-[var(--ink)] cursor-pointer">
                                        <input
                                          type="checkbox"
                                          checked={synthNextRound}
                                          onChange={(e) => setSynthNextRound(e.target.checked)}
                                        />
                                        <span>
                                          Mở vòng phản biện tiếp theo (Vòng R
                                          {(selectedMs.reviewRound ?? 1) + 1})
                                        </span>
                                      </label>
                                    </div>
                                  </div>

                                  <div>
                                    <label className="field-label text-[13px]">
                                      Nội dung tổng hợp gửi tác giả (tối thiểu 5 ký tự)
                                    </label>
                                    <textarea
                                      rows={4}
                                      required
                                      minLength={5}
                                      value={synthSummary}
                                      onChange={(e) => setSynthSummary(e.target.value)}
                                      placeholder="Tổng hợp các nhận xét chuyên môn và yêu cầu chỉnh sửa..."
                                      className="field-input"
                                    />
                                  </div>

                                  <div className="flex justify-end">
                                    <button
                                      type="submit"
                                      disabled={
                                        busyAction === 'synthesis' ||
                                        synthSummary.trim().length < 5
                                      }
                                      className="btn-primary"
                                    >
                                      {busyAction === 'synthesis'
                                        ? 'Đang lưu...'
                                        : 'Lưu phiếu tổng hợp phản biện'}
                                    </button>
                                  </div>
                                </form>
                              )}

                            {/* Author Revision Response (Visible to Staff) */}
                            {selectedMs.authorRevisionResponse && (
                              <div className="pt-4 border-t border-[var(--line)] space-y-2">
                                <h3 className="text-[15px] font-medium text-[var(--ink)]">
                                  Giải trình chỉnh sửa của tác giả
                                </h3>
                                <div className="callout-ledger callout-ledger--action whitespace-pre-wrap">
                                  {selectedMs.authorRevisionResponse}
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </>
                    )}

                    {/* TAB 3: MANUSCRIPT & AI */}
                    {activeTab === 'manuscript_ai' && (
                      <div className="space-y-5">
                        {canEditManuscript && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pb-5 border-b border-[var(--line)]">
                            {activeAccount.permissions.canManageJournalSteps && (
                              <>
                                <div className="sm:col-span-2">
                                  <label className="field-label">Tiêu đề tiếng Việt</label>
                                  <input
                                    type="text"
                                    value={editTitleVi}
                                    onChange={(e) => setEditTitleVi(e.target.value)}
                                    className="field-input"
                                  />
                                </div>
                                <div>
                                  <label className="field-label">Nhóm tác giả</label>
                                  <input
                                    type="text"
                                    value={editAuthors}
                                    onChange={(e) => setEditAuthors(e.target.value)}
                                    className="field-input"
                                  />
                                </div>
                                <div>
                                  <label className="field-label">Lĩnh vực chuyên môn</label>
                                  <input
                                    type="text"
                                    value={editField}
                                    onChange={(e) => setEditField(e.target.value)}
                                    className="field-input"
                                  />
                                </div>
                                <div className="sm:col-span-2">
                                  <label className="field-label">Đơn vị công tác</label>
                                  <input
                                    type="text"
                                    value={editAffiliation}
                                    onChange={(e) => setEditAffiliation(e.target.value)}
                                    className="field-input"
                                  />
                                </div>
                              </>
                            )}
                            <div className="sm:col-span-2">
                              <label className="field-label">Tiêu đề tiếng Anh (Title EN)</label>
                              <input
                                type="text"
                                value={editTitleEn}
                                onChange={(e) => setEditTitleEn(e.target.value)}
                                placeholder="Nhập tiêu đề tiếng Anh chuẩn hóa..."
                                className="field-input"
                              />
                            </div>
                          </div>
                        )}

                        <div className="space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <label className="text-[15px] font-medium text-[var(--ink)]">
                              Nội dung bản thảo (dùng cho AI sơ loại &amp; gợi ý phản biện)
                            </label>
                            <div className="flex items-center gap-3">
                              <span className="text-[13px] font-mono tabular-nums text-[var(--muted)]">
                                {manuscriptInput.length.toLocaleString('vi-VN')} / 120.000 ký tự
                              </span>
                              {canEditManuscript && (
                                <label className="btn-secondary btn-sm">
                                  <FileUp className="w-3.5 h-3.5" />
                                  <span>
                                    {isUploading ? 'Đang trích xuất...' : 'Trích xuất .docx / .pdf'}
                                  </span>
                                  <input
                                    type="file"
                                    accept=".docx,.pdf,.txt,.md"
                                    onChange={(e) => void handleFileUpload(e)}
                                    className="sr-only"
                                  />
                                </label>
                              )}
                            </div>
                          </div>

                          <textarea
                            rows={8}
                            maxLength={120000}
                            readOnly={!canEditManuscript}
                            value={manuscriptInput}
                            onChange={(e) => setManuscriptInput(e.target.value)}
                            className="field-input font-mono text-[13px] leading-relaxed bg-[var(--g-main)]/60 focus:bg-white"
                          />

                          <div className="flex flex-wrap items-center justify-end gap-2">
                            {canEditManuscript && (
                              <button
                                type="button"
                                onClick={() => void handleSaveManuscript()}
                                disabled={savingMs}
                                className="btn-secondary"
                              >
                                <Save className="w-4 h-4" />
                                <span>{savingMs ? 'Đang lưu...' : 'Lưu chỉnh sửa'}</span>
                              </button>
                            )}
                            {canRunJournalAI && (
                              <button
                                type="button"
                                onClick={() => void handleRunAITriage()}
                                disabled={isAnalyzing || !manuscriptInput.trim()}
                                className="btn-primary"
                              >
                                <span>
                                  {isAnalyzing
                                    ? 'Đang sơ loại bản thảo...'
                                    : 'Sơ loại & gợi ý phản biện AI'}
                                </span>
                              </button>
                            )}
                          </div>
                        </div>

                        <AttachmentListPanel
                          entityType="MANUSCRIPT"
                          entityId={selectedMs.id}
                          canUpload={canEditManuscript}
                          canDelete={canEditManuscript}
                        />

                        <AIReportPanel
                          title={`Kết quả sơ loại bản thảo AI — ${selectedMs.code}`}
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
                            activeAccount.permissions.canConfirmProposalJournal ??
                              activeAccount.permissions.canPublishAndSyncDoi,
                          )}
                          onConfirmProposal={onConfirmProposal}
                          onRejectProposal={onRejectProposal}
                          onRetry={canRunJournalAI ? () => void handleRunAITriage() : undefined}
                          emptyDescription="Chưa có báo cáo sơ loại AI cho bản thảo này. Chọn Sơ loại & gợi ý phản biện AI ở trên để phân tích."
                        />
                      </div>
                    )}

                    {/* TAB 4: TIMELINE */}
                    {activeTab === 'timeline' && (
                      <RecordTimelinePanel
                        entityType="MANUSCRIPT"
                        entityId={selectedMs.id}
                        refreshKey={`${selectedMs.step}-${selectedMs.reviewRound ?? 1}-${selectedMs.assignedReviewers.length}-${selectedMs.doi ?? ''}`}
                      />
                    )}
                  </div>
                </div>
              )}
            </div>
          </section>
        </>
      )}

      {/* New Manuscript Slide-Over Drawer */}
      <SlideOverDrawer
        open={newDrawerOpen}
        onClose={() => setNewDrawerOpen(false)}
        title={activeAccount.role === 'pi' ? 'Nộp bản thảo bài báo mới' : 'Tiếp nhận bản thảo mới'}
        subtitle="Bản thảo sẽ được khởi tạo ở Bước 1 — Tiếp nhận bản thảo trong quy trình 12 bước."
      >
        <form onSubmit={(e) => void handleCreateSubmit(e)} className="space-y-4">
          <div>
            <label className="field-label">Tiêu đề tiếng Việt *</label>
            <input
              type="text"
              required
              value={newTitleVi}
              onChange={(e) => setNewTitleVi(e.target.value)}
              className="field-input"
            />
          </div>
          <div>
            <label className="field-label">Tiêu đề tiếng Anh</label>
            <input
              type="text"
              value={newTitleEn}
              onChange={(e) => setNewTitleEn(e.target.value)}
              className="field-input"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="field-label">Tác giả *</label>
              <input
                type="text"
                required
                value={newAuthors}
                onChange={(e) => setNewAuthors(e.target.value)}
                placeholder="ThS. Trần Văn Minh, TS. Lê Thị Hoa"
                className="field-input"
              />
            </div>
            <div>
              <label className="field-label">Lĩnh vực chuyên môn</label>
              <input
                type="text"
                value={newField}
                onChange={(e) => setNewField(e.target.value)}
                className="field-input"
              />
            </div>
          </div>
          <div>
            <label className="field-label">Đơn vị công tác *</label>
            <input
              type="text"
              required
              value={newAffiliation}
              onChange={(e) => setNewAffiliation(e.target.value)}
              className="field-input"
            />
          </div>
          <div>
            <label className="field-label">Nội dung bản thảo (tùy chọn)</label>
            <textarea
              rows={5}
              maxLength={120000}
              value={newRawText}
              onChange={(e) => setNewRawText(e.target.value)}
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
            <button type="submit" disabled={creatingMs} className="btn-primary">
              {creatingMs ? 'Đang lưu...' : 'Lưu bản thảo'}
            </button>
          </div>
        </form>
      </SlideOverDrawer>

      {/* Create / Edit Reviewer Slide-Over Drawer */}
      <SlideOverDrawer
        open={reviewerDrawerOpen}
        onClose={() => setReviewerDrawerOpen(false)}
        title={editingReviewer ? 'Cập nhật hồ sơ chuyên gia' : 'Thêm chuyên gia phản biện'}
        subtitle="Nguồn dữ liệu chuẩn để Tòa soạn kiểm tra xung đột lợi ích (COI) và mời phản biện."
      >
        <form onSubmit={(e) => void handleSaveReviewerSubmit(e)} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="field-label">Họ tên chuyên gia *</label>
              <input
                type="text"
                required
                value={rvName}
                onChange={(e) => setRvName(e.target.value)}
                placeholder="PGS.TS. Nguyễn Minh Anh"
                className="field-input"
              />
            </div>
            <div>
              <label className="field-label">Học hàm / Học vị *</label>
              <input
                type="text"
                required
                value={rvTitle}
                onChange={(e) => setRvTitle(e.target.value)}
                className="field-input"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="field-label">Cơ quan công tác *</label>
              <input
                type="text"
                required
                value={rvAffiliation}
                onChange={(e) => setRvAffiliation(e.target.value)}
                className="field-input"
              />
            </div>
            <div>
              <label className="field-label">Đơn vị / Khoa *</label>
              <input
                type="text"
                required
                value={rvUnit}
                onChange={(e) => setRvUnit(e.target.value)}
                className="field-input"
              />
            </div>
          </div>

          <div>
            <label className="field-label">Chuyên môn hẹp (cách nhau dấu phẩy)</label>
            <input
              type="text"
              value={rvSpecs}
              onChange={(e) => setRvSpecs(e.target.value)}
              placeholder="Trí tuệ nhân tạo, Luật kinh tế"
              className="field-input"
            />
          </div>

          <div>
            <label className="field-label">Từ khóa chuyên môn (cách nhau dấu phẩy)</label>
            <input
              type="text"
              value={rvKeywords}
              onChange={(e) => setRvKeywords(e.target.value)}
              placeholder="LLM, Giáo dục số"
              className="field-input"
            />
          </div>

          <label className="flex items-center gap-2 text-[14px] text-[var(--ink)] cursor-pointer">
            <input
              type="checkbox"
              checked={rvInternal}
              onChange={(e) => setRvInternal(e.target.checked)}
            />
            <span>Cán bộ nội bộ Trường Đại học Trưng Vương</span>
          </label>

          <div className="flex justify-end gap-2 pt-3 border-t border-[var(--line)]">
            <button
              type="button"
              onClick={() => setReviewerDrawerOpen(false)}
              className="btn-secondary"
            >
              Hủy
            </button>
            <button type="submit" disabled={busyAction === 'save-rev'} className="btn-primary">
              {busyAction === 'save-rev'
                ? 'Đang lưu...'
                : editingReviewer
                  ? 'Lưu thay đổi'
                  : 'Thêm chuyên gia'}
            </button>
          </div>
        </form>
      </SlideOverDrawer>
    </div>
  );
}
