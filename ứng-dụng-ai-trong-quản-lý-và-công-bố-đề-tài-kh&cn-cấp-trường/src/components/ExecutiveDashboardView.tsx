import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  BookOpen,
  Clock,
  FolderKanban,
  Play,
  Scale,
  ShieldCheck,
} from 'lucide-react';
import {
  JOURNAL_12_STEPS,
  QD402_STAGES,
  type ActiveNavSection,
  type DashboardSummary,
  type JournalManuscript,
  type ResearchOutputRecord,
  type ResearchProject,
  type SimulatedAccount,
} from '../types/academic';
import { getLatestAIAnalysis, runAIAnalysis, type AIAnalyzeResponse } from '../services/aiClient';
import { AIReportPanel } from './AIReportPanel';

interface ExecutiveDashboardViewProps {
  activeAccount: SimulatedAccount;
  dashboardSummary: DashboardSummary | null;
  projects: ResearchProject[];
  manuscripts: JournalManuscript[];
  outputs: ResearchOutputRecord[];
  onNavigate: (section: ActiveNavSection) => void;
  onSelectProject: (projectId: string) => void;
  onSelectManuscript: (manuscriptId: string) => void;
  onAiCompleted?: () => void;
}

export function ExecutiveDashboardView({
  activeAccount,
  dashboardSummary,
  projects,
  manuscripts,
  outputs,
  onNavigate,
  onSelectProject,
  onSelectManuscript,
  onAiCompleted,
}: ExecutiveDashboardViewProps) {
  const [aiResult, setAiResult] = useState<AIAnalyzeResponse | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const overdueOrSoonProjects =
    dashboardSummary?.overdueOrSoonProjects ??
    projects.filter(
      (p) =>
        p.daysUntilDeadline <= 10 &&
        p.stage !== 'Lưu trữ' &&
        p.lifecycleStatus !== 'REJECTED' &&
        p.lifecycleStatus !== 'WITHDRAWN',
    );
  const stalledManuscripts =
    dashboardSummary?.stalledManuscripts ??
    manuscripts.filter(
      (m) =>
        m.step === 6 &&
        m.daysInCurrentStep > 14 &&
        m.lifecycleStatus !== 'REJECTED' &&
        m.lifecycleStatus !== 'WITHDRAWN',
    );
  const totalProjects = dashboardSummary?.totalProjects ?? projects.length;
  const closedProjectsCount = projects.filter(
    (p) => p.lifecycleStatus === 'REJECTED' || p.lifecycleStatus === 'WITHDRAWN',
  ).length;
  const activeProjectsTotal = Math.max(0, totalProjects - closedProjectsCount);
  const totalManuscripts = dashboardSummary?.totalManuscripts ?? manuscripts.length;
  const linkedCount =
    dashboardSummary?.linkedProjectsCount ??
    projects.filter((p) => Boolean(p.linkedManuscriptId)).length;
  const totalConvertedHours =
    dashboardSummary?.totalConvertedHours ??
    outputs.reduce((acc, r) => acc + r.convertedHours, 0);
  const totalOutputs = dashboardSummary?.totalOutputs ?? outputs.length;

  useEffect(() => {
    abortRef.current?.abort();
    setAiResult(null);
    setAiError(null);
    if (!activeAccount.permissions.canRunExecutiveAI) {
      return () => {
        abortRef.current?.abort();
      };
    }
    const controller = new AbortController();
    abortRef.current = controller;
    void getLatestAIAnalysis('exec_dashboard', undefined, controller.signal)
      .then((latest) => {
        if (latest && !controller.signal.aborted) {
          setAiResult(latest);
        }
      })
      .catch(() => {});
    return () => {
      controller.abort();
    };
  }, [activeAccount.username, activeAccount.permissions.canRunExecutiveAI]);

  const handleRunExecutiveBrief = async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setIsAnalyzing(true);
    setAiError(null);
    try {
      const res = await runAIAnalysis('exec_dashboard', '', {
        createProposal: false,
        signal: controller.signal,
      });
      setAiResult(res);
      onAiCompleted?.();
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      setAiError(err instanceof Error ? err.message : 'Lỗi không xác định');
    } finally {
      if (abortRef.current === controller) {
        setIsAnalyzing(false);
      }
    }
  };

  return (
    <div className="space-y-6">
      {/* Compact KPI Strip — single calm divided surface (Linear-style) */}
      <section className="bg-white border border-slate-200 rounded-xl grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
        <button
          type="button"
          onClick={() => onNavigate('qd402')}
          className="text-left p-5 hover:bg-slate-50/70 transition-colors"
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Đề tài KH&amp;CN (QĐ 402)</span>
            <FolderKanban className="w-4 h-4 text-[#1E3A8A]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">{totalProjects}</p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            <span className={overdueOrSoonProjects.length > 0 ? 'text-red-700 font-medium' : ''}>
              {overdueOrSoonProjects.length} quá hạn / sắp đến hạn
            </span>
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('journal')}
          className="text-left p-5 hover:bg-slate-50/70 transition-colors"
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Bản thảo Tạp chí (12 bước)</span>
            <BookOpen className="w-4 h-4 text-[#1E3A8A]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">{totalManuscripts}</p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            <span className={stalledManuscripts.length > 0 ? 'text-red-700 font-medium' : ''}>
              {stalledManuscripts.length} phản biện &gt; 14 ngày
            </span>
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('qd287_hemis')}
          className="text-left p-5 hover:bg-slate-50/70 transition-colors"
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Liên thông &amp; QĐ 287</span>
            <Scale className="w-4 h-4 text-[#1E3A8A]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">
            {totalConvertedHours.toFixed(1)}h
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {linkedCount} đề tài liên thông · {totalOutputs} sản phẩm HEMIS
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('ai_governance')}
          className="text-left p-5 hover:bg-slate-50/70 transition-colors"
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Kiểm soát AI &amp; PII Guard</span>
            <ShieldCheck className="w-4 h-4 text-[#1E3A8A]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">
            {dashboardSummary?.pendingProposalsCount ?? 0} chờ duyệt
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {dashboardSummary?.totalAiRuns ?? 0} lượt AI · {dashboardSummary?.totalPiiMasked ?? 0} PII đã che
          </p>
        </button>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Phân bổ 07 giai đoạn QĐ 402</h2>
              <p className="text-xs text-slate-500 mt-0.5">Thống kê trực tiếp từ máy chủ</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('qd402')}
              className="text-xs font-medium text-[#1E3A8A] hover:underline whitespace-nowrap"
            >
              Mở phân hệ 1
            </button>
          </div>

          <div className="divide-y divide-slate-100">
            {QD402_STAGES.map((stage, idx) => {
              const count =
                dashboardSummary?.projectsByStage?.[stage] ??
                projects.filter(
                  (p) =>
                    p.stage === stage &&
                    p.lifecycleStatus !== 'REJECTED' &&
                    p.lifecycleStatus !== 'WITHDRAWN',
                ).length;
              const widthPct = activeProjectsTotal ? Math.round((count / activeProjectsTotal) * 100) : 0;
              return (
                <div key={stage} className="py-2.5 flex items-center justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="font-medium text-slate-700 truncate">
                        0{idx + 1}. {stage}
                      </span>
                      <span className="font-mono text-slate-900 font-semibold tabular-nums">{count}</span>
                    </div>
                    <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#1E3A8A] rounded-full transition-all"
                        style={{ width: `${Math.max(widthPct, count > 0 ? 8 : 0)}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
            {closedProjectsCount > 0 && (
              <div className="pt-2.5 mt-1 flex items-center justify-between text-xs text-slate-500">
                <span>Đã đóng (Từ chối / Đã rút)</span>
                <span className="font-mono font-semibold text-slate-600 tabular-nums">{closedProjectsCount}</span>
              </div>
            )}
          </div>
        </section>

        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 bg-slate-50/60">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Cảnh báo rủi ro tiến độ (thời gian thực)</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Đề tài sắp/quá hạn QĐ 402 &amp; bản thảo phản biện &gt; 14 ngày
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-mono text-slate-600 tabular-nums">
              <ArrowLeftRight className="w-3.5 h-3.5 text-[#1E3A8A]" />
              {overdueOrSoonProjects.length + stalledManuscripts.length} mục cần xử lý
            </span>
          </div>

          <div className="divide-y divide-slate-100">
            {overdueOrSoonProjects.length === 0 && stalledManuscripts.length === 0 && (
              <div className="p-6 text-center text-xs text-slate-500">
                Hiện không có đề tài quá hạn hay bản thảo ngưng trệ.
              </div>
            )}

            {overdueOrSoonProjects.map((p) => {
              const isOverdue = p.daysUntilDeadline < 0;
              return (
                <div
                  key={p.id}
                  className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <span className="font-mono font-semibold text-slate-900">{p.code}</span>
                      <span>·</span>
                      <span>{p.stage}</span>
                      <span>·</span>
                      <span>{p.principalInvestigator}</span>
                    </div>
                    <p className="text-sm font-medium text-slate-900 mt-1 line-clamp-1">{p.title}</p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span
                      className={`inline-flex items-center gap-1.5 text-xs font-medium tabular-nums ${
                        isOverdue ? 'text-red-700' : 'text-amber-700'
                      }`}
                    >
                      <AlertTriangle className="w-3.5 h-3.5" />
                      {isOverdue
                        ? `Quá hạn ${Math.abs(p.daysUntilDeadline)} ngày`
                        : `Còn ${p.daysUntilDeadline} ngày`}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        onSelectProject(p.id);
                        onNavigate('qd402');
                      }}
                      className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 whitespace-nowrap"
                    >
                      Xem hồ sơ
                    </button>
                  </div>
                </div>
              );
            })}

            {stalledManuscripts.map((m) => (
              <div
                key={m.id}
                className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span className="font-mono font-semibold text-slate-900">{m.code}</span>
                    <span>·</span>
                    <span>{JOURNAL_12_STEPS[m.step - 1]}</span>
                    <span>·</span>
                    <span>{m.correspondingAuthor}</span>
                  </div>
                  <p className="text-sm font-medium text-slate-900 mt-1 line-clamp-1">{m.titleVi}</p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-red-700 tabular-nums">
                    <Clock className="w-3.5 h-3.5" />
                    Chờ phản biện {m.daysInCurrentStep} ngày
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectManuscript(m.id);
                      onNavigate('journal');
                    }}
                    className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 whitespace-nowrap"
                  >
                    Xử lý bài báo
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Trợ lý AI Điều hành &amp; Cảnh báo Tiến độ (Prompt 2.4)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Máy chủ tự đọc snapshot CSDL (server-authoritative) để tổng hợp rủi ro và 03 chỉ đạo ưu tiên.
            </p>
          </div>
          {activeAccount.permissions.canRunExecutiveAI ? (
            <button
              type="button"
              onClick={handleRunExecutiveBrief}
              disabled={isAnalyzing}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#1E3A8A] rounded-lg hover:bg-[#172D6B] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
            >
              <Play className="w-3.5 h-3.5" />
              <span>{isAnalyzing ? 'Đang tổng hợp báo cáo...' : 'Tổng hợp Báo cáo Điều hành AI'}</span>
            </button>
          ) : (
            <span className="text-xs text-slate-500">
              Quyền chạy Báo cáo Điều hành AI dành cho Ban Giám hiệu &amp; Quản lý NCKH.
            </span>
          )}
        </div>

        <AIReportPanel
          title="Báo cáo Điều hành KH&CN Trường Đại học Trưng Vương"
          markdown={aiResult?.markdown ?? null}
          structuredJson={aiResult?.structuredJson ?? null}
          isLoading={isAnalyzing}
          error={aiError}
          generatedAt={aiResult?.generatedAt ?? null}
          modelDisplayName={aiResult?.modelDisplayName ?? null}
          piiMaskedCount={aiResult?.piiMaskedCount ?? 0}
          promptInjectionDetected={aiResult?.promptInjectionDetected ?? false}
          onRetry={handleRunExecutiveBrief}
          emptyDescription="Nhấn 'Tổng hợp Báo cáo Điều hành AI' để máy chủ tổng hợp trực tiếp trạng thái thực tế từ cơ sở dữ liệu và trả về báo cáo 3 phần kèm JSON Schema."
        />
      </div>
    </div>
  );
}
