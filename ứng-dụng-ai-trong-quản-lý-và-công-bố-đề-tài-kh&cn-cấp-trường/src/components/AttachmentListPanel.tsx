import { useEffect, useState, type ChangeEvent } from 'react';
import { Download, Paperclip, Trash2, Upload } from 'lucide-react';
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
  title = 'Tệp minh chứng gốc (PDF / DOCX / Ảnh ký dấu đỏ · Lưu trữ máy chủ)',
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
    <div className="pt-3 border-t border-slate-100 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-800">
          <Paperclip className="w-3.5 h-3.5 text-[#1E3A8A]" />
          <span>{title}</span>
          <span className="text-[11px] font-mono text-slate-500">({items.length})</span>
        </div>
        {canUpload && (
          <label className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-[#1E3A8A] bg-blue-50 border border-blue-200 rounded-md hover:bg-blue-100 cursor-pointer">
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

      {error && (
        <div className="px-3 py-2 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg">
          {error}
        </div>
      )}

      {loading ? (
        <div className="text-xs text-slate-500">Đang tải danh sách tệp đính kèm...</div>
      ) : items.length === 0 ? (
        <div className="text-xs text-slate-500 bg-slate-50 border border-dashed border-slate-200 rounded-lg px-3 py-2">
          Chưa có tệp minh chứng gốc nào được lưu trữ (hỗ trợ .pdf, .docx, .doc, .png, .jpg, .txt ≤ 10 MB).
        </div>
      ) : (
        <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg overflow-hidden bg-white">
          {items.map((att) => (
            <div key={att.id} className="flex items-center justify-between gap-3 px-3 py-2 text-xs">
              <div className="min-w-0">
                <div className="font-medium text-slate-900 truncate">{att.originalFilename}</div>
                <div className="text-[11px] text-slate-500 font-mono">
                  {formatBytes(att.sizeBytes)} · {att.storageProvider} · tải bởi {att.uploadedBy}
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  disabled={busyId === att.id}
                  onClick={() => void handleDownload(att)}
                  className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-md hover:bg-slate-100 disabled:opacity-50"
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
                    className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-md hover:bg-red-100 disabled:opacity-50"
                    title="Xóa tệp đính kèm"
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
