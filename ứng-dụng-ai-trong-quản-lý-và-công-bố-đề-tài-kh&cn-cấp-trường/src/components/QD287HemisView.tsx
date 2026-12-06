import { Fragment, useEffect, useRef, useState } from 'react';
import { CheckCircle2, Clock, Download, Paperclip, Plus, Sparkles } from 'lucide-react';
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
  onApproveOutput: (id: string) => Promise<boolean>;
  onAiCompleted?: () => void;
}

const CATEGORIES = Object.keys(QD287_BASE_HOURS) as ProductCategoryQD287[];

export function QD287HemisView({
  activeAccount,
  outputs,
  onAddOutput,
  onApproveOutput,
  onAiCompleted,
}: QD287HemisViewProps) {
  const [hemisTab, setHemisTab] = useState<'BBKH' | 'NV'>('BBKH');

  const [lecturerName, setLecturerName] = useState(activeAccount.fullName);
  const [lecturerCode, setLecturerCode] = useState(activeAccount.lecturerCode || '');
  const [unit, setUnit] = useState(activeAccount.unit);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ProductCategoryQD287>('Bài báo Tạp chí KH ĐH Trưng Vương');
  const [totalAuthorsInput, setTotalAuthorsInput] = useState('2');
  const [role, setRole] = useState<ResearchOutputRecord['role']>('Tác giả chính / Chủ nhiệm');
  const [evidenceCode, setEvidenceCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [approvingId, setApprovingId] = useState<string | null>(null);
  const [expandedOutputId, setExpandedOutputId] = useState<string | null>(null);

  const parsedAuthors = Math.max(1, Math.min(50, Math.floor(Number(totalAuthorsInput) || 1)));
  const previewHours = calculateQD287Hours(category, parsedAuthors, role);

  const [rawInput, setRawInput] = useState('');
  const [aiResult, setAiResult] = useState<AIAnalyzeResponse | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [exportErr, setExportErr] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    abortRef.current?.abort();
    setAiResult(null);
    setAiError(null);
    if (activeAccount.role === 'journal_manager') {
      return () => abortRef.current?.abort();
    }
    const controller = new AbortController();
    abortRef.current = controller;
    void getLatestAIAnalysis('qd287_hemis', undefined, controller.signal)
      .then((latest) => {
        if (latest && !controller.signal.aborted) {
          setAiResult(latest);
        }
      })
      .catch(() => {});
    return () => controller.abort();
  }, [activeAccount.username, activeAccount.role]);

  useEffect(() => {
    if (activeAccount.role === 'pi') {
      setLecturerName(activeAccount.fullName);
      setLecturerCode(activeAccount.lecturerCode || '');
      setUnit(activeAccount.unit);
    }
  }, [activeAccount.role, activeAccount.fullName, activeAccount.lecturerCode, activeAccount.unit]);

  const handleAddRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || !title.trim() || !lecturerName.trim() || !unit.trim()) return;
    setSubmitting(true);
    try {
      const ok = await onAddOutput({
        lecturerName: lecturerName.trim(),
        lecturerCode: lecturerCode.trim(),
        unit: unit.trim(),
        title: title.trim(),
        category,
        totalAuthors: parsedAuthors,
        role,
        year: new Date().getFullYear(),
        evidenceCode: evidenceCode.trim() || 'Chờ bổ sung minh chứng',
      });
      if (ok) {
        setTitle('');
        setEvidenceCode('');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleApproveClick = async (id: string) => {
    if (approvingId) return;
    setApprovingId(id);
    try {
      await onApproveOutput(id);
    } finally {
      setApprovingId(null);
    }
  };

  const handleExportCsv = async () => {
    setExportErr(null);
    try {
      await apiClient.downloadHemisCsv(hemisTab);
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
      if (abortRef.current === controller) {
        setIsAnalyzing(false);
      }
    }
  };

  const lecturerTotals = outputs.reduce<
    Record<string, { code: string; name: string; unit: string; count: number; hours: number }>
  >((acc, r) => {
    const key = `${r.lecturerCode}::${r.lecturerName}`;
    if (!acc[key]) {
      acc[key] = { code: r.lecturerCode, name: r.lecturerName, unit: r.unit, count: 0, hours: 0 };
    }
    acc[key].count += 1;
    acc[key].hours = Math.round((acc[key].hours + r.convertedHours) * 10) / 10;
    return acc;
  }, {});

  const hemisRows = outputs.filter((r) => r.hemisSheet === hemisTab);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <section className="xl:col-span-7 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Công cụ Quy đổi Giờ NCKH theo QĐ 287</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Giờ quy đổi được tính 100% deterministic tại backend (1/3 ưu tiên + 2/3 chia đều) và lưu CSDL
              </p>
            </div>
            <div className="text-right">
              <div className="text-[11px] text-slate-500">Giờ quy đổi dự kiến</div>
              <div className="text-xl font-bold font-mono text-[#1E3A8A] tabular-nums">{previewHours} giờ</div>
            </div>
          </div>

          <form onSubmit={(e) => void handleAddRecord(e)} className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Họ tên giảng viên *</label>
              <input
                type="text"
                required
                disabled={activeAccount.role === 'pi'}
                value={lecturerName}
                onChange={(e) => setLecturerName(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg disabled:bg-slate-100 focus:outline-none focus:border-[#1E3A8A]"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Mã cán bộ</label>
                <input
                  type="text"
                  disabled={activeAccount.role === 'pi'}
                  value={lecturerCode}
                  onChange={(e) => setLecturerCode(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-mono border border-slate-200 rounded-lg disabled:bg-slate-100 focus:outline-none focus:border-[#1E3A8A]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Đơn vị *</label>
                <input
                  type="text"
                  required
                  disabled={activeAccount.role === 'pi'}
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg disabled:bg-slate-100 focus:outline-none focus:border-[#1E3A8A]"
                />
              </div>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Tên sản phẩm KH&amp;CN / Bài báo / Đề tài *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-[#1E3A8A]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Phân loại sản phẩm (QĐ 287)</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ProductCategoryQD287)}
                className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-[#1E3A8A]"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c} ({QD287_BASE_HOURS[c]}h)
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Số tác giả</label>
                <input
                  type="number"
                  min={1}
                  max={50}
                  value={totalAuthorsInput}
                  onChange={(e) => setTotalAuthorsInput(e.target.value)}
                  onBlur={() => setTotalAuthorsInput(String(parsedAuthors))}
                  className="w-full px-3 py-2 text-xs font-mono border border-slate-200 rounded-lg focus:outline-none focus:border-[#1E3A8A]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Vai trò</label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as ResearchOutputRecord['role'])}
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-[#1E3A8A]"
                >
                  <option value="Tác giả chính / Chủ nhiệm">Tác giả chính / CN</option>
                  <option value="Tác giả liên hệ">Tác giả liên hệ</option>
                  <option value="Đồng tác giả">Đồng tác giả</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Mã DOI / Số Quyết định minh chứng</label>
              <input
                type="text"
                value={evidenceCode}
                onChange={(e) => setEvidenceCode(e.target.value)}
                placeholder="VD: DOI: 10.64223/tvu-j.2026.04.018"
                className="w-full px-3 py-2 text-xs font-mono border border-slate-200 rounded-lg focus:outline-none focus:border-[#1E3A8A]"
              />
            </div>

            <div className="flex items-end justify-end">
              {activeAccount.permissions.canAddOutputQD287 ? (
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#1E3A8A] rounded-lg hover:bg-[#172D6B] disabled:opacity-60 whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>
                    {submitting
                      ? 'Đang lưu...'
                      : activeAccount.role === 'pi'
                        ? 'Khai báo sản phẩm chờ thẩm định'
                        : 'Thêm vào sổ QĐ 287 & HEMIS'}
                  </span>
                </button>
              ) : (
                <span className="text-xs text-slate-500 text-right">
                  Chế độ {activeAccount.roleLabel}: Chỉ sử dụng công cụ tính thử.
                </span>
              )}
            </div>
          </form>
        </section>

        <section className="xl:col-span-5 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50/70">
            <h2 className="text-sm font-semibold text-slate-900">Tổng hợp Giờ NCKH theo Giảng viên</h2>
            <p className="text-xs text-slate-500 mt-0.5">Nhóm theo mã cán bộ thực tế từ CSDL</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-2.5 px-4">Giảng viên / Đơn vị</th>
                  <th className="py-2.5 px-3 text-right">Sản phẩm</th>
                  <th className="py-2.5 px-4 text-right">Tổng giờ NCKH</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {Object.values(lecturerTotals).map((item) => (
                  <tr key={item.code} className="hover:bg-slate-50/60">
                    <td className="py-2.5 px-4">
                      <div className="font-semibold text-slate-900">{item.name}</div>
                      <div className="text-slate-500">
                        <span className="font-mono">{item.code}</span> · {item.unit}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">{item.count}</td>
                    <td className="py-2.5 px-4 text-right font-mono font-bold tabular-nums text-[#1E3A8A]">
                      {item.hours.toFixed(1)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-slate-200">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Chuẩn hóa Dữ liệu HEMIS (Bộ GD&amp;ĐT)</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Xuất CSV từ backend (UTF-8 BOM + chống CSV Formula Injection cho Excel)
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => setHemisTab('BBKH')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  hemisTab === 'BBKH' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Sheet BBKH ({outputs.filter((r) => r.hemisSheet === 'BBKH').length})
              </button>
              <button
                type="button"
                onClick={() => setHemisTab('NV')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  hemisTab === 'NV' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Sheet NV ({outputs.filter((r) => r.hemisSheet === 'NV').length})
              </button>
            </div>

            {activeAccount.permissions.canExportHemis ? (
              <button
                type="button"
                onClick={() => void handleExportCsv()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#1E3A8A] rounded-lg hover:bg-[#172D6B] whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Xuất CSV Sheet {hemisTab}</span>
              </button>
            ) : (
              <span className="text-xs text-slate-500">Xuất CSV dành cho Quản lý NCKH &amp; BGH</span>
            )}
          </div>
        </div>

        {exportErr && (
          <div className="mx-5 mt-3 p-2.5 bg-red-50 border border-red-200 rounded-lg text-xs text-red-800">
            {exportErr}
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-2.5 px-4">Mã CB</th>
                <th className="py-2.5 px-4">Giảng viên / Đơn vị</th>
                <th className="py-2.5 px-4">{hemisTab === 'NV' ? 'Tên nhiệm vụ KH&CN' : 'Tên bài báo khoa học'}</th>
                <th className="py-2.5 px-3">Phân loại QĐ 287</th>
                <th className="py-2.5 px-3 text-right">Số TG</th>
                <th className="py-2.5 px-3 text-right">Giờ NCKH</th>
                <th className="py-2.5 px-4">Minh chứng / Nguồn</th>
                <th className="py-2.5 px-4 text-right">Thẩm định</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {hemisRows.map((row) => (
                <Fragment key={row.id}>
                <tr className="hover:bg-slate-50/70">
                  <td className="py-3 px-4 font-mono font-medium text-slate-900 whitespace-nowrap">{row.lecturerCode}</td>
                  <td className="py-3 px-4">
                    <div className="font-medium text-slate-900">{row.lecturerName}</div>
                    <div className="text-slate-500">{row.unit}</div>
                  </td>
                  <td className="py-3 px-4 max-w-xs">
                    <div className="font-medium text-slate-900 line-clamp-2">{row.title}</div>
                    <div className="text-slate-500 mt-0.5">{row.role}</div>
                  </td>
                  <td className="py-3 px-3 text-slate-700">{row.category}</td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums">{row.totalAuthors}</td>
                  <td className="py-3 px-3 text-right font-mono font-semibold tabular-nums text-[#1E3A8A]">
                    {row.convertedHours}
                  </td>
                  <td className="py-3 px-4">
                    <div className="font-mono text-slate-800">{row.evidenceCode}</div>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-slate-500">{row.sourceOrigin}</span>
                      <button
                        type="button"
                        onClick={() => setExpandedOutputId(expandedOutputId === row.id ? null : row.id)}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-[#1E3A8A] hover:underline"
                      >
                        <Paperclip className="w-3 h-3" />
                        <span>{expandedOutputId === row.id ? 'Ẩn tệp' : 'Tệp gốc'}</span>
                      </button>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    {row.status === 'Đã thẩm định' ? (
                      <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Đã thẩm định
                      </span>
                    ) : activeAccount.permissions.canApproveOutputQD287 ? (
                      <button
                        type="button"
                        disabled={approvingId === row.id}
                        onClick={() => void handleApproveClick(row.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded-md hover:bg-amber-100 disabled:opacity-60"
                      >
                        <Clock className="w-3 h-3" />
                        <span>{approvingId === row.id ? 'Đang duyệt...' : 'Xác nhận đạt'}</span>
                      </button>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-amber-700 font-medium">
                        <Clock className="w-3.5 h-3.5" />
                        Chờ Quản lý NCKH thẩm định
                      </span>
                    )}
                  </td>
                </tr>
                {expandedOutputId === row.id && (
                  <tr className="bg-slate-50/70">
                    <td colSpan={8} className="px-4 pb-3 pt-1">
                      <AttachmentListPanel
                        entityType="OUTPUT"
                        entityId={row.id}
                        title={`Tệp minh chứng gốc QĐ 287 — ${row.evidenceCode}`}
                        canUpload={
                          activeAccount.role === 'research_manager' ||
                          activeAccount.role === 'executive_board' ||
                          (activeAccount.role === 'pi' && row.status !== 'Đã thẩm định')
                        }
                        canDelete={
                          activeAccount.role === 'research_manager' ||
                          activeAccount.role === 'executive_board' ||
                          (activeAccount.role === 'pi' && row.status !== 'Đã thẩm định')
                        }
                      />
                    </td>
                  </tr>
                )}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="space-y-4">
        <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Đối soát Minh chứng QĐ 287 &amp; Chuẩn hóa HEMIS bằng AI (Prompt 2.3)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Máy chủ tự đính kèm định mức QĐ 287 chính thức và bảng giờ đã tính từ CSDL; ghi chú bổ sung bên dưới chỉ dùng để AI đối soát minh chứng.
            </p>
          </div>

          <textarea
            rows={4}
            value={rawInput}
            onChange={(e) => setRawInput(e.target.value)}
            className="w-full p-3 text-xs font-mono leading-relaxed text-slate-800 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-[#1E3A8A] focus:bg-white"
            placeholder="(Tùy chọn) Dán danh sách minh chứng/ghi chú cần AI đối soát thêm..."
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-slate-500">
              Số giờ NCKH luôn lấy từ bộ tính chuẩn backend, AI không được sửa định mức.
            </span>
            <button
              type="button"
              onClick={() => void handleRunAIQD287()}
              disabled={isAnalyzing}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#1E3A8A] rounded-lg hover:bg-[#172D6B] disabled:opacity-60 transition-colors whitespace-nowrap"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{isAnalyzing ? 'Đang đối soát & HEMIS...' : 'Đối soát QĐ 287 & HEMIS AI (Prompt 2.3)'}</span>
            </button>
          </div>
        </section>

        <AIReportPanel
          title="Kết quả Đối soát QĐ 287 &amp; Chuẩn hóa HEMIS"
          markdown={aiResult?.markdown ?? null}
          structuredJson={aiResult?.structuredJson ?? null}
          isLoading={isAnalyzing}
          error={aiError}
          generatedAt={aiResult?.generatedAt ?? null}
          modelDisplayName={aiResult?.modelDisplayName ?? null}
          piiMaskedCount={aiResult?.piiMaskedCount ?? 0}
          promptInjectionDetected={aiResult?.promptInjectionDetected ?? false}
          onRetry={() => void handleRunAIQD287()}
          emptyDescription="Nhấn 'Đối soát QĐ 287 & HEMIS AI (Prompt 2.3)' để AI kiểm tra minh chứng DOI/Quyết định dựa trên số liệu chính thức từ backend."
        />
      </div>
    </div>
  );
}
