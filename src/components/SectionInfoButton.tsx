import React, { useEffect, useId, useRef, useState } from 'react';
import { Info, X } from 'lucide-react';

interface SectionInfoButtonProps {
  title: string;
  summary: string;
  formula?: string;
  points?: string[];
}

export const SectionInfoButton: React.FC<SectionInfoButtonProps> = ({
  title,
  summary,
  formula,
  points,
}) => {
  const [open, setOpen] = useState(false);
  const popoverId = useId();
  const wrapperRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  return (
    <div ref={wrapperRef} className="relative inline-flex items-center">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-controls={popoverId}
        aria-label={`About ${title}`}
        title={`What does ${title} show?`}
        className={`w-6 h-6 inline-flex items-center justify-center rounded-full border transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-200 ${
          open
            ? 'bg-slate-200 text-slate-950 border-slate-200'
            : 'bg-slate-900/80 text-slate-400 border-slate-700/80 hover:text-white hover:border-slate-500'
        }`}
      >
        <Info className="w-3.5 h-3.5" />
      </button>

      {open && (
        <div
          id={popoverId}
          role="dialog"
          aria-label={`${title} explanation`}
          className="absolute left-0 sm:left-auto sm:right-0 top-full mt-2 z-40 w-[290px] sm:w-[340px] rounded-xl bg-[#0B1120] border border-slate-700/90 p-4 shadow-2xl shadow-black/70 text-left"
        >
          <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-slate-800/80">
            <h3 className="text-xs font-semibold text-white leading-snug">
              {title}
            </h3>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close explanation"
              className="text-slate-400 hover:text-white transition-colors p-0.5 rounded"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <p className="text-xs text-slate-300 leading-relaxed mt-2.5">
            {summary}
          </p>

          {points && points.length > 0 && (
            <ul className="mt-2.5 space-y-1.5 text-[11.5px] text-slate-400 leading-relaxed">
              {points.map((pt, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="text-slate-500 font-mono select-none">–</span>
                  <span>{pt}</span>
                </li>
              ))}
            </ul>
          )}

          {formula && (
            <div className="mt-3 pt-2.5 border-t border-slate-800/80 font-mono text-[11px] text-slate-200">
              {formula}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
