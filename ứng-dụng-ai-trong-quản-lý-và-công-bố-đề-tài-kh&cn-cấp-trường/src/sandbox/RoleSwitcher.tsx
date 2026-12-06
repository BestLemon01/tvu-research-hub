import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import type { SimulatedAccount, UserRoleKey } from '../types/academic';

interface RoleSwitcherProps {
  accounts: SimulatedAccount[];
  value: UserRoleKey;
  onChange: (role: UserRoleKey) => void;
}

// Custom listbox: native <select> popups ignore the sidebar theme on Windows.
export function RoleSwitcher({ accounts, value, onChange }: RoleSwitcherProps) {
  const [open, setOpen] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const selected = accounts.find((a) => a.role === value) ?? accounts[0];

  useEffect(() => {
    if (!open) return;
    setActiveIdx(Math.max(0, accounts.findIndex((a) => a.role === value)));
    const onPointerDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [open, accounts, value]);

  const choose = (role: UserRoleKey) => {
    setOpen(false);
    if (role !== value) onChange(role);
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (!open) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        setOpen(true);
      }
      return;
    }
    if (e.key === 'Escape') {
      e.preventDefault();
      setOpen(false);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIdx((i) => (i + 1) % accounts.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIdx((i) => (i - 1 + accounts.length) % accounts.length);
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      choose(accounts[activeIdx].role);
    } else if (e.key === 'Tab') {
      setOpen(false);
    }
  };

  return (
    <div ref={rootRef} className="relative">
      <button
        id="sb-role-select"
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls="sb-role-listbox"
        onClick={(e) => {
          // detail 0 = keyboard-synthesized click; Enter/Space are handled in onKeyDown
          if (e.detail === 0) return;
          setOpen((o) => !o);
        }}
        onKeyDown={onKeyDown}
        className="w-full min-h-[36px] px-3 inline-flex items-center justify-between gap-2 rounded-[var(--r-sm)] bg-white text-[13px] text-[#16202E] border border-white/40 hover:border-white cursor-pointer"
      >
        <span className="truncate">{selected?.roleLabel}</span>
        <ChevronDown
          className={`w-4 h-4 shrink-0 text-[var(--brand-600)] transition-transform ${open ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <ul
          id="sb-role-listbox"
          role="listbox"
          aria-labelledby="sb-role-select"
          className="absolute left-0 right-0 bottom-full mb-1.5 z-50 py-1 rounded-[var(--r-md)] bg-white border border-[var(--brand-200)] shadow-[0_8px_24px_rgba(23,54,90,0.22)] max-h-72 overflow-y-auto"
        >
          {accounts.map((acc, idx) => {
            const isSelected = acc.role === value;
            const isActive = idx === activeIdx;
            return (
              <li
                key={acc.id}
                role="option"
                aria-selected={isSelected}
                onMouseEnter={() => setActiveIdx(idx)}
                onClick={() => choose(acc.role)}
                className={`flex items-center gap-2 px-3 py-2 text-[13px] cursor-pointer ${
                  isActive ? 'bg-[var(--brand-50)]' : ''
                } ${isSelected ? 'text-[var(--brand-700)] font-medium' : 'text-[#16202E]'}`}
              >
                <Check
                  className={`w-3.5 h-3.5 shrink-0 ${isSelected ? 'text-[var(--brand-600)]' : 'invisible'}`}
                  aria-hidden="true"
                />
                <span className="truncate">{acc.roleLabel}</span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
