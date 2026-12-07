import { useEffect, useMemo, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import type {
  ActiveNavSection,
  JournalManuscript,
  ResearchOutputRecord,
  ResearchProject,
} from '../../types/academic';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  allowedNavs: ActiveNavSection[];
  projects: ResearchProject[];
  manuscripts: JournalManuscript[];
  outputs: ResearchOutputRecord[];
  onNavigate: (section: ActiveNavSection) => void;
  onSelectProject: (projectId: string) => void;
  onSelectManuscript: (manuscriptId: string) => void;
}

interface PaletteItem {
  id: string;
  group: 'Điều hướng' | 'Đề tài QĐ 402' | 'Bản thảo Tạp chí' | 'Sản phẩm QĐ 287';
  title: string;
  meta: string;
  onSelect: () => void;
}

const NAV_LABELS: Record<ActiveNavSection, string> = {
  dashboard: 'Điều hành & Cảnh báo',
  qd402: 'Đề tài KH&CN',
  journal: 'Tạp chí Khoa học',
  qd287_hemis: 'Quy đổi giờ NCKH & xuất HEMIS',
  ai_governance: 'Trợ lý AI',
  admin_console: 'Quản trị hệ thống',
  user_guide: 'Hướng dẫn sử dụng',
};

export function CommandPalette({
  open,
  onClose,
  allowedNavs,
  projects,
  manuscripts,
  outputs,
  onNavigate,
  onSelectProject,
  onSelectManuscript,
}: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setActiveIdx(0);
    window.setTimeout(() => inputRef.current?.focus(), 20);
  }, [open]);

  const items = useMemo<PaletteItem[]>(() => {
    const q = query.trim().toLowerCase();
    const list: PaletteItem[] = [];

    for (const nav of allowedNavs) {
      const label = NAV_LABELS[nav];
      if (!q || label.toLowerCase().includes(q) || nav.includes(q)) {
        list.push({
          id: `nav-${nav}`,
          group: 'Điều hướng',
          title: label,
          meta: 'Mở phân hệ',
          onSelect: () => {
            onNavigate(nav);
            onClose();
          },
        });
      }
    }

    // Defense in depth: only surface records of modules this role may open.
    const scopedProjects = allowedNavs.includes('qd402') ? projects : [];
    const scopedManuscripts = allowedNavs.includes('journal') ? manuscripts : [];
    const scopedOutputs = allowedNavs.includes('qd287_hemis') ? outputs : [];

    for (const p of scopedProjects) {
      const hay = `${p.code} ${p.title} ${p.principalInvestigator} ${p.unit} ${p.stage}`.toLowerCase();
      if (!q || hay.includes(q)) {
        list.push({
          id: `prj-${p.id}`,
          group: 'Đề tài QĐ 402',
          title: `${p.code} — ${p.title}`,
          meta: `${p.principalInvestigator} · ${p.stage}`,
          onSelect: () => {
            onSelectProject(p.id);
            onNavigate('qd402');
            onClose();
          },
        });
      }
    }

    for (const m of scopedManuscripts) {
      const hay = `${m.code} ${m.titleVi} ${m.authors} ${m.doi ?? ''} ${m.linkedProjectCode ?? ''}`.toLowerCase();
      if (!q || hay.includes(q)) {
        list.push({
          id: `ms-${m.id}`,
          group: 'Bản thảo Tạp chí',
          title: `${m.code} — ${m.titleVi}`,
          meta: `${m.correspondingAuthor} · Bước ${m.step}/12${m.doi ? ` · DOI ${m.doi}` : ''}`,
          onSelect: () => {
            onSelectManuscript(m.id);
            onNavigate('journal');
            onClose();
          },
        });
      }
    }

    for (const o of scopedOutputs) {
      const hay = `${o.lecturerCode} ${o.lecturerName} ${o.title} ${o.evidenceCode}`.toLowerCase();
      if (q && hay.includes(q)) {
        list.push({
          id: `out-${o.id}`,
          group: 'Sản phẩm QĐ 287',
          title: o.title,
          meta: `${o.lecturerName} (${o.lecturerCode}) · ${o.convertedHours}h · ${o.status}`,
          onSelect: () => {
            onNavigate('qd287_hemis');
            onClose();
          },
        });
      }
    }

    return list.slice(0, 18);
  }, [query, allowedNavs, projects, manuscripts, outputs, onNavigate, onSelectProject, onSelectManuscript, onClose]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIdx((prev) => (items.length ? (prev + 1) % items.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIdx((prev) => (items.length ? (prev - 1 + items.length) % items.length : 0));
      } else if (e.key === 'Enter' && items[activeIdx]) {
        e.preventDefault();
        items[activeIdx].onSelect();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, items, activeIdx, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4"
      role="dialog"
      aria-modal="true"
      aria-label="Tìm nhanh"
    >
      <div className="fixed inset-0 bg-[var(--ink)]/35" onClick={onClose} aria-hidden="true" />
      <div className="relative z-10 w-full max-w-xl ledger-sheet border-[var(--line-strong)] overflow-hidden">
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[var(--line)]">
          <Search className="w-4 h-4 text-[var(--muted)] shrink-0" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIdx(0);
            }}
            placeholder="Tìm mã đề tài (TVU-...), bản thảo (MS-...), DOI, giảng viên hoặc phân hệ..."
            className="flex-1 text-[15px] text-[var(--ink)] placeholder:text-[var(--muted)]/75 focus:outline-none bg-transparent"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="w-9 h-9 inline-flex items-center justify-center text-[var(--muted)] hover:text-[var(--ink)] rounded-[6px] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[55vh] overflow-y-auto divide-y divide-[var(--line)]">
          {items.length === 0 ? (
            <div className="py-10 px-4 text-center text-[14px] text-[var(--muted)]">
              Không tìm thấy mục nào khớp với &ldquo;{query}&rdquo;.
            </div>
          ) : (
            items.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                onClick={item.onSelect}
                onMouseEnter={() => setActiveIdx(idx)}
                className={`w-full text-left px-4 py-3 flex items-start justify-between gap-4 border-l-2 transition-colors cursor-pointer ${
                  idx === activeIdx
                    ? 'bg-[var(--g-alt)]/65 border-l-[var(--action)]'
                    : 'border-l-transparent hover:bg-[var(--g-main)]'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="text-[15px] font-medium text-[var(--ink)] truncate">
                    {item.title}
                  </div>
                  <div className="text-[13px] text-[var(--muted)] truncate mt-0.5">{item.meta}</div>
                </div>
                <span className="font-mono text-[13px] text-[var(--muted)] shrink-0 pt-0.5">
                  {item.group}
                </span>
              </button>
            ))
          )}
        </div>

        <div className="px-4 py-2.5 bg-[var(--g-main)] border-t border-[var(--line)] flex items-center justify-between text-[13px] text-[var(--muted)]">
          <span>↑↓ di chuyển · Enter mở · Esc đóng</span>
          <span className="font-mono">Ctrl+K</span>
        </div>
      </div>
    </div>
  );
}
