import { useEffect, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { AlertCircle, AlertTriangle, Check, Clock, Copy, FileText, ShieldCheck, X } from 'lucide-react';

interface AIReportPanelProps {
  title: string;
  markdown: string | null;
  structuredJson?: Record<string, unknown> | null;
  isLoading: boolean;
  error: string | null;
  generatedAt?: string | null;
  modelDisplayName?: string | null;
  piiMaskedCount?: number;
  promptInjectionDetected?: boolean;
  proposalId?: number | null;
  proposalStatus?: string | null;
  canConfirmProposal?: boolean;
  onConfirmProposal?: (proposalId: string) => Promise<boolean>;
  onRejectProposal?: (proposalId: string) => Promise<boolean>;
  emptyDescription: string;
  onRetry?: () => void;
}

export function AIReportPanel({
  title,
  markdown,
  structuredJson,
  isLoading,
  error,
  generatedAt,
  modelDisplayName,
  piiMaskedCount = 0,
  promptInjectionDetected = false,
  proposalId,
  proposalStatus,
  canConfirmProposal = false,
  onConfirmProposal,
  onRejectProposal,
  emptyDescription,
  onRetry,
}: AIReportPanelProps) {
  const [copied, setCopied] = useState(false);
  const [viewMode, setViewMode] = useState<'markdown' | 'json'>('markdown');
  const [deciding, setDeciding] = useState(false);
  const [localProposalStatus, setLocalProposalStatus] = useState<string | null>(null);
  const [elapsedSec, setElapsedSec] = useState(0);

  useEffect(() => {
    setLocalProposalStatus(null);
  }, [proposalId]);

  useEffect(() => {
    if (!isLoading) {
      setElapsedSec(0);
      return;
    }
    const started = Date.now();
    const timer = window.setInterval(() => {
      setElapsedSec(Math.floor((Date.now() - started) / 1000));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isLoading]);

  const effectiveProposalStatus = localProposalStatus ?? proposalStatus ?? null;

  const handleCopy = async () => {
    const content =
      viewMode === 'json' && structuredJson
        ? JSON.stringify(structuredJson, null, 2)
        : markdown;
    if (!content) return;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(content);
      } else {
        const ta = document.createElement('textarea');
        ta.value = content;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const handleProposalAction = async (kind: 'confirm' | 'reject') => {
    if (!proposalId) return;
    setDeciding(true);
    try {
      if (kind === 'confirm' && onConfirmProposal) {
        const ok = await onConfirmProposal(String(proposalId));
        if (ok) setLocalProposalStatus('CONFIRMED');
      } else if (kind === 'reject' && onRejectProposal) {
        const ok = await onRejectProposal(String(proposalId));
        if (ok) setLocalProposalStatus('REJECTED');
      }
    } finally {
      setDeciding(false);
    }
  };

  return (
    <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-slate-200 bg-slate-50/70">
        <div className="flex items-center gap-2.5 min-w-0">
          <FileText className="w-4 h-4 text-[#1E3A8A] shrink-0" />
          <h3 className="text-sm font-semibold text-slate-900 truncate">{title}</h3>
          {generatedAt && (
            <span className="hidden sm:inline text-xs text-slate-500 tabular-nums whitespace-nowrap">
              · {modelDisplayName || 'TVU AI'} · {new Date(generatedAt).toLocaleTimeString('vi-VN')}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {structuredJson && (
            <div className="flex items-center p-0.5 bg-slate-200/70 rounded-lg">
              <button
                type="button"
                onClick={() => setViewMode('markdown')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  viewMode === 'markdown'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Báo cáo 3 phần
              </button>
              <button
                type="button"
                onClick={() => setViewMode('json')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  viewMode === 'json'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                JSON Schema
              </button>
            </div>
          )}

          {markdown && (
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Đã sao chép' : 'Sao chép dự thảo'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Safety Guardrail Bar + PII & Injection Indicators */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-2 border-b border-slate-100 bg-slate-50/40 text-xs text-slate-600">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-3.5 h-3.5 text-[#1E3A8A] shrink-0" />
          <span>
            Kiểm soát an toàn: Đầu ra AI đã qua kiểm tra JSON Schema, chỉ mang tính dự thảo (dry_run) chờ người có thẩm quyền xác nhận.
          </span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {piiMaskedCount > 0 && (
            <span className="px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-800 font-medium">
              PII Guard: đã che {piiMaskedCount} trường
            </span>
          )}
          {promptInjectionDetected && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-800 font-medium">
              <AlertTriangle className="w-3 h-3" />
              Đã phát hiện &amp; cô lập Prompt Injection
            </span>
          )}
        </div>
      </div>

      {/* Human-in-the-loop Dry-Run Proposal Confirmation Strip */}
      {proposalId && effectiveProposalStatus && (
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-2.5 border-b border-slate-200 bg-[#1E3A8A]/[0.04] text-xs">
          <div className="text-slate-700">
            <span className="font-semibold text-[#1E3A8A]">Đề xuất AI #{proposalId}</span> · Trạng thái:{' '}
            <span className="font-mono font-semibold">{effectiveProposalStatus}</span>
          </div>
          {effectiveProposalStatus === 'PENDING' && canConfirmProposal && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={deciding}
                onClick={() => void handleProposalAction('reject')}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 disabled:opacity-50"
              >
                <X className="w-3.5 h-3.5" />
                <span>Từ chối</span>
              </button>
              <button
                type="button"
                disabled={deciding}
                onClick={() => void handleProposalAction('confirm')}
                className="inline-flex items-center gap-1 px-3 py-1 text-xs font-semibold text-white bg-emerald-700 rounded-md hover:bg-emerald-800 disabled:opacity-50"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Xác nhận áp dụng (confirm=true)</span>
              </button>
            </div>
          )}
        </div>
      )}

      <div className="p-5">
        {isLoading ? (
          <div className="space-y-3" aria-busy="true" aria-label="Đang phân tích hồ sơ bằng AI">
            <div className="flex items-center justify-between gap-2 text-xs text-[#1E3A8A] bg-[#1E3A8A]/[0.05] border border-[#1E3A8A]/15 rounded-lg px-3 py-2">
              <span className="font-medium">
                Đang chạy phân tích AI (PiiGuard đã che dữ liệu nhạy cảm &amp; kiểm tra JSON Schema)...
              </span>
              <span className="inline-flex items-center gap-1 font-mono tabular-nums shrink-0">
                <Clock className="w-3.5 h-3.5" />
                {elapsedSec}s
              </span>
            </div>
            <div className="h-4 w-2/5 bg-slate-200 rounded animate-pulse" />
            <div className="h-3.5 w-full bg-slate-100 rounded animate-pulse" />
            <div className="h-3.5 w-11/12 bg-slate-100 rounded animate-pulse" />
            <div className="h-3.5 w-4/5 bg-slate-100 rounded animate-pulse" />
          </div>
        ) : error ? (
          <div className="p-4 border border-red-200 bg-red-50/60 rounded-lg text-sm text-red-800 space-y-2">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-red-900">Không thể hoàn thành phân tích AI</p>
                <p className="text-xs text-red-800 mt-1">{error}</p>
              </div>
            </div>
            {onRetry && (
              <button
                type="button"
                onClick={onRetry}
                className="px-3 py-1.5 text-xs font-medium text-red-900 bg-white border border-red-200 rounded-md hover:bg-red-50 transition-colors"
              >
                Thử lại
              </button>
            )}
          </div>
        ) : !markdown ? (
          <div className="py-8 text-center max-w-lg mx-auto">
            <p className="text-sm font-medium text-slate-700">Chưa có kết quả phân tích</p>
            <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">{emptyDescription}</p>
          </div>
        ) : viewMode === 'json' && structuredJson ? (
          <pre className="p-4 bg-slate-900 text-slate-100 rounded-lg text-xs font-mono overflow-x-auto leading-relaxed">
            {JSON.stringify(structuredJson, null, 2)}
          </pre>
        ) : (
          <div className="ai-markdown overflow-x-auto">
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              disallowedElements={['img']}
              unwrapDisallowed
              components={{
                a: ({ node: _node, ...props }) => (
                  <a {...props} target="_blank" rel="noopener noreferrer" />
                ),
              }}
            >
              {markdown}
            </ReactMarkdown>
          </div>
        )}
      </div>
    </section>
  );
}
