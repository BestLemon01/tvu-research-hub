import { useEffect, useRef, useState } from 'react';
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

  const pendingExtensions = projects.filter(
    (p) =>
      p.lifecycleStatus !== 'REJECTED' &&
      p.lifecycleStatus !== 'WITHDRAWN' &&
      p.extensionStatus === 'PENDING',
  );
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
  const pendingOutputsCount = outputs.filter((o) => o.status === 'Chờ thẩm định').length;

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
    outputs
      .filter((r) => r.status === 'Đã thẩm định')
      .reduce((acc, r) => acc + r.convertedHours, 0);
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

  const priorityCount =
    pendingExtensions.length + overdueOrSoonProjects.length + stalledManuscripts.length;

  return (
    <div className="space-y-8">
      {/* View Header — ONE primary button */}
      <div className="flex flex-wrap items-end justify-between gap-4" data-enter="">
        <div className="min-w-0">
          <h1 className="font-editorial text-[30px] sm:text-[34px] text-[var(--ink)]">
            Điều hành &amp; Cảnh báo tiến độ
          </h1>
          <p className="text-[15px] text-[var(--muted)] mt-1">
            Số liệu tổng hợp trực tiếp từ quản lý đề tài, xuất bản tạp chí và quy đổi giờ NCKH
          </p>
        </div>

        {activeAccount.permissions.canRunExecutiveAI && (
          <button
            type="button"
            onClick={handleRunExecutiveBrief}
            disabled={isAnalyzing}
            className="btn-primary shrink-0"
          >
            <span>
              {isAnalyzing ? 'Đang tổng hợp báo cáo...' : 'Tổng hợp báo cáo điều hành'}
            </span>
          </button>
        )}
      </div>

      {/* Flat Typographic Stat Ledger — directly on ground */}
      <section
        aria-label="Chỉ số tổng hợp KH&CN"
        className="grid grid-cols-2 lg:grid-cols-4 gap-4"
      >
        <button
          type="button"
          onClick={() => onNavigate('qd402')}
          className="group stat-tile text-left space-y-1.5 cursor-pointer"
        >
          <div className="text-[13px] font-medium text-[var(--muted)] group-hover:text-[var(--ink)]">
            Đề tài KH&amp;CN
          </div>
          <div className="font-editorial text-[36px] leading-none tabular-nums text-[var(--ink)]">
            {totalProjects}
          </div>
          <div className="text-[14px] text-[var(--ink)] flex flex-wrap items-center gap-x-2 gap-y-0.5 tabular-nums">
            <span className="inline-flex items-center gap-1.5">
              <span
                className={
                  overdueOrSoonProjects.length > 0
                    ? 'status-dot status-dot--danger'
                    : 'status-dot status-dot--ink'
                }
                aria-hidden="true"
              />
              {overdueOrSoonProjects.length} sắp/quá hạn
            </span>
            {pendingExtensions.length > 0 && (
              <span className="text-[var(--muted)]">· {pendingExtensions.length} xin gia hạn</span>
            )}
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('journal')}
          className="group stat-tile text-left space-y-1.5 cursor-pointer"
        >
          <div className="text-[13px] font-medium text-[var(--muted)] group-hover:text-[var(--ink)]">
            Bản thảo Tạp chí
          </div>
          <div className="font-editorial text-[36px] leading-none tabular-nums text-[var(--ink)]">
            {totalManuscripts}
          </div>
          <div className="text-[14px] text-[var(--ink)] inline-flex items-center gap-1.5 tabular-nums">
            <span
              className={
                stalledManuscripts.length > 0
                  ? 'status-dot status-dot--danger'
                  : 'status-dot status-dot--ink'
              }
              aria-hidden="true"
            />
            <span>{stalledManuscripts.length} phản biện quá 14 ngày</span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('qd287_hemis')}
          className="group stat-tile text-left space-y-1.5 cursor-pointer"
        >
          <div className="text-[13px] font-medium text-[var(--muted)] group-hover:text-[var(--ink)]">
            Giờ NCKH đã thẩm định
          </div>
          <div className="font-editorial text-[36px] leading-none tabular-nums text-[var(--ink)]">
            {totalConvertedHours.toFixed(1)}h
          </div>
          <div className="text-[14px] text-[var(--ink)] tabular-nums">
            {linkedCount} liên thông · {totalOutputs} sản phẩm
            {pendingOutputsCount > 0 ? ` (${pendingOutputsCount} chờ duyệt)` : ''}
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('ai_governance')}
          className="group stat-tile text-left space-y-1.5 cursor-pointer"
        >
          <div className="text-[13px] font-medium text-[var(--muted)] group-hover:text-[var(--ink)]">
            Đề xuất AI chờ duyệt
          </div>
          <div className="font-editorial text-[36px] leading-none tabular-nums text-[var(--ink)]">
            {dashboardSummary?.pendingProposalsCount ?? 0}
          </div>
          <div className="text-[14px] text-[var(--ink)] tabular-nums">
            {dashboardSummary?.totalAiRuns ?? 0} lượt phân tích ·{' '}
            {dashboardSummary?.totalPiiMasked ?? 0} PII đã ẩn
          </div>
        </button>
      </section>

      {/* 12-Column Split: 07-Stage Ledger + Priority Queue */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <section className="lg:col-span-5">
          <div className="flex items-baseline justify-between gap-3 mb-3">
            <h2 className="font-editorial text-[22px] text-[var(--ink)]">
              Phân bổ theo 7 giai đoạn
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('qd402')}
              className="link-draw text-[13px] font-medium text-[var(--action)] shrink-0"
            >
              Xem danh mục →
            </button>
          </div>

          <div className="border-t border-[var(--line)] divide-y divide-[var(--line)]">
            {QD402_STAGES.map((stage, idx) => {
              const count =
                dashboardSummary?.projectsByStage?.[stage] ??
                projects.filter(
                  (p) =>
                    p.stage === stage &&
                    p.lifecycleStatus !== 'REJECTED' &&
                    p.lifecycleStatus !== 'WITHDRAWN',
                ).length;
              const widthPct = activeProjectsTotal
                ? Math.round((count / activeProjectsTotal) * 100)
                : 0;
              return (
                <div key={stage} className="py-3 space-y-2">
                  <div className="flex items-baseline justify-between gap-4">
                    <span className="text-[15px] text-[var(--ink)] truncate">
                      <span className="font-mono text-[13px] text-[var(--muted)] mr-2">
                        0{idx + 1}
                      </span>
                      {stage}
                    </span>
                    <span className="font-mono text-[15px] font-medium text-[var(--ink)] tabular-nums">
                      {count}
                    </span>
                  </div>
                  <div className="h-[2px] w-full bg-[var(--g-alt)] overflow-hidden">
                    <div
                      className="h-full bg-[var(--brand-500)] transition-all"
                      style={{ width: `${Math.max(widthPct, count > 0 ? 6 : 0)}%` }}
                    />
                  </div>
                </div>
              );
            })}
            {closedProjectsCount > 0 && (
              <div className="py-3 flex items-baseline justify-between text-[14px] text-[var(--muted)]">
                <span>Đã đóng (Từ chối / Đã rút)</span>
                <span className="font-mono font-medium text-[var(--ink)] tabular-nums">
                  {closedProjectsCount}
                </span>
              </div>
            )}
          </div>
        </section>

        <section className="lg:col-span-7">
          <div className="flex items-baseline justify-between gap-3 mb-3">
            <h2 className="font-editorial text-[22px] text-[var(--ink)]">Hồ sơ cần xử lý</h2>
            <span className="font-mono text-[13px] text-[var(--muted)] tabular-nums">
              {priorityCount} mục
            </span>
          </div>

          <div className="ledger-sheet overflow-hidden">
            <div className="divide-y divide-[var(--line)]">
              {priorityCount === 0 && (
                <div className="p-8 text-center text-[15px] text-[var(--muted)]">
                  Không có đề nghị gia hạn, đề tài quá hạn hay bản thảo ngưng trệ.
                </div>
              )}

              {pendingExtensions.map((p) => (
                <div
                  key={`ext-${p.id}`}
                  className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[var(--g-main)]/60"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-[13px] text-[var(--muted)]">
                      <span className="status-dot status-dot--action" aria-hidden="true" />
                      <span className="font-mono font-medium text-[var(--ink)]">{p.code}</span>
                      <span>·</span>
                      <span className="text-[var(--ink)]">
                        Xin gia hạn đến {p.extensionRequestedDate}
                      </span>
                    </div>
                    <p className="text-[15px] font-medium text-[var(--ink)] mt-1 line-clamp-1">
                      {p.title}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-[13px] text-[var(--muted)]">Chờ duyệt</span>
                    <button
                      type="button"
                      onClick={() => {
                        onSelectProject(p.id);
                        onNavigate('qd402');
                      }}
                      className="btn-secondary btn-sm"
                    >
                      {activeAccount.permissions.canApproveProjectStage ? 'Xét duyệt' : 'Xem hồ sơ'}
                    </button>
                  </div>
                </div>
              ))}

              {overdueOrSoonProjects.map((p) => {
                const isOverdue = p.daysUntilDeadline < 0;
                return (
                  <div
                    key={p.id}
                    className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[var(--g-main)]/60"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-[13px] text-[var(--muted)]">
                        <span
                          className={
                            isOverdue
                              ? 'status-dot status-dot--danger'
                              : 'status-dot status-dot--open'
                          }
                          aria-hidden="true"
                        />
                        <span className="font-mono font-medium text-[var(--ink)]">{p.code}</span>
                        <span>·</span>
                        <span>{p.stage}</span>
                        <span>·</span>
                        <span>{p.principalInvestigator}</span>
                      </div>
                      <p className="text-[15px] font-medium text-[var(--ink)] mt-1 line-clamp-1">
                        {p.title}
                      </p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span
                        className={`text-[13px] font-medium tabular-nums ${
                          isOverdue ? 'text-[#9E2A2B]' : 'text-[var(--ink)]'
                        }`}
                      >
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
                        className="btn-secondary btn-sm"
                      >
                        Mở hồ sơ
                      </button>
                    </div>
                  </div>
                );
              })}

              {stalledManuscripts.map((m) => (
                <div
                  key={m.id}
                  className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[var(--g-main)]/60"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-[13px] text-[var(--muted)]">
                      <span className="status-dot status-dot--danger" aria-hidden="true" />
                      <span className="font-mono font-medium text-[var(--ink)]">{m.code}</span>
                      <span>·</span>
                      <span>{JOURNAL_12_STEPS[m.step - 1]}</span>
                      <span>·</span>
                      <span>{m.correspondingAuthor}</span>
                    </div>
                    <p className="text-[15px] font-medium text-[var(--ink)] mt-1 line-clamp-1">
                      {m.titleVi}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-[13px] font-medium text-[#9E2A2B] tabular-nums">
                      Chờ {m.daysInCurrentStep} ngày
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        onSelectManuscript(m.id);
                        onNavigate('journal');
                      }}
                      className="btn-secondary btn-sm"
                    >
                      {activeAccount.permissions.canManageJournalSteps ||
                      activeAccount.permissions.canApproveJournalPublication
                        ? 'Xử lý bài báo'
                        : 'Xem bài báo'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>

      {/* Bottom AI Brief */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <div>
            <h2 className="font-editorial text-[22px] text-[var(--ink)]">
              Báo cáo điều hành KH&amp;CN
            </h2>
            <p className="text-[14px] text-[var(--muted)] mt-0.5">
              Tổng hợp trực tiếp từ dữ liệu thành điểm nghẽn và 3 chỉ đạo ưu tiên
            </p>
          </div>
          {!activeAccount.permissions.canRunExecutiveAI && (
            <span className="text-[13px] text-[var(--muted)]">Dành riêng cho Ban Giám hiệu.</span>
          )}
        </div>

        <AIReportPanel
          title="Báo cáo điều hành KH&CN - Trường Đại học Trưng Vương"
          markdown={aiResult?.markdown ?? null}
          structuredJson={aiResult?.structuredJson ?? null}
          isLoading={isAnalyzing}
          error={aiError}
          generatedAt={aiResult?.generatedAt ?? null}
          modelDisplayName={aiResult?.modelDisplayName ?? null}
          piiMaskedCount={aiResult?.piiMaskedCount ?? 0}
          promptInjectionDetected={aiResult?.promptInjectionDetected ?? false}
          onRetry={handleRunExecutiveBrief}
          emptyDescription="Chưa có bản tổng hợp trong phiên này. Chọn Tổng hợp báo cáo điều hành ở góc trên để tạo dự thảo mới."
        />
      </div>
    </div>
  );
}
