import { useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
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
      aria-label="Trình hướng dẫn Demo Sandbox"
      className="fixed bottom-4 left-4 right-4 lg:left-72 lg:right-6 z-40 bg-slate-900 text-white border border-slate-700 rounded-xl shadow-xl p-4 space-y-2.5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="px-2 py-0.5 rounded bg-amber-400/20 text-amber-300 font-mono text-[11px] font-semibold shrink-0">
            DEMO SANDBOX · BƯỚC {current.stepNumber}/{steps.length}
          </span>
          <span className="text-xs font-semibold truncate">{current.title}</span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setAudioOn((v) => !v)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] text-slate-200"
            title={audioOn ? 'Tắt giọng đọc thuyết minh' : 'Bật giọng đọc thuyết minh tiếng Việt'}
          >
            {audioOn ? <Volume2 className="w-3.5 h-3.5 text-emerald-400" /> : <VolumeX className="w-3.5 h-3.5 text-slate-400" />}
            <span>{audioOn ? 'Đang đọc' : 'Audio'}</span>
          </button>

          <button
            type="button"
            disabled={currentIndex === 0}
            onClick={onPrev}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-xs"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span>Trước</span>
          </button>

          <button
            type="button"
            disabled={currentIndex >= steps.length - 1}
            onClick={onNext}
            className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-40 text-xs font-semibold"
          >
            <span>Tiếp</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={onExit}
            aria-label="Đóng trình hướng dẫn Demo"
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      <p className="text-[11px] text-blue-300 font-medium">{current.actionSummary}</p>
      <p className="text-xs text-slate-200 leading-relaxed">{current.annotation}</p>
    </aside>
  );
}
