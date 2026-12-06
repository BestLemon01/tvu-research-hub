import { useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import type { HumanDecisionLog } from '../../types/academic';
import { apiClient } from '../../services/apiClient';

interface RecordTimelinePanelProps {
  entityType: 'PROJECT' | 'MANUSCRIPT';
  entityId: string;
  refreshKey?: string | number;
}

export function RecordTimelinePanel({
  entityType,
  entityId,
  refreshKey,
}: RecordTimelinePanelProps) {
  const [logs, setLogs] = useState<HumanDecisionLog[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const data =
        entityType === 'PROJECT'
          ? await apiClient.getProjectTimeline(entityId)
          : await apiClient.getManuscriptTimeline(entityId);
      setLogs(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải lịch sử xử lý.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    const fetcher =
      entityType === 'PROJECT'
        ? apiClient.getProjectTimeline(entityId)
        : apiClient.getManuscriptTimeline(entityId);
    fetcher
      .then((data) => {
        if (active) setLogs(data);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Không thể tải lịch sử xử lý.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [entityType, entityId, refreshKey]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-[15px] font-medium text-[var(--ink)]">
            Lịch sử thẩm định &amp; cập nhật
          </h3>
          <p className="text-[13px] text-[var(--muted)] mt-0.5">
            Ghi nhận mọi thao tác chuyên môn trên hồ sơ theo thứ tự thời gian.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void load()}
          disabled={loading}
          className="btn-secondary btn-sm"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Làm mới</span>
        </button>
      </div>

      {error && <div className="callout-ledger callout-ledger--danger">{error}</div>}

      {loading && logs.length === 0 ? (
        <div className="py-8 text-center text-[14px] text-[var(--muted)]">Đang tải lịch sử...</div>
      ) : logs.length === 0 ? (
        <div className="py-8 text-center text-[14px] text-[var(--muted)] border-y border-[var(--line)]">
          Chưa có bản ghi lịch sử nào cho hồ sơ này.
        </div>
      ) : (
        <ol className="relative border-l border-[var(--line-strong)] ml-2 space-y-5">
          {logs.map((log) => (
            <li key={log.id} className="pl-5 relative">
              <span
                className="w-2 h-2 rounded-full bg-[var(--ink)] ring-4 ring-white absolute -left-[4.5px] top-2"
                aria-hidden="true"
              />
              <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] text-[var(--muted)]">
                <span className="font-medium text-[var(--ink)]">{log.actor}</span>
                <span className="font-mono tabular-nums">{log.timestamp}</span>
              </div>
              <p className="text-[15px] font-medium text-[var(--ink)] mt-0.5">
                {log.aiProposalSummary}
              </p>
              {log.humanAction && (
                <p className="text-[14px] text-[var(--muted)] mt-0.5 leading-relaxed">
                  {log.humanAction}
                </p>
              )}
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
