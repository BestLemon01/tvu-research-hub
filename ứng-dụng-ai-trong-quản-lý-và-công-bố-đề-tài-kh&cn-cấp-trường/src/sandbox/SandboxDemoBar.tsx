import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Volume2, VolumeX, X } from 'lucide-react';
import type { SandboxDemoStep } from './sandboxData';

interface SandboxDemoBarProps {
  steps: SandboxDemoStep[];
  currentIndex: number;
  onPrev: () => void;
  onNext: () => void;
  onExit: () => void;
}

export function SandboxDemoBar({
  steps,
  currentIndex,
  onPrev,
  onNext,
  onExit,
}: SandboxDemoBarProps) {
  const [audioOn, setAudioOn] = useState(false);
  const current = steps[currentIndex];

  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    if (audioOn && current?.speechText) {
      const utter = new SpeechSynthesisUtterance(current.speechText);
      utter.lang = 'vi-VN';
      utter.rate = 1.05;
      window.speechSynthesis.speak(utter);
    }
    return () => {
      window.speechSynthesis.cancel();
    };
  }, [audioOn, current]);

  if (!current) return null;

  return (
    <aside
      aria-label="Trình hướng dẫn trải nghiệm 9 bước"
      className="fixed bottom-4 left-4 right-4 lg:left-[268px] lg:right-6 z-40 bg-[var(--ink)] text-[var(--g-main)] border border-white/15 rounded-[10px] p-4 space-y-2.5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3 min-w-0">
          <span className="font-mono text-[13px] text-[var(--g-alt)]/75 shrink-0 tabular-nums">
            Bước {current.stepNumber}/{steps.length}
          </span>
          <span className="text-[14px] font-medium text-white truncate">{current.title}</span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setAudioOn((v) => !v)}
            className="inline-flex items-center gap-1.5 min-h-[34px] px-3 rounded-[6px] border border-white/20 text-[13px] text-[var(--g-main)] hover:bg-white/10 cursor-pointer"
            title={audioOn ? 'Tắt giọng đọc thuyết minh' : 'Bật giọng đọc thuyết minh tiếng Việt'}
          >
            {audioOn ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            <span>{audioOn ? 'Đang đọc' : 'Âm thanh'}</span>
          </button>

          <button
            type="button"
            disabled={currentIndex === 0}
            onClick={onPrev}
            className="inline-flex items-center gap-1 min-h-[34px] px-3 rounded-[6px] border border-white/20 text-[13px] text-[var(--g-main)] hover:bg-white/10 disabled:opacity-40 cursor-pointer"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span>Trước</span>
          </button>

          <button
            type="button"
            disabled={currentIndex >= steps.length - 1}
            onClick={onNext}
            className="inline-flex items-center gap-1 min-h-[34px] px-3.5 rounded-[6px] bg-[var(--g-main)] text-[var(--ink)] font-medium text-[13px] hover:bg-white disabled:opacity-40 cursor-pointer"
          >
            <span>Tiếp</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={onExit}
            aria-label="Đóng trình hướng dẫn"
            className="w-9 h-9 inline-flex items-center justify-center rounded-[6px] text-[var(--g-main)]/75 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      <p className="text-[13px] text-[var(--g-alt)] font-medium">{current.actionSummary}</p>
      <p className="text-[14px] text-[var(--g-alt)]/80 leading-relaxed">{current.annotation}</p>
    </aside>
  );
}
