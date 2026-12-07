import { useState } from 'react';
import { Check, ChevronDown, ChevronRight, Play, Search, X } from 'lucide-react';
import { apiClient } from '../services/apiClient';
import type {
  AiProposalRecord,
  AiRunRecord,
  HumanDecisionLog,
  JournalManuscript,
  McpRpcResponse,
  ResearchProject,
  ReviewerProfile,
  SimulatedAccount,
} from '../types/academic';

interface AIGovernanceViewProps {
  activeAccount: SimulatedAccount;
  projects: ResearchProject[];
  manuscripts: JournalManuscript[];
  reviewers: ReviewerProfile[];
  auditLogs: HumanDecisionLog[];
  aiRuns: AiRunRecord[];
  aiProposals: AiProposalRecord[];
  onConfirmProposal: (proposalId: string) => Promise<boolean>;
  onRejectProposal: (proposalId: string) => Promise<boolean>;
  onMcpCompleted?: () => void;
}

type McpPresetId = 'list' | 'coi' | 'doi' | 'qd402';

function formatPayloadPreview(raw: string): string {
  try {
    return JSON.stringify(JSON.parse(raw), null, 2);
  } catch {
    return raw;
  }
}

export function AIGovernanceView({
  activeAccount,
  projects,
  manuscripts,
  reviewers,
  auditLogs,
  aiRuns,
  aiProposals,
  onConfirmProposal,
  onRejectProposal,
  onMcpCompleted,
}: AIGovernanceViewProps) {
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'PENDING' | 'CONFIRMED' | 'REJECTED'>(
    'ALL',
  );
  const [moduleFilter, setModuleFilter] = useState<'ALL' | 'QD402' | 'JOURNAL'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedProposalId, setExpandedProposalId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const [showMcpTools, setShowMcpTools] = useState(false);
  const [mcpRunning, setMcpRunning] = useState<McpPresetId | null>(null);
  const [mcpOutput, setMcpOutput] = useState<McpRpcResponse | null>(null);
  const [mcpError, setMcpError] = useState<string | null>(null);

  const firstMs = manuscripts[0];
  const firstRev = reviewers.find((r) => r.isInternalTVU) ?? reviewers[0];
  const firstProject = projects[0];

  const liveMcpPresets: Array<{
    id: McpPresetId;
    label: string;
    method: string;
    params: Record<string, unknown>;
    desc: string;
    disabled?: boolean;
  }> = [
    {
      id: 'list',
      label: 'tools/list',
      method: 'tools/list',
      params: {},
      desc: 'Liệt kê các công cụ kiểm tra tự động đã đăng ký',
    },
    {
      id: 'coi',
      label: 'journal.check_coi',
      method: 'tools/call',
      params: {
        name: 'journal.check_coi',
        arguments: {
          manuscriptId: firstMs ? Number(firstMs.id) : 0,
          reviewerId: firstRev ? Number(firstRev.id) : 0,
        },
      },
      disabled:
        !firstMs ||
        !firstRev ||
        (activeAccount.role !== 'journal_specialist' && activeAccount.role !== 'journal_manager'),
      desc:
        firstMs && firstRev
          ? `Kiểm tra COI (${firstMs.code} ↔ ${firstRev.name}) — dành cho Tạp chí`
          : 'Cần có ít nhất 01 bản thảo và 01 chuyên gia phản biện',
    },
    {
      id: 'doi',
      label: 'crossref.verify_doi',
      method: 'tools/call',
      params: {
        name: 'crossref.verify_doi',
        arguments: { doi: '10.1038/nature12373' },
      },
      desc: 'Tra cứu và xác thực mã DOI trực tiếp trên Crossref',
    },
    {
      id: 'qd402',
      label: 'qd402.precheck_dry_run',
      method: 'tools/call',
      params: {
        name: 'qd402.precheck_dry_run',
        arguments: { projectId: firstProject ? Number(firstProject.id) : 0 },
      },
      disabled:
        !firstProject ||
        (activeAccount.role !== 'research_specialist' && activeAccount.role !== 'research_manager'),
      desc: firstProject
        ? `Chạy kiểm tra thử hồ sơ ${firstProject.code} — dành cho Phòng KH,CN&ĐMST`
        : 'Cần có ít nhất 01 đề tài QĐ 402',
    },
  ];

  const canDecide = (module: string) =>
    (module === 'QD402' &&
      Boolean(
        activeAccount.permissions.canConfirmProposalQD402 ??
          activeAccount.permissions.canApproveProjectStage,
      )) ||
    (module === 'JOURNAL' &&
      Boolean(
        activeAccount.permissions.canConfirmProposalJournal ??
          activeAccount.permissions.canPublishAndSyncDoi,
      ));

  const handleDecision = async (id: string, action: 'confirm' | 'reject') => {
    setBusyId(id);
    try {
      if (action === 'confirm') {
        await onConfirmProposal(id);
      } else {
        await onRejectProposal(id);
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleRunMcp = async (preset: (typeof liveMcpPresets)[number]) => {
    setMcpRunning(preset.id);
    setMcpError(null);
    try {
      const res = await apiClient.callMcp(preset.method, preset.params);
      setMcpOutput(res);
      if (preset.id === 'qd402') {
        onMcpCompleted?.();
      }
    } catch (err) {
      setMcpError(err instanceof Error ? err.message : 'Thực thi công cụ thất bại.');
    } finally {
      setMcpRunning(null);
    }
  };

  const q = searchQuery.trim().toLowerCase();
  const filteredProposals = aiProposals.filter((p) => {
    if (statusFilter !== 'ALL' && p.status !== statusFilter) return false;
    if (moduleFilter !== 'ALL' && p.targetModule !== moduleFilter) return false;
    if (
      q &&
      !`${p.targetCode} ${p.summary} ${p.createdBy} ${p.proposalType}`.toLowerCase().includes(q)
    ) {
      return false;
    }
    return true;
  });

  const filteredLogs = auditLogs.filter((l) => {
    if (!q) return true;
    return `${l.recordCode} ${l.module} ${l.actor} ${l.aiProposalSummary} ${l.humanAction}`
      .toLowerCase()
      .includes(q);
  });

  const pendingCount = aiProposals.filter((p) => p.status === 'PENDING').length;

  return (
    <div className="space-y-7">
      {/* View Header */}
      <div className="flex flex-wrap items-end justify-between gap-4" data-enter="">
        <div>
          <h1 className="font-editorial text-[30px] sm:text-[34px] text-[var(--ink)]">
            Trợ lý AI
          </h1>
          <p className="text-[15px] text-[var(--muted)] mt-1">
            Mọi đề xuất AI chỉ có hiệu lực sau khi được kiểm tra và phê duyệt bởi người có thẩm quyền
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowMcpTools((v) => !v)}
          className="btn-secondary shrink-0"
        >
          <span>{showMcpTools ? 'Ẩn kiểm tra kết nối AI' : 'Kiểm tra kết nối AI'}</span>
        </button>
      </div>

      {/* Flat Hairline Filter Row */}
      <div className="flex flex-wrap items-center gap-3 pb-4 border-b border-[var(--line)]">
        <div className="relative flex-1 min-w-[220px] max-w-sm">
          <Search className="w-4 h-4 text-[var(--muted)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Lọc mã hồ sơ, người tạo, nội dung..."
            className="field-input pl-9"
          />
        </div>
        <select
          aria-label="Lọc trạng thái đề xuất"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
          className="field-input w-auto"
        >
          <option value="ALL">Tất cả trạng thái ({aiProposals.length})</option>
          <option value="PENDING">Chờ duyệt ({pendingCount})</option>
          <option value="CONFIRMED">Đã áp dụng</option>
          <option value="REJECTED">Đã từ chối</option>
        </select>
        <select
          aria-label="Lọc phân hệ"
          value={moduleFilter}
          onChange={(e) => setModuleFilter(e.target.value as typeof moduleFilter)}
          className="field-input w-auto"
        >
          <option value="ALL">Mọi phân hệ</option>
          <option value="QD402">Đề tài QĐ 402</option>
          <option value="JOURNAL">Tạp chí 12 bước</option>
        </select>
      </div>

      {/* Proposals Sheet */}
      <section className="ledger-sheet overflow-hidden">
        <div className="px-5 py-4 border-b border-[var(--line)] bg-[var(--g-main)]/55 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-editorial text-[21px] text-[var(--ink)]">
            Đề xuất chờ duyệt ({filteredProposals.length})
          </h2>
          <span className="font-mono text-[13px] text-[var(--muted)] tabular-nums">
            Chờ duyệt: {pendingCount}
          </span>
        </div>

        {filteredProposals.length === 0 ? (
          <div className="p-8 text-center text-[15px] text-[var(--muted)]">
            Không có đề xuất AI nào phù hợp bộ lọc hiện tại.
          </div>
        ) : (
          <div className="divide-y divide-[var(--line)]">
            {filteredProposals.map((p) => {
              const isExpanded = expandedProposalId === p.id;
              return (
                <div key={p.id} className="p-5 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="space-y-1.5 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2.5 text-[13px] text-[var(--muted)]">
                        <span
                          className={
                            p.status === 'CONFIRMED'
                              ? 'status-dot status-dot--ink'
                              : p.status === 'REJECTED'
                                ? 'status-dot status-dot--danger'
                                : 'status-dot status-dot--action'
                          }
                          aria-hidden="true"
                        />
                        <span className="font-mono font-medium text-[var(--ink)]">
                          #{p.id} · {p.targetCode}
                        </span>
                        <span className="font-mono">{p.targetModule}</span>
                        <span>·</span>
                        <span
                          className={
                            p.status === 'REJECTED'
                              ? 'text-[#9E2A2B] font-medium'
                              : 'text-[var(--ink)] font-medium'
                          }
                        >
                          {p.status === 'PENDING'
                            ? 'Chờ duyệt'
                            : p.status === 'CONFIRMED'
                              ? 'Đã áp dụng'
                              : 'Đã từ chối'}
                        </span>
                      </div>
                      <p className="text-[15px] text-[var(--ink)] leading-relaxed">{p.summary}</p>
                      <div className="flex flex-wrap items-center gap-4 text-[13px] text-[var(--muted)]">
                        <span>
                          Tạo bởi <span className="font-mono text-[var(--ink)]">{p.createdBy}</span>
                        </span>
                        {p.decidedBy && (
                          <span>
                            Xử lý <span className="font-mono text-[var(--ink)]">{p.decidedBy}</span>
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => setExpandedProposalId(isExpanded ? null : p.id)}
                          className="link-draw font-medium text-[var(--action)]"
                        >
                          {isExpanded ? (
                            <ChevronDown className="w-3.5 h-3.5" />
                          ) : (
                            <ChevronRight className="w-3.5 h-3.5" />
                          )}
                          <span>{isExpanded ? 'Ẩn chi tiết đề xuất' : 'Xem chi tiết đề xuất'}</span>
                        </button>
                      </div>
                    </div>

                    {p.status === 'PENDING' && canDecide(p.targetModule) && (
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          disabled={busyId === p.id}
                          onClick={() => void handleDecision(p.id, 'reject')}
                          className="btn-secondary btn-sm"
                        >
                          <X className="w-3.5 h-3.5" />
                          <span>Từ chối</span>
                        </button>
                        <button
                          type="button"
                          disabled={busyId === p.id}
                          onClick={() => void handleDecision(p.id, 'confirm')}
                          className="btn-secondary btn-sm border-[var(--ink)]/45"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Xác nhận áp dụng</span>
                        </button>
                      </div>
                    )}
                  </div>

                  {isExpanded && (
                    <pre className="p-4 bg-[var(--ink)] text-[var(--g-main)] rounded-[6px] text-[13px] font-mono overflow-x-auto max-h-64 leading-relaxed">
                      {formatPayloadPreview(p.payloadJson)}
                    </pre>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {showMcpTools && (
        <section className="ledger-sheet overflow-hidden">
          <div className="px-5 py-4 border-b border-[var(--line)] bg-[var(--g-main)]/55 flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-editorial text-[21px] text-[var(--ink)]">
              Công cụ kiểm tra tự động (MCP JSON-RPC)
            </h2>
            <span className="text-[13px] font-mono text-[var(--muted)]">/api/v1/mcp</span>
          </div>

          <div className="p-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {liveMcpPresets.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  disabled={mcpRunning !== null || Boolean(preset.disabled)}
                  onClick={() => void handleRunMcp(preset)}
                  className="text-left p-4 border border-[var(--line)] rounded-[8px] hover:border-[var(--ink)]/35 hover:bg-[var(--g-main)]/50 disabled:opacity-45 cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[13px] font-medium text-[var(--ink)] truncate">
                      {preset.label}
                    </span>
                    <Play className="w-3.5 h-3.5 text-[var(--muted)] shrink-0" />
                  </div>
                  <p className="text-[13px] text-[var(--muted)] mt-1.5 leading-relaxed line-clamp-2">
                    {preset.desc}
                  </p>
                </button>
              ))}
            </div>

            {mcpError && <div className="callout-ledger callout-ledger--danger">{mcpError}</div>}

            {mcpOutput && (
              <pre className="p-4 bg-[var(--ink)] text-[var(--g-main)] rounded-[6px] text-[13px] font-mono overflow-x-auto max-h-72 leading-relaxed">
                {JSON.stringify(mcpOutput, null, 2)}
              </pre>
            )}
          </div>
        </section>
      )}

      {/* Telemetry & Human Audit Trail */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <section className="xl:col-span-7 ledger-sheet overflow-hidden">
          <div className="px-5 py-4 border-b border-[var(--line)] bg-[var(--g-main)]/55">
            <h2 className="font-editorial text-[21px] text-[var(--ink)]">
              Nhật ký vận hành AI ({aiRuns.length})
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[14px]">
              <thead>
                <tr className="border-b border-[var(--line)] text-[13px] font-medium text-[var(--muted)]">
                  <th className="py-3 px-4 font-medium">Tác vụ</th>
                  <th className="py-3 px-3 font-medium">Hồ sơ</th>
                  <th className="py-3 px-3 font-medium">Người gọi</th>
                  <th className="py-3 px-3 font-medium text-right">PII ẩn</th>
                  <th className="py-3 px-3 font-medium text-right">Độ trễ</th>
                  <th className="py-3 px-4 font-medium text-right">Trạng thái</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--line)]">
                {aiRuns.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-[var(--muted)]">
                      Chưa có lịch sử xử lý AI nào
                    </td>
                  </tr>
                ) : (
                  aiRuns.map((run) => (
                    <tr key={run.id} className="hover:bg-[var(--g-main)]/50">
                      <td className="py-3 px-4 font-mono text-[13px] text-[var(--ink)]">
                        #{run.id} · {run.taskType}
                      </td>
                      <td className="py-3 px-3 font-mono text-[13px] text-[var(--ink)]">
                        {run.targetRecordCode || '—'}
                      </td>
                      <td className="py-3 px-3 text-[var(--muted)]">{run.actorUsername}</td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-[var(--ink)]">
                        {run.piiMaskedCount}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-[var(--ink)]">
                        {run.latencyMs}ms
                      </td>
                      <td className="py-3 px-4 text-right">
                        <span
                          className={`inline-flex items-center gap-1.5 font-mono text-[13px] font-medium ${
                            run.status === 'SUCCESS' ? 'text-[var(--ink)]' : 'text-[#9E2A2B]'
                          }`}
                        >
                          <span
                            className={
                              run.status === 'SUCCESS'
                                ? 'status-dot status-dot--ink'
                                : 'status-dot status-dot--danger'
                            }
                            aria-hidden="true"
                          />
                          {run.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section className="xl:col-span-5 ledger-sheet overflow-hidden">
          <div className="px-5 py-4 border-b border-[var(--line)] bg-[var(--g-main)]/55">
            <h2 className="font-editorial text-[21px] text-[var(--ink)]">
              Nhật ký phê duyệt ({filteredLogs.length})
            </h2>
          </div>

          <div className="divide-y divide-[var(--line)] max-h-[520px] overflow-y-auto">
            {filteredLogs.length === 0 ? (
              <div className="p-8 text-center text-[15px] text-[var(--muted)]">
                Không có bản ghi phù hợp.
              </div>
            ) : (
              filteredLogs.map((log) => (
                <div key={log.id} className="p-4 space-y-1">
                  <div className="flex items-center justify-between gap-2 text-[13px] text-[var(--muted)]">
                    <span className="font-mono font-medium text-[var(--ink)]">{log.recordCode}</span>
                    <span className="font-mono tabular-nums">{log.timestamp}</span>
                  </div>
                  <div className="text-[13px] text-[var(--muted)]">
                    {log.module} · {log.actor}
                  </div>
                  <p className="text-[14px] font-medium text-[var(--ink)]">
                    {log.aiProposalSummary}
                  </p>
                  <p className="text-[14px] text-[var(--ink)]/85 leading-relaxed">
                    {log.humanAction}
                  </p>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
