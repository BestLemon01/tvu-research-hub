import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { Download, Paperclip, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import type {
  ProductCategoryQD287,
  ResearchOutputRecord,
  SimulatedAccount,
} from '../types/academic';
import { calculateQD287Hours, QD287_BASE_HOURS } from '../utils/qd287Calculator';
import { getLatestAIAnalysis, runAIAnalysis, type AIAnalyzeResponse } from '../services/aiClient';
import { apiClient } from '../services/apiClient';
import { AIReportPanel } from './AIReportPanel';
import { AttachmentListPanel } from './AttachmentListPanel';
import { SlideOverDrawer } from './ui/SlideOverDrawer';

interface QD287HemisViewProps {
  activeAccount: SimulatedAccount;
  outputs: ResearchOutputRecord[];
  onAddOutput: (payload: {
    lecturerName: string;
    lecturerCode: string;
    unit: string;
    title: string;
    category: string;
    totalAuthors: number;
    role: string;
    year: number;
    evidenceCode: string;
  }) => Promise<boolean>;
  onUpdateOutput?: (
    id: string,
    payload: {
      title?: string;
      category?: string;
      totalAuthors?: number;
      role?: string;
      year?: number;
      evidenceCode?: string;
    },
  ) => Promise<boolean>;
  onApproveOutput: (id: string) => Promise<boolean>;
  onRejectOutput?: (id: string, reason: string) => Promise<boolean>;
  onDeleteOutput?: (id: string) => Promise<boolean>;
  onAiCompleted?: () => void;
}

const CATEGORIES = Object.keys(QD287_BASE_HOURS) as ProductCategoryQD287[];
const ANNUAL_QUOTA_HOURS = 120;

export function QD287HemisView({
  activeAccount,
  outputs,
  onAddOutput,
  onUpdateOutput,
  onApproveOutput,
  onRejectOutput,
  onDeleteOutput,
  onAiCompleted,
}: QD287HemisViewProps) {
  const [hemisTab, setHemisTab] = useState<'BBKH' | 'NV'>('BBKH');
  const [yearFilter, setYearFilter] = useState<string>('ALL');
  const [unitFilter, setUnitFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<
    'ALL' | 'Đã thẩm định' | 'Chờ thẩm định' | 'Yêu cầu bổ sung'
  >('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Slide-over drawer for Create & Edit
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingOutput, setEditingOutput] = useState<ResearchOutputRecord | null>(null);
  const [lecturerName, setLecturerName] = useState(activeAccount.fullName);
  const [lecturerCode, setLecturerCode] = useState(activeAccount.lecturerCode || '');
  const [unit, setUnit] = useState(activeAccount.unit);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ProductCategoryQD287>(
    'Bài báo Tạp chí KH ĐH Trưng Vương',
  );
  const [totalAuthorsInput, setTotalAuthorsInput] = useState('2');
  const [role, setRole] = useState<ResearchOutputRecord['role']>('Tác giả chính / Chủ nhiệm');
  const [year, setYear] = useState<number>(new Date().getFullYear());
  const [evidenceCode, setEvidenceCode] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Row actions
  const [busyId, setBusyId] = useState<string | null>(null);
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [expandedOutputId, setExpandedOutputId] = useState<string | null>(null);

  const [rawInput, setRawInput] = useState('');
  const [aiResult, setAiResult] = useState<AIAnalyzeResponse | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [exportErr, setExportErr] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const parsedAuthors = Math.max(1, Math.min(50, Math.floor(Number(totalAuthorsInput) || 1)));
  const previewHours = calculateQD287Hours(category, parsedAuthors, role);

  useEffect(() => {
    abortRef.current?.abort();
    setAiResult(null);
    setAiError(null);
    if (
      activeAccount.role === 'journal_manager' ||
      activeAccount.role === 'journal_specialist' ||
      activeAccount.role === 'system_admin'
    ) {
      return () => abortRef.current?.abort();
    }
    const controller = new AbortController();
    abortRef.current = controller;
    void getLatestAIAnalysis('qd287_hemis', undefined, controller.signal)
      .then((latest) => {
        if (latest && !controller.signal.aborted) setAiResult(latest);
      })
      .catch(() => {});
    return () => controller.abort();
  }, [activeAccount.username, activeAccount.role]);

  const availableYears = useMemo(() => {
    const set = new Set<number>([new Date().getFullYear()]);
    for (const o of outputs) set.add(o.year);
    return Array.from(set).sort((a, b) => b - a);
  }, [outputs]);

  const availableUnits = useMemo(() => {
    const set = new Set<string>();
    for (const o of outputs) if (o.unit) set.add(o.unit);
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'vi'));
  }, [outputs]);

  const filteredOutputs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return outputs.filter((o) => {
      if (yearFilter !== 'ALL' && String(o.year) !== yearFilter) return false;
      if (unitFilter !== 'ALL' && o.unit !== unitFilter) return false;
      if (statusFilter !== 'ALL' && o.status !== statusFilter) return false;
      if (!q) return true;
      return (
        o.title.toLowerCase().includes(q) ||
        o.lecturerName.toLowerCase().includes(q) ||
        o.lecturerCode.toLowerCase().includes(q) ||
        o.evidenceCode.toLowerCase().includes(q)
      );
    });
  }, [outputs, yearFilter, unitFilter, statusFilter, searchQuery]);

  const hemisRows = useMemo(
    () => filteredOutputs.filter((r) => r.hemisSheet === hemisTab),
    [filteredOutputs, hemisTab],
  );

  const summaryStats = useMemo(() => {
    const approvedHours = filteredOutputs
      .filter((r) => r.status === 'Đã thẩm định')
      .reduce((acc, r) => Math.round((acc + r.convertedHours) * 10) / 10, 0);
    const pendingCount = filteredOutputs.filter((r) => r.status === 'Chờ thẩm định').length;
    const needsRevisionCount = filteredOutputs.filter((r) => r.status === 'Yêu cầu bổ sung').length;
    return { approvedHours, pendingCount, needsRevisionCount };
  }, [filteredOutputs]);

  // Official lecturer totals: ONLY 'Đã thẩm định' counts toward official hours!
  const lecturerTotals = useMemo(() => {
    return filteredOutputs.reduce<
      Record<
        string,
        {
          code: string;
          name: string;
          unit: string;
          approvedCount: number;
          approvedHours: number;
          pendingHours: number;
        }
      >
    >((acc, r) => {
      const key = `${r.lecturerCode}::${r.lecturerName}`;
      if (!acc[key]) {
        acc[key] = {
          code: r.lecturerCode,
          name: r.lecturerName,
          unit: r.unit,
          approvedCount: 0,
          approvedHours: 0,
          pendingHours: 0,
        };
      }
      if (r.status === 'Đã thẩm định') {
        acc[key].approvedCount += 1;
        acc[key].approvedHours = Math.round((acc[key].approvedHours + r.convertedHours) * 10) / 10;
      } else if (r.status === 'Chờ thẩm định') {
        acc[key].pendingHours = Math.round((acc[key].pendingHours + r.convertedHours) * 10) / 10;
      }
      return acc;
    }, {});
  }, [filteredOutputs]);

  const openCreateDrawer = () => {
    setEditingOutput(null);
    setLecturerName(activeAccount.fullName);
    setLecturerCode(activeAccount.lecturerCode || '');
    setUnit(activeAccount.unit);
    setTitle('');
    setCategory('Bài báo Tạp chí KH ĐH Trưng Vương');
    setTotalAuthorsInput('2');
    setRole('Tác giả chính / Chủ nhiệm');
    setYear(new Date().getFullYear());
    setEvidenceCode('');
    setDrawerOpen(true);
  };

  const openEditDrawer = (row: ResearchOutputRecord) => {
    setEditingOutput(row);
    setLecturerName(row.lecturerName);
    setLecturerCode(row.lecturerCode);
    setUnit(row.unit);
    setTitle(row.title);
    setCategory(row.category);
    setTotalAuthorsInput(String(row.totalAuthors));
    setRole(row.role);
    setYear(row.year);
    setEvidenceCode(row.evidenceCode);
    setDrawerOpen(true);
  };

  const handleSubmitDrawer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || !title.trim()) return;
    setSubmitting(true);
    try {
      let ok = false;
      if (editingOutput && onUpdateOutput) {
        ok = await onUpdateOutput(editingOutput.id, {
          title: title.trim(),
          category,
          totalAuthors: parsedAuthors,
          role,
          year,
          evidenceCode: evidenceCode.trim() || 'Chờ bổ sung minh chứng',
        });
      } else {
        if (!lecturerName.trim() || !unit.trim()) return;
        ok = await onAddOutput({
          lecturerName: lecturerName.trim(),
          lecturerCode: lecturerCode.trim(),
          unit: unit.trim(),
          title: title.trim(),
          category,
          totalAuthors: parsedAuthors,
          role,
          year,
          evidenceCode: evidenceCode.trim() || 'Chờ bổ sung minh chứng',
        });
      }
      if (ok) {
        setDrawerOpen(false);
        setEditingOutput(null);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleApproveClick = async (id: string) => {
    if (busyId) return;
    setBusyId(id);
    try {
      await onApproveOutput(id);
    } finally {
      setBusyId(null);
    }
  };

  const handleRejectSubmit = async (id: string) => {
    if (!onRejectOutput || rejectReason.trim().length < 5 || busyId) return;
    setBusyId(id);
    try {
      const ok = await onRejectOutput(id, rejectReason.trim());
      if (ok) {
        setRejectingId(null);
        setRejectReason('');
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteClick = async (id: string) => {
    if (!onDeleteOutput || busyId) return;
    setBusyId(id);
    try {
      await onDeleteOutput(id);
    } finally {
      setBusyId(null);
    }
  };

  const handleExportCsv = async () => {
    setExportErr(null);
    try {
      const parsedYear = yearFilter !== 'ALL' ? Number(yearFilter) : undefined;
      await apiClient.downloadHemisCsv(hemisTab, parsedYear);
    } catch (err) {
      setExportErr(err instanceof Error ? err.message : 'Xuất CSV thất bại.');
    }
  };

  const handleRunAIQD287 = async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setIsAnalyzing(true);
    setAiError(null);
    try {
      const res = await runAIAnalysis('qd287_hemis', rawInput.trim(), {
        createProposal: false,
        signal: controller.signal,
      });
      setAiResult(res);
      onAiCompleted?.();
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      setAiError(err instanceof Error ? err.message : 'Không thể đối soát AI QĐ 287.');
    } finally {
      if (abortRef.current === controller) setIsAnalyzing(false);
    }
  };

  const canRunQd287AI =
    activeAccount.role === 'pi' ||
    activeAccount.role === 'research_specialist' ||
    activeAccount.role === 'research_manager';

  const canModifyRow = (row: ResearchOutputRecord): boolean => {
    if (row.status === 'Đã thẩm định') return false;
    return Boolean(activeAccount.permissions.canEditOutputQD287) || activeAccount.role === 'pi';
  };

  const quotaPct = Math.min(100, Math.round((summaryStats.approvedHours / ANNUAL_QUOTA_HOURS) * 100));

  return (
    <div className="space-y-8">
      {/* View Header — ONE primary button */}
      <div className="flex flex-wrap items-end justify-between gap-4" data-enter="">
        <div className="max-w-2xl">
          <h1 className="font-editorial text-[30px] sm:text-[34px] text-[var(--ink)]">
            Quy đổi giờ NCKH &amp; xuất HEMIS
          </h1>
          <p className="text-[15px] text-[var(--muted)] mt-1">
            Tự động quy đổi giờ nghiên cứu khoa học và xuất dữ liệu báo cáo theo chuẩn HEMIS
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {activeAccount.permissions.canExportHemis && (
            <button
              type="button"
              onClick={() => void handleExportCsv()}
              title="Chỉ xuất các bản ghi đã thẩm định đạt theo chuẩn HEMIS"
              className="btn-secondary"
            >
              <Download className="w-4 h-4" />
              <span>
                Xuất CSV {hemisTab}
                {yearFilter !== 'ALL' ? ` (${yearFilter})` : ''}
              </span>
            </button>
          )}

          {activeAccount.permissions.canAddOutputQD287 && (
            <button type="button" onClick={openCreateDrawer} className="btn-primary">
              <Plus className="w-4 h-4" />
              <span>Kê khai sản phẩm</span>
            </button>
          )}
        </div>
      </div>

      {/* Flat 3-Column Typographic Stat Ledger */}
      <section
        aria-label="Tổng hợp định mức QĐ 287"
        className="grid grid-cols-1 md:grid-cols-3 gap-4"
      >
        <div className="stat-tile space-y-2">
          <div className="flex items-baseline justify-between gap-2 text-[13px] text-[var(--muted)]">
            <span className="font-medium">Giờ NCKH đã thẩm định</span>
            <span className="font-mono tabular-nums">Định mức {ANNUAL_QUOTA_HOURS}h/năm</span>
          </div>
          <div className="flex items-baseline gap-2.5">
            <span className="font-editorial text-[36px] leading-none tabular-nums text-[var(--ink)]">
              {summaryStats.approvedHours.toFixed(1)}h
            </span>
            {activeAccount.role === 'pi' && (
              <span className="text-[14px] text-[var(--muted)] font-mono tabular-nums">
                ({quotaPct}% định mức)
              </span>
            )}
          </div>
          {activeAccount.role === 'pi' && (
            <div className="h-[4px] w-full rounded-full bg-[var(--brand-100)] overflow-hidden">
              <div
                className="h-full bg-[var(--brand-500)] transition-all"
                style={{ width: `${quotaPct}%` }}
              />
            </div>
          )}
        </div>

        <div className="stat-tile space-y-1.5">
          <div className="text-[13px] font-medium text-[var(--muted)]">Đang chờ thẩm định</div>
          <div className="font-editorial text-[36px] leading-none tabular-nums text-[var(--ink)]">
            {summaryStats.pendingCount}
          </div>
          <div className="text-[14px] text-[var(--muted)]">Chưa cộng vào báo cáo HEMIS</div>
        </div>

        <div className="stat-tile space-y-1.5">
          <div className="text-[13px] font-medium text-[var(--muted)]">
            Yêu cầu bổ sung minh chứng
          </div>
          <div className="font-editorial text-[36px] leading-none tabular-nums text-[var(--ink)]">
            {summaryStats.needsRevisionCount}
          </div>
          <div className="text-[14px] text-[var(--muted)]">
            Chờ giảng viên cập nhật để thẩm định lại
          </div>
        </div>
      </section>

      {/* Main HEMIS Ledger Sheet */}
      <section className="ledger-sheet overflow-hidden">
        <div className="px-5 pt-2 border-b border-[var(--line)] space-y-3 pb-4">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--line)]">
            <div className="flex items-center gap-6 overflow-x-auto">
              <button
                type="button"
                onClick={() => setHemisTab('BBKH')}
                className={`tab-underline ${hemisTab === 'BBKH' ? 'tab-underline--active' : ''}`}
              >
                <span>Bài báo khoa học</span>
                <span className="font-mono text-[13px] text-[var(--muted)] tabular-nums">
                  {filteredOutputs.filter((r) => r.hemisSheet === 'BBKH').length}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setHemisTab('NV')}
                className={`tab-underline ${hemisTab === 'NV' ? 'tab-underline--active' : ''}`}
              >
                <span>Nhiệm vụ KH&amp;CN</span>
                <span className="font-mono text-[13px] text-[var(--muted)] tabular-nums">
                  {filteredOutputs.filter((r) => r.hemisSheet === 'NV').length}
                </span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 min-w-[200px] max-w-sm">
              <Search className="w-4 h-4 text-[var(--muted)] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm tên sản phẩm, giảng viên, DOI..."
                className="field-input pl-9"
              />
            </div>

            <select
              aria-label="Lọc theo năm"
              value={yearFilter}
              onChange={(e) => setYearFilter(e.target.value)}
              className="field-input w-auto"
            >
              <option value="ALL">Tất cả năm</option>
              {availableYears.map((y) => (
                <option key={y} value={String(y)}>
                  Năm {y}
                </option>
              ))}
            </select>

            {activeAccount.role !== 'pi' && availableUnits.length > 1 && (
              <select
                aria-label="Lọc theo đơn vị"
                value={unitFilter}
                onChange={(e) => setUnitFilter(e.target.value)}
                className="field-input w-auto max-w-[220px]"
              >
                <option value="ALL">Tất cả đơn vị</option>
                {availableUnits.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            )}

            <select
              aria-label="Lọc theo trạng thái"
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(
                  e.target.value as 'ALL' | 'Đã thẩm định' | 'Chờ thẩm định' | 'Yêu cầu bổ sung',
                )
              }
              className="field-input w-auto"
            >
              <option value="ALL">Tất cả trạng thái</option>
              <option value="Đã thẩm định">Đã thẩm định</option>
              <option value="Chờ thẩm định">Chờ thẩm định</option>
              <option value="Yêu cầu bổ sung">Yêu cầu bổ sung</option>
            </select>
          </div>
        </div>

        {exportErr && (
          <div className="mx-5 mt-4 callout-ledger callout-ledger--danger">{exportErr}</div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[var(--line)] bg-[var(--g-main)]/55 text-[13px] font-medium text-[var(--muted)]">
                <th className="py-3 px-4 font-medium">Giảng viên / Mã CB</th>
                <th className="py-3 px-4 font-medium">
                  {hemisTab === 'NV' ? 'Tên nhiệm vụ KH&CN' : 'Tên bài báo / Công bố'}
                </th>
                <th className="py-3 px-3 font-medium">Phân loại theo QĐ 287</th>
                <th className="py-3 px-3 font-medium text-right">Năm</th>
                <th className="py-3 px-3 font-medium text-right">Giờ NCKH</th>
                <th className="py-3 px-4 font-medium">Minh chứng</th>
                <th className="py-3 px-4 font-medium text-right">Thẩm định &amp; Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--line)] text-[14px]">
              {hemisRows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-[15px] text-[var(--muted)]">
                    Chưa có bản ghi nào trong Sheet {hemisTab} phù hợp bộ lọc.
                  </td>
                </tr>
              ) : (
                hemisRows.map((row) => (
                  <Fragment key={row.id}>
                    <tr className="hover:bg-[var(--g-main)]/50 align-top">
                      <td className="py-3.5 px-4">
                        <div className="font-medium text-[var(--ink)]">{row.lecturerName}</div>
                        <div className="text-[13px] text-[var(--muted)]">
                          <span className="font-mono">{row.lecturerCode}</span> · {row.unit}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 max-w-xs">
                        <div className="font-medium text-[var(--ink)] line-clamp-2">{row.title}</div>
                        <div className="text-[13px] text-[var(--muted)] mt-0.5">
                          {row.role} · {row.totalAuthors} tác giả
                        </div>
                        {row.status === 'Yêu cầu bổ sung' && row.reviewNote && (
                          <div className="mt-2 callout-ledger callout-ledger--danger py-2 px-3 text-[13px]">
                            <span className="font-medium">Yêu cầu bổ sung:</span> {row.reviewNote}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-3 text-[13px] text-[var(--muted)]">{row.category}</td>
                      <td className="py-3.5 px-3 text-right font-mono tabular-nums text-[var(--ink)]">
                        {row.year}
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono font-medium tabular-nums text-[var(--ink)]">
                        {row.convertedHours}h
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-mono text-[13px] text-[var(--ink)]">
                          {row.evidenceCode}
                        </div>
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 mt-1 text-[13px]">
                          <span className="text-[var(--muted)]">{row.sourceOrigin}</span>
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedOutputId(expandedOutputId === row.id ? null : row.id)
                            }
                            className="link-draw font-medium text-[var(--action)] whitespace-nowrap shrink-0"
                          >
                            <Paperclip className="w-3.5 h-3.5" />
                            <span>{expandedOutputId === row.id ? 'Ẩn tệp' : 'Tệp gốc'}</span>
                          </button>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex flex-col items-end gap-2">
                          <span
                            className={`inline-flex items-center gap-1.5 text-[13px] font-medium ${
                              row.status === 'Yêu cầu bổ sung'
                                ? 'text-[#9E2A2B]'
                                : 'text-[var(--ink)]'
                            }`}
                          >
                            <span
                              className={
                                row.status === 'Đã thẩm định'
                                  ? 'status-dot status-dot--ink'
                                  : row.status === 'Yêu cầu bổ sung'
                                    ? 'status-dot status-dot--danger'
                                    : 'status-dot status-dot--open'
                              }
                              aria-hidden="true"
                            />
                            {row.status}
                          </span>

                          <div className="inline-flex items-center gap-1.5">
                            {activeAccount.permissions.canApproveOutputQD287 &&
                              row.status !== 'Đã thẩm định' && (
                                <>
                                  <button
                                    type="button"
                                    disabled={busyId === row.id}
                                    onClick={() => void handleApproveClick(row.id)}
                                    className="btn-secondary btn-sm border-[var(--ink)]/45"
                                  >
                                    Duyệt
                                  </button>
                                  {onRejectOutput && (
                                    <button
                                      type="button"
                                      disabled={busyId === row.id}
                                      onClick={() => {
                                        setRejectingId(rejectingId === row.id ? null : row.id);
                                        setRejectReason('');
                                      }}
                                      className="btn-secondary btn-sm"
                                    >
                                      Bổ sung
                                    </button>
                                  )}
                                </>
                              )}

                            {canModifyRow(row) && onUpdateOutput && (
                              <button
                                type="button"
                                onClick={() => openEditDrawer(row)}
                                className="btn-secondary btn-sm"
                                title="Chỉnh sửa sản phẩm"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                                <span>Sửa</span>
                              </button>
                            )}

                            {canModifyRow(row) && onDeleteOutput && (
                              <button
                                type="button"
                                disabled={busyId === row.id}
                                onClick={() => void handleDeleteClick(row.id)}
                                className="btn-secondary btn-sm text-[var(--muted)] hover:text-[#9E2A2B]"
                                title="Xóa sản phẩm"
                                aria-label={`Xóa sản phẩm ${row.title}`}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      </td>
                    </tr>

                    {rejectingId === row.id && (
                      <tr className="bg-[var(--g-main)]">
                        <td colSpan={7} className="px-5 py-3.5">
                          <div className="flex flex-wrap items-center gap-2.5">
                            <span className="text-[13px] font-medium text-[var(--ink)]">
                              Lý do yêu cầu bổ sung:
                            </span>
                            <input
                              type="text"
                              value={rejectReason}
                              onChange={(e) => setRejectReason(e.target.value)}
                              placeholder="VD: Thiếu bản scan Quyết định nghiệm thu hoặc mã DOI chưa hợp lệ..."
                              className="field-input flex-1 min-w-[240px]"
                            />
                            <button
                              type="button"
                              onClick={() => setRejectingId(null)}
                              className="btn-secondary btn-sm"
                            >
                              Hủy
                            </button>
                            <button
                              type="button"
                              disabled={rejectReason.trim().length < 5 || busyId === row.id}
                              onClick={() => void handleRejectSubmit(row.id)}
                              className="btn-danger-outline"
                            >
                              Gửi yêu cầu bổ sung
                            </button>
                          </div>
                        </td>
                      </tr>
                    )}

                    {expandedOutputId === row.id && (
                      <tr className="bg-[var(--g-main)]/65">
                        <td colSpan={7} className="px-5 pb-4 pt-1">
                          <AttachmentListPanel
                            entityType="OUTPUT"
                            entityId={row.id}
                            title={`Tệp minh chứng gốc — ${row.evidenceCode}`}
                            canUpload={canModifyRow(row)}
                            canDelete={canModifyRow(row)}
                          />
                        </td>
                      </tr>
                    )}
                  </Fragment>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Lecturer Official Hours Summary */}
      <section className="ledger-sheet overflow-hidden">
        <div className="px-5 py-4 border-b border-[var(--line)] bg-[var(--g-main)]/55">
          <h2 className="font-editorial text-[21px] text-[var(--ink)]">
            Tổng hợp giờ NCKH chính thức theo giảng viên
          </h2>
          <p className="text-[13px] text-[var(--muted)] mt-0.5">
            Chỉ cộng sản phẩm đã thẩm định, tính theo định mức chuẩn {ANNUAL_QUOTA_HOURS} giờ/năm
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[var(--line)] text-[13px] font-medium text-[var(--muted)]">
                <th className="py-3 px-4 font-medium">Giảng viên / Đơn vị</th>
                <th className="py-3 px-3 font-medium text-right">SP đã duyệt</th>
                <th className="py-3 px-3 font-medium text-right">Giờ chờ duyệt</th>
                <th className="py-3 px-4 font-medium text-right">Giờ chính thức</th>
                <th className="py-3 px-4 font-medium w-48">
                  Đạt định mức ({ANNUAL_QUOTA_HOURS}h)
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--line)] text-[14px]">
              {Object.values(lecturerTotals).length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-[15px] text-[var(--muted)]">
                    Chưa có dữ liệu tổng hợp.
                  </td>
                </tr>
              ) : (
                Object.values(lecturerTotals).map((item) => {
                  const pct = Math.min(
                    100,
                    Math.round((item.approvedHours / ANNUAL_QUOTA_HOURS) * 100),
                  );
                  return (
                    <tr
                      key={`${item.code}-${item.name}`}
                      className="hover:bg-[var(--g-main)]/50"
                    >
                      <td className="py-3 px-4">
                        <div className="font-medium text-[var(--ink)]">{item.name}</div>
                        <div className="text-[13px] text-[var(--muted)]">
                          <span className="font-mono">{item.code}</span> · {item.unit}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-[var(--ink)]">
                        {item.approvedCount}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-[var(--muted)]">
                        {item.pendingHours > 0 ? `+${item.pendingHours.toFixed(1)}h` : '—'}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-medium tabular-nums text-[var(--ink)]">
                        {item.approvedHours.toFixed(1)}h
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <div className="flex-1 h-[2px] bg-[var(--g-alt)] overflow-hidden">
                            <div
                              className={`h-full ${
                                pct >= 100 ? 'bg-[var(--ink)]' : 'bg-[var(--action)]'
                              }`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span className="font-mono text-[13px] tabular-nums text-[var(--muted)] w-10 text-right">
                            {pct}%
                          </span>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* AI Audit Section (Prompt 2.3) */}
      <div className="space-y-4">
        <section className="ledger-sheet p-5 sm:p-6 space-y-3.5">
          <div>
            <h2 className="font-editorial text-[21px] text-[var(--ink)]">
              Đối soát minh chứng &amp; chuẩn hóa dữ liệu HEMIS
            </h2>
            <p className="text-[14px] text-[var(--muted)] mt-1">
              Tự động đính kèm bảng giờ quy đổi để kiểm tra thiếu sót minh chứng DOI và quyết định
              nghiệm thu
            </p>
          </div>

          {canRunQd287AI && (
            <>
              <textarea
                rows={3}
                value={rawInput}
                onChange={(e) => setRawInput(e.target.value)}
                className="field-input font-mono text-[13px] leading-relaxed bg-[var(--g-main)]/60 focus:bg-white"
                placeholder="(Tùy chọn) Dán danh sách minh chứng hoặc ghi chú cần kiểm tra chéo thêm..."
              />

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => void handleRunAIQD287()}
                  disabled={isAnalyzing}
                  className={
                    activeAccount.permissions.canAddOutputQD287 ? 'btn-secondary' : 'btn-primary'
                  }
                >
                  <span>{isAnalyzing ? 'Đang đối soát bằng AI...' : 'Đối soát bằng AI'}</span>
                </button>
              </div>
            </>
          )}
        </section>

        <AIReportPanel
          title="Kết quả đối soát minh chứng & chuẩn hóa HEMIS"
          markdown={aiResult?.markdown ?? null}
          structuredJson={aiResult?.structuredJson ?? null}
          isLoading={isAnalyzing}
          error={aiError}
          generatedAt={aiResult?.generatedAt ?? null}
          modelDisplayName={aiResult?.modelDisplayName ?? null}
          piiMaskedCount={aiResult?.piiMaskedCount ?? 0}
          promptInjectionDetected={aiResult?.promptInjectionDetected ?? false}
          onRetry={canRunQd287AI ? () => void handleRunAIQD287() : undefined}
          emptyDescription='Chưa có bản đối soát nào. Nhấn "Chạy đối soát AI" ở trên để kiểm tra minh chứng trước khi xuất CSV'
        />
      </div>

      {/* Create / Edit QĐ 287 Slide-Over Drawer */}
      <SlideOverDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={
          editingOutput ? 'Chỉnh sửa sản phẩm NCKH (QĐ 287)' : 'Kê khai sản phẩm NCKH (QĐ 287)'
        }
        subtitle="Công thức chia giờ nhiều tác giả (1/3 ưu tiên + 2/3 chia đều) được tính tự động."
      >
        <form onSubmit={(e) => void handleSubmitDrawer(e)} className="space-y-4">
          <div className="callout-ledger callout-ledger--action flex items-baseline justify-between">
            <span className="text-[14px] text-[var(--ink)]">Giờ quy đổi dự kiến</span>
            <span className="font-editorial text-[26px] tabular-nums text-[var(--ink)]">
              {previewHours} giờ
            </span>
          </div>

          {!editingOutput && (
            <>
              <div>
                <label className="field-label">Họ tên giảng viên *</label>
                <input
                  type="text"
                  required
                  disabled={activeAccount.role === 'pi'}
                  value={lecturerName}
                  onChange={(e) => setLecturerName(e.target.value)}
                  className="field-input"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="field-label">Mã cán bộ</label>
                  <input
                    type="text"
                    disabled={activeAccount.role === 'pi'}
                    value={lecturerCode}
                    onChange={(e) => setLecturerCode(e.target.value)}
                    className="field-input font-mono"
                  />
                </div>
                <div>
                  <label className="field-label">Đơn vị công tác *</label>
                  <input
                    type="text"
                    required
                    disabled={activeAccount.role === 'pi'}
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                    className="field-input"
                  />
                </div>
              </div>
            </>
          )}

          <div>
            <label className="field-label">Tên sản phẩm KH&amp;CN / Bài báo / Đề tài *</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="field-input"
            />
          </div>

          <div>
            <label className="field-label">Phân loại sản phẩm (QĐ 287)</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as ProductCategoryQD287)}
              className="field-input"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c} ({QD287_BASE_HOURS[c]}h)
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="field-label">Số tác giả</label>
              <input
                type="number"
                min={1}
                max={50}
                value={totalAuthorsInput}
                onChange={(e) => setTotalAuthorsInput(e.target.value)}
                onBlur={() => setTotalAuthorsInput(String(parsedAuthors))}
                className="field-input font-mono"
              />
            </div>
            <div>
              <label className="field-label">Vai trò</label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as ResearchOutputRecord['role'])}
                className="field-input"
              >
                <option value="Tác giả chính / Chủ nhiệm">Tác giả chính / CN</option>
                <option value="Tác giả liên hệ">Tác giả liên hệ</option>
                <option value="Đồng tác giả">Đồng tác giả</option>
              </select>
            </div>
            <div>
              <label className="field-label">Năm công bố</label>
              <input
                type="number"
                min={2000}
                max={2100}
                value={year}
                onChange={(e) => {
                  const n = Number(e.target.value);
                  if (Number.isFinite(n)) setYear(n);
                }}
                className="field-input font-mono"
              />
            </div>
          </div>

          <div>
            <label className="field-label">Mã DOI / Số Quyết định minh chứng</label>
            <input
              type="text"
              value={evidenceCode}
              onChange={(e) => setEvidenceCode(e.target.value)}
              placeholder="DOI: 10.64223/tvu-j.2026.04.018"
              className="field-input font-mono"
            />
          </div>

          {editingOutput?.status === 'Yêu cầu bổ sung' && (
            <div className="callout-ledger callout-ledger--action text-[13px]">
              Sau khi lưu chỉnh sửa, sản phẩm sẽ tự động chuyển về trạng thái{' '}
              <span className="font-medium">Chờ thẩm định</span> để Phòng KH,CN&amp;ĐMST xem xét lại.
            </div>
          )}

          <div className="flex justify-end gap-2 pt-3 border-t border-[var(--line)]">
            <button type="button" onClick={() => setDrawerOpen(false)} className="btn-secondary">
              Hủy
            </button>
            <button type="submit" disabled={submitting} className="btn-primary">
              {submitting
                ? 'Đang lưu...'
                : editingOutput
                  ? 'Lưu thay đổi & gửi lại'
                  : 'Lưu kê khai sản phẩm'}
            </button>
          </div>
        </form>
      </SlideOverDrawer>
    </div>
  );
}
