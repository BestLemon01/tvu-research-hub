import { useEffect, useState, type ChangeEvent } from 'react';
import { Download, Trash2, Upload } from 'lucide-react';
import { apiClient } from '../services/apiClient';
import type { AttachmentEntityType, AttachmentRecord } from '../types/academic';

interface AttachmentListPanelProps {
  entityType: AttachmentEntityType;
  entityId: string;
  canUpload: boolean;
  canDelete: boolean;
  title?: string;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function AttachmentListPanel({
  entityType,
  entityId,
  canUpload,
  canDelete,
  title = 'Tệp minh chứng gốc (PDF, DOCX, ảnh ký duyệt)',
}: AttachmentListPanelProps) {
  const [items, setItems] = useState<AttachmentRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadList = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiClient.listAttachments(entityType, entityId);
      setItems(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải danh sách tệp đính kèm.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (entityId) {
      void loadList();
    }
  }, [entityType, entityId]);

  const handleUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const created = await apiClient.uploadAttachment(entityType, entityId, file);
      setItems((prev) => [created, ...prev]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Tải lên tệp minh chứng thất bại.');
    } finally {
      setUploading(false);
    }
  };

  const handleDownload = async (att: AttachmentRecord) => {
    setBusyId(att.id);
    setError(null);
    try {
      await apiClient.downloadAttachment(att.id, att.originalFilename);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Tải xuống tệp thất bại.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (att: AttachmentRecord) => {
    setBusyId(att.id);
    setError(null);
    try {
      await apiClient.deleteAttachment(att.id);
      setItems((prev) => prev.filter((x) => x.id !== att.id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Xóa tệp thất bại.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="pt-5 border-t border-[var(--line)] space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-baseline gap-2">
          <h4 className="text-[15px] font-medium text-[var(--ink)]">{title}</h4>
          <span className="text-[13px] font-mono tabular-nums text-[var(--muted)]">
            ({items.length})
          </span>
        </div>
        {canUpload && (
          <label className="btn-secondary btn-sm">
            <Upload className="w-3.5 h-3.5" />
            <span>{uploading ? 'Đang tải lên...' : 'Đính kèm tệp gốc'}</span>
            <input
              type="file"
              accept=".pdf,.docx,.doc,.png,.jpg,.jpeg,.txt"
              disabled={uploading}
              onChange={(e) => void handleUpload(e)}
              className="sr-only"
            />
          </label>
        )}
      </div>

      {error && <div className="callout-ledger callout-ledger--danger">{error}</div>}

      {loading ? (
        <div className="text-[14px] text-[var(--muted)]">Đang tải danh sách tệp đính kèm...</div>
      ) : items.length === 0 ? (
        <div className="text-[14px] text-[var(--muted)] border-y border-[var(--line)] py-3">
          Chưa có tệp minh chứng gốc (hỗ trợ .pdf, .docx, .doc, .png, .jpg, .txt tối đa 10 MB).
        </div>
      ) : (
        <div className="border-y border-[var(--line)] divide-y divide-[var(--line)]">
          {items.map((att) => (
            <div
              key={att.id}
              className="flex items-center justify-between gap-3 py-3 text-[14px]"
            >
              <div className="min-w-0">
                <div className="font-medium text-[var(--ink)] truncate">{att.originalFilename}</div>
                <div className="text-[13px] text-[var(--muted)] font-mono">
                  {formatBytes(att.sizeBytes)} · tải bởi {att.uploadedBy}
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={busyId === att.id}
                  onClick={() => void handleDownload(att)}
                  className="btn-secondary btn-sm"
                  title="Tải về bản gốc"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Tải về</span>
                </button>
                {canDelete && (
                  <button
                    type="button"
                    disabled={busyId === att.id}
                    onClick={() => void handleDelete(att)}
                    className="btn-secondary btn-sm text-[var(--muted)] hover:text-[#9E2A2B]"
                    title="Xóa tệp đính kèm"
                    aria-label={`Xóa tệp ${att.originalFilename}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
