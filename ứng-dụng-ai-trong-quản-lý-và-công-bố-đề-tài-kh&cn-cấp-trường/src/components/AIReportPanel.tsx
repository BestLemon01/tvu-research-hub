import { useEffect, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Check, Clock, Copy, X } from 'lucide-react';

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
    <section className="ledger-sheet overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-[var(--line)] bg-[var(--g-main)]/55">
        <div className="min-w-0">
          <h3 className="text-[15px] font-medium text-[var(--ink)] truncate">{title}</h3>
          {generatedAt && (
            <p className="text-[13px] text-[var(--muted)] tabular-nums mt-0.5">
              {modelDisplayName || 'Trợ lý AI'} · {new Date(generatedAt).toLocaleTimeString('vi-VN')}
            </p>
          )}
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {structuredJson && markdown && (
            <div className="flex items-center gap-4 text-[13px]">
              <button
                type="button"
                onClick={() => setViewMode('markdown')}
                className={`py-1 border-b-2 cursor-pointer ${
                  viewMode === 'markdown'
                    ? 'border-[var(--ink)] text-[var(--ink)] font-medium'
                    : 'border-transparent text-[var(--muted)] hover:text-[var(--ink)]'
                }`}
              >
                Báo cáo chi tiết
              </button>
              <button
                type="button"
                onClick={() => setViewMode('json')}
                className={`py-1 border-b-2 cursor-pointer ${
                  viewMode === 'json'
                    ? 'border-[var(--ink)] text-[var(--ink)] font-medium'
                    : 'border-transparent text-[var(--muted)] hover:text-[var(--ink)]'
                }`}
              >
                Dữ liệu cấu trúc
              </button>
            </div>
          )}

          {markdown && (
            <button type="button" onClick={handleCopy} className="btn-secondary btn-sm">
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Đã sao chép' : 'Sao chép'}</span>
            </button>
          )}
        </div>
      </div>

      {(markdown || piiMaskedCount > 0 || promptInjectionDetected) && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-2.5 border-b border-[var(--line)] text-[13px] text-[var(--muted)]">
          <span>Bản dự thảo hỗ trợ thẩm định — quyết định cuối cùng thuộc về cán bộ.</span>
          <div className="flex flex-wrap items-center gap-4 shrink-0">
            {piiMaskedCount > 0 && (
              <span className="inline-flex items-center gap-1.5 text-[var(--ink)]">
                <span className="status-dot status-dot--ink" aria-hidden="true" />
                Đã ẩn {piiMaskedCount} mục thông tin cá nhân
              </span>
            )}
            {promptInjectionDetected && (
              <span className="inline-flex items-center gap-1.5 text-[#9E2A2B]">
                <span className="status-dot status-dot--danger" aria-hidden="true" />
                Đã cô lập nội dung can thiệp bất thường
              </span>
            )}
          </div>
        </div>
      )}

      {proposalId && effectiveProposalStatus && (
        <div className="px-5 py-3 border-b border-[var(--line)] bg-[var(--g-alt)]/40 flex flex-wrap items-center justify-between gap-3 text-[14px]">
          <div className="text-[var(--ink)]">
            <span className="font-mono font-medium">Đề xuất #{proposalId}</span> ·{' '}
            <span className="text-[var(--muted)]">
              {effectiveProposalStatus === 'PENDING'
                ? 'Chờ cán bộ xác nhận'
                : effectiveProposalStatus === 'CONFIRMED'
                  ? 'Đã áp dụng'
                  : 'Đã từ chối'}
            </span>
          </div>
          {effectiveProposalStatus === 'PENDING' && canConfirmProposal && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={deciding}
                onClick={() => void handleProposalAction('reject')}
                className="btn-secondary btn-sm"
              >
                <X className="w-3.5 h-3.5" />
                <span>Từ chối</span>
              </button>
              <button
                type="button"
                disabled={deciding}
                onClick={() => void handleProposalAction('confirm')}
                className="btn-secondary btn-sm border-[var(--ink)]/40"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Xác nhận áp dụng</span>
              </button>
            </div>
          )}
        </div>
      )}

      <div className="p-5 sm:p-6">
        {isLoading ? (
          <div className="space-y-3" aria-busy="true" aria-label="Đang phân tích hồ sơ bằng AI">
            <div className="callout-ledger callout-ledger--action flex items-center justify-between gap-3">
              <span>Đang phân tích hồ sơ sau khi che dữ liệu cá nhân...</span>
              <span className="inline-flex items-center gap-1.5 font-mono text-[13px] tabular-nums shrink-0">
                <Clock className="w-3.5 h-3.5" />
                {elapsedSec}s
              </span>
            </div>
            <div className="h-4 w-2/5 bg-[var(--g-alt)] rounded animate-pulse" />
            <div className="h-3.5 w-full bg-[var(--g-main)] rounded animate-pulse" />
            <div className="h-3.5 w-11/12 bg-[var(--g-main)] rounded animate-pulse" />
            <div className="h-3.5 w-4/5 bg-[var(--g-main)] rounded animate-pulse" />
          </div>
        ) : error ? (
          <div className="callout-ledger callout-ledger--danger space-y-2.5">
            <div>
              <p className="font-medium text-[var(--ink)]">Không thể hoàn thành phân tích AI</p>
              <p className="text-[14px] text-[var(--muted)] mt-1">{error}</p>
            </div>
            {onRetry && (
              <button type="button" onClick={onRetry} className="btn-secondary btn-sm">
                Thử lại
              </button>
            )}
          </div>
        ) : !markdown ? (
          <div className="py-6 text-[14px] text-[var(--muted)] leading-relaxed">
            {emptyDescription}
          </div>
        ) : viewMode === 'json' && structuredJson ? (
          <pre className="p-4 bg-[var(--ink)] text-[var(--g-main)] rounded-[6px] text-[13px] font-mono overflow-x-auto leading-relaxed">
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
