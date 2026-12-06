import { useState } from 'react';
import { Activity, Check, Cpu, Play, ShieldCheck, Terminal, UserCheck, X } from 'lucide-react';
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

const PROMPT_CATALOG = [
  {
    id: 'sys',
    title: 'System Instruction Tổng thể (Server-Side Enforced)',
    badge: 'Backend Guardrail',
    content: `[ROLE & SAFETY POLICY]
1. AI CHỈ HỖ TRỢ DỰ THẢO, CON NGƯỜI QUYẾT ĐỊNH: AI không tự ghi DB hay phê duyệt kết quả.
2. PII GUARD BẮT BUỘC: PiiGuardUtil che SĐT, email, CCCD, STK trước khi gửi mô hình bên ngoài.
3. CHỐNG PROMPT INJECTION: Mọi dữ liệu người dùng được cô lập trong <UNTRUSTED_DATA> và quét cờ can thiệp.
4. VALIDATE JSON SCHEMA: Đầu ra LLM bắt buộc qua Jackson + kiểm tra khóa chuẩn trước khi trả UI.`,
  },
  {
    id: '2.1',
    title: 'Prompt 2.1 — Rà soát Hồ sơ QĐ 402 (dry_run → Proposal)',
    badge: 'Phân hệ 1',
    content: `Backend đọc thuyết minh từ DB/upload (.docx/.pdf), che PII, kiểm tra 07 thành phần và tạo AiProposalEntity (PENDING). Khi Quản lý NCKH bấm confirm=true, checklist và ghi chú đề tài mới được ghi vào DB.`,
  },
  {
    id: '2.2',
    title: 'Prompt 2.2 — Sơ loại Bản thảo & COI Deterministic (Tạp chí 12 bước)',
    badge: 'Phân hệ 2',
    content: `Backend tự chạy CoiCheckerUtil (chuẩn hóa học vị GS/PGS/TS/ThS + đơn vị công tác) và đối chiếu Crossref DOI API, AI chỉ tóm tắt và soạn thư biên tập.`,
  },
  {
    id: '2.3',
    title: 'Prompt 2.3 — Đối soát QĐ 287 & HEMIS (Server Calculator)',
    badge: 'QĐ 287 & HEMIS',
    content: `Giờ NCKH được Qd287CalculatorUtil tính 100% deterministic trên máy chủ; xuất CSV có UTF-8 BOM + chống CSV Formula Injection.`,
  },
  {
    id: '2.4',
    title: 'Prompt 2.4 — Trợ lý Điều hành BGH (Live DB Snapshot)',
    badge: 'Ban Giám hiệu',
    content: `Backend tự truy vấn DashboardService tính quá hạn theo ngày thật và tổng hợp 03 chỉ đạo ưu tiên.`,
  },
];

type McpPresetId = 'list' | 'coi' | 'doi' | 'qd402';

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
  const [activePromptId, setActivePromptId] = useState('sys');
  const [busyId, setBusyId] = useState<string | null>(null);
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
      desc: 'Liệt kê các công cụ MCP backend đăng ký sẵn',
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
      disabled: !firstMs || !firstRev,
      desc:
        firstMs && firstRev
          ? `Kiểm COI deterministic (${firstMs.code} ↔ ${firstRev.name})`
          : 'Cần có ít nhất 01 bản thảo và 01 chuyên gia phản biện trong CSDL',
    },
    {
      id: 'doi',
      label: 'crossref.verify_doi',
      method: 'tools/call',
      params: {
        name: 'crossref.verify_doi',
        arguments: { doi: '10.1038/nature12373' },
      },
      desc: 'Xác thực DOI thực tế qua Crossref REST API',
    },
    {
      id: 'qd402',
      label: 'qd402.precheck_dry_run',
      method: 'tools/call',
      params: {
        name: 'qd402.precheck_dry_run',
        arguments: { projectId: firstProject ? Number(firstProject.id) : 0 },
      },
      disabled: !firstProject,
      desc: firstProject
        ? `Dry-run AI kiểm tra ${firstProject.code} (tạo PENDING proposal)`
        : 'Cần có ít nhất 01 đề tài QĐ 402 trong CSDL',
    },
  ];

  const selectedPrompt =
    PROMPT_CATALOG.find((p) => p.id === activePromptId) ?? PROMPT_CATALOG[0];

  const canDecide = (module: string) =>
    (module === 'QD402' && activeAccount.permissions.canApproveProjectStage) ||
    (module === 'JOURNAL' && activeAccount.permissions.canManageJournalSteps);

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
      setMcpError(err instanceof Error ? err.message : 'Gọi MCP thất bại.');
    } finally {
      setMcpRunning(null);
    }
  };

  const pendingCount = aiProposals.filter((p) => p.status === 'PENDING').length;

  return (
    <div className="space-y-6">
      {/* Compact 3-pillar summary strip — single unified surface */}
      <section className="bg-white border border-slate-200 rounded-xl grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-slate-200">
        <div className="p-4 space-y-1">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1E3A8A]">
            <ShieldCheck className="w-4 h-4" />
            <span>1. AI Dry-Run, Con người Confirm</span>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            AI chỉ tạo <code className="font-mono">ai_proposals</code> ở trạng thái <code className="font-mono">PENDING</code>. Dữ liệu chỉ thay đổi khi cán bộ đúng vai trò xác nhận.
          </p>
        </div>

        <div className="p-4 space-y-1">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1E3A8A]">
            <ShieldCheck className="w-4 h-4" />
            <span>2. PII Guard &amp; Prompt Injection</span>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            SĐT, email, CCCD, STK bị che tự động ở backend trước khi gửi LLM; dữ liệu người dùng được cô lập trong <code className="font-mono">&lt;UNTRUSTED_DATA&gt;</code>.
          </p>
        </div>

        <div className="p-4 space-y-1">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1E3A8A]">
            <ShieldCheck className="w-4 h-4" />
            <span>3. 100% Deterministic Business Math</span>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            QĐ 287, COI, Crossref DOI, kiểm hạn mốc và CSV HEMIS chạy bằng code Java có JUnit test, không giao LLM tự tính.
          </p>
        </div>
      </section>

      {/* Pending & Historical AI Proposals */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#1E3A8A]" />
            <h2 className="text-sm font-semibold text-slate-900">
              Hàng đợi Đề xuất AI (Proposals: {aiProposals.length} · Chờ duyệt: {pendingCount})
            </h2>
          </div>
          <span className="text-xs text-slate-500">Yêu cầu con người đúng vai trò xác nhận</span>
        </div>

        {aiProposals.length === 0 ? (
          <div className="p-6 text-center text-xs text-slate-500">
            Chưa có đề xuất AI nào. Chạy rà soát AI ở Phân hệ QĐ 402 hoặc Tạp chí để sinh đề xuất <code className="font-mono">PENDING</code>.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {aiProposals.map((p) => (
              <div key={p.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono font-semibold text-slate-900">#{p.id} · {p.targetCode}</span>
                    <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 font-mono text-[11px]">{p.proposalType}</span>
                    <span className={`px-1.5 py-0.5 rounded font-mono text-[11px] font-semibold ${
                      p.status === 'CONFIRMED'
                        ? 'bg-emerald-50 text-emerald-700'
                        : p.status === 'REJECTED'
                          ? 'bg-red-50 text-red-700'
                          : 'bg-amber-50 text-amber-800'
                    }`}>
                      {p.status}
                    </span>
                  </div>
                  <p className="text-slate-700">{p.summary}</p>
                  <p className="text-slate-500">
                    Tạo bởi: <span className="font-mono">{p.createdBy}</span>
                    {p.decidedBy ? <> · Xử lý bởi: <span className="font-mono">{p.decidedBy}</span></> : ''}
                    {p.decisionNote ? ` · Ghi chú: ${p.decisionNote}` : ''}
                  </p>
                </div>
                {p.status === 'PENDING' && canDecide(p.targetModule) && (
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={busyId === p.id}
                      onClick={() => void handleDecision(p.id, 'reject')}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 disabled:opacity-50"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Từ chối</span>
                    </button>
                    <button
                      type="button"
                      disabled={busyId === p.id}
                      onClick={() => void handleDecision(p.id, 'confirm')}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-emerald-700 rounded-md hover:bg-emerald-800 disabled:opacity-50"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Xác nhận (confirm=true)</span>
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Interactive MCP JSON-RPC 2.0 Console */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Cpu className="w-4 h-4 text-[#1E3A8A]" />
            <h2 className="text-sm font-semibold text-slate-900">
              MCP JSON-RPC 2.0 Tool Console (<code className="font-mono text-xs">/api/v1/mcp</code>)
            </h2>
          </div>
          <span className="text-xs text-slate-500">Thực thi trực tiếp các công cụ deterministic mà AI/Agent gọi qua MCP</span>
        </div>

        <div className="p-4 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
            {liveMcpPresets.map((preset) => (
              <button
                key={preset.id}
                type="button"
                disabled={mcpRunning !== null || Boolean(preset.disabled)}
                onClick={() => void handleRunMcp(preset)}
                className="text-left p-3 border border-slate-200 rounded-lg hover:border-[#1E3A8A]/50 hover:bg-slate-50 transition-colors disabled:opacity-60"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-semibold text-[#1E3A8A] truncate">
                    {preset.label}
                  </span>
                  <Play className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                </div>
                <p className="text-[11px] text-slate-600 mt-1 line-clamp-2">{preset.desc}</p>
              </button>
            ))}
          </div>

          {mcpError && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
              {mcpError}
            </div>
          )}

          {mcpOutput && (
            <pre className="p-4 bg-slate-900 text-slate-100 rounded-lg text-xs font-mono overflow-x-auto max-h-72 leading-relaxed">
              {JSON.stringify(mcpOutput, null, 2)}
            </pre>
          )}
        </div>
      </section>

      {/* AI Runs Telemetry Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50/70 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-[#1E3A8A]" />
            <h2 className="text-sm font-semibold text-slate-900">
              Nhật ký Thực thi Mô hình AI (<code className="font-mono text-xs">ai_runs</code>: {aiRuns.length})
            </h2>
          </div>
          <span className="text-xs text-slate-500">Lưu vết bất biến trên DB</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                <th className="py-2.5 px-4">Run / Tác vụ</th>
                <th className="py-2.5 px-3">Hồ sơ</th>
                <th className="py-2.5 px-3">Người gọi</th>
                <th className="py-2.5 px-3">Provider / Model</th>
                <th className="py-2.5 px-3 text-right">PII đã che</th>
                <th className="py-2.5 px-3 text-right">Độ trễ</th>
                <th className="py-2.5 px-4 text-right">Trạng thái</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {aiRuns.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-6 text-center text-slate-500">
                    Chưa có lượt chạy AI nào trong cơ sở dữ liệu.
                  </td>
                </tr>
              ) : (
                aiRuns.map((run) => (
                  <tr key={run.id} className="hover:bg-slate-50/60">
                    <td className="py-2.5 px-4 font-mono">
                      #{run.id} · {run.taskType} ({run.promptVersion})
                    </td>
                    <td className="py-2.5 px-3 font-mono text-slate-800">{run.targetRecordCode || '—'}</td>
                    <td className="py-2.5 px-3 text-slate-700">{run.actorUsername}</td>
                    <td className="py-2.5 px-3 font-mono text-slate-600">
                      {run.providerMode} · {run.modelId}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">{run.piiMaskedCount}</td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">{run.latencyMs}ms</td>
                    <td className="py-2.5 px-4 text-right">
                      <span className={`font-mono font-semibold ${run.status === 'SUCCESS' ? 'text-emerald-700' : 'text-red-700'}`}>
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

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <section className="xl:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50/70 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Terminal className="w-4 h-4 text-[#1E3A8A]" />
              <h2 className="text-sm font-semibold text-slate-900">
                Kiến trúc Prompt &amp; Guardrail Chuẩn hóa
              </h2>
            </div>
            <span className="text-xs text-slate-500">Spring Boot AI Control Plane</span>
          </div>

          <div className="p-4 border-b border-slate-100 flex flex-wrap gap-1.5">
            {PROMPT_CATALOG.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActivePromptId(item.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                  activePromptId === item.id
                    ? 'bg-[#1E3A8A] text-white'
                    : 'bg-slate-100 text-slate-600 hover:text-slate-900'
                }`}
              >
                {item.id === 'sys' ? 'System Instruction' : `Prompt ${item.id}`}
              </button>
            ))}
          </div>

          <div className="p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900">{selectedPrompt.title}</h3>
              <span className="text-xs font-medium text-[#1E3A8A]">{selectedPrompt.badge}</span>
            </div>
            <pre className="p-4 bg-slate-900 text-slate-100 rounded-lg text-xs font-mono whitespace-pre-wrap leading-relaxed">
              {selectedPrompt.content}
            </pre>
          </div>
        </section>

        <section className="xl:col-span-5 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50/70 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-[#1E3A8A]" />
              <h2 className="text-sm font-semibold text-slate-900">
                Nhật ký Phê duyệt Con người ({auditLogs.length})
              </h2>
            </div>
          </div>

          <div className="divide-y divide-slate-100 max-h-[480px] overflow-y-auto">
            {auditLogs.map((log) => (
              <div key={log.id} className="p-4 space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                  <span className="font-mono font-semibold text-slate-900">{log.recordCode}</span>
                  <span className="font-mono tabular-nums">{log.timestamp}</span>
                </div>
                <div className="text-xs font-medium text-[#1E3A8A]">
                  {log.module} · {log.actor}
                </div>
                <p className="text-xs text-slate-600">
                  <strong className="text-slate-800">Đề xuất:</strong> {log.aiProposalSummary}
                </p>
                <p className="text-xs text-emerald-800 font-medium">
                  Quyết định cán bộ: {log.humanAction}
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
