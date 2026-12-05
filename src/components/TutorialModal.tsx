import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Sparkles,
  X,
} from 'lucide-react';
import { ArtIcon } from './ArtIcon';

interface TutorialModalProps {
  isOpen: boolean;
  strokeCount: number;
  drawnStrokeSeq: number;
  onStepChange?: (stepId: TourStepId | null) => void;
  onClose: () => void;
  onLoadSample: () => void;
}

export type TourStepId = 'site' | 'brushes' | 'canvas' | 'impact' | 'actions';

interface TourStep {
  id: TourStepId;
  selector: string | null; // null = computed open map stage
  preferredSide: 'bottom-left' | 'top' | 'right-of-map' | 'left' | 'bottom-right';
  title: string;
  body: string;
  hint: string;
  padding: number;
}

const STEPS: TourStep[] = [
  {
    id: 'site',
    selector: '[data-tour="site-picker"]',
    preferredSide: 'bottom-left',
    title: 'Pick an Oakville site',
    body: 'Switch between Iroquois Ridge HS, Oakville GO, and Kerr Village anytime. Each map loads real OpenStreetMap buildings, roads, and lots.',
    hint: 'Click the dropdown to explore sites, or hit Next.',
    padding: 8,
  },
  {
    id: 'brushes',
    selector: '[data-tour="brush-dock"]',
    preferredSide: 'top',
    title: 'Choose an eco-brush',
    body: 'Pick Trees, Rain Gardens, Bike Lanes, Food Gardens, or Solar below—along with Draw, Erase, Move, brush width, and Undo.',
    hint: 'Try clicking any brush inside the highlight!',
    padding: 8,
  },
  {
    id: 'canvas',
    selector: null,
    preferredSide: 'right-of-map',
    title: 'Sketch straight on the street',
    body: 'Paint over glowing green areas for the best fit—red-hatched roofs and active traffic lanes stay protected.',
    hint: 'Draw a quick stroke right on the highlighted map, or press Next.',
    padding: 0,
  },
  {
    id: 'impact',
    selector: '[data-tour="impact-panel"]',
    preferredSide: 'left',
    title: 'Watch live impact & CAD cost',
    body: 'Every stroke updates Oakville’s 40% canopy progress, street cooling, storm runoff, and estimated CAD cost in real time.',
    hint: 'Switch tabs inside the panel for Mode & Details.',
    padding: 8,
  },
  {
    id: 'actions',
    selector: '[data-tour="top-actions"]',
    preferredSide: 'bottom-right',
    title: 'Compare, customize & export',
    body: 'Flip between Playground and Budget Mode, slide Compare for Before/After, change map styles in Settings, or Export a 1-page proposal.',
    hint: 'You can replay this guide anytime from the Tutorial button.',
    padding: 8,
  },
];

interface Rect {
  left: number;
  top: number;
  width: number;
  height: number;
  right: number;
  bottom: number;
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function computeSpotlightRect(step: TourStep): Rect {
  const vw = window.innerWidth;
  const vh = window.innerHeight;

  if (step.selector) {
    const el = document.querySelector<HTMLElement>(step.selector);
    if (el) {
      const r = el.getBoundingClientRect();
      const pad = step.padding;
      const left = clamp(r.left - pad, 4, vw - 4);
      const top = clamp(r.top - pad, 4, vh - 4);
      const right = clamp(r.right + pad, left + 20, vw - 4);
      const bottom = clamp(r.bottom + pad, top + 20, vh - 4);
      return {
        left,
        top,
        right,
        bottom,
        width: right - left,
        height: bottom - top,
      };
    }
  }

  // Open map stage cutout: cleanly frames the live Oakville map between floating bars & legend
  const rightPanel = document.querySelector<HTMLElement>('[data-tour="impact-panel"]');
  const rightReserve =
    vw >= 900
      ? Math.max(380, rightPanel ? vw - rightPanel.getBoundingClientRect().left + 16 : 380)
      : 20;
  const top = 80;
  const bottom = Math.max(top + 180, vh - 116);
  const left = vw >= 900 ? 140 : 16;
  const right = Math.max(left + 220, vw - rightReserve);

  return {
    left,
    top,
    right,
    bottom,
    width: right - left,
    height: bottom - top,
  };
}

export const TutorialModal: React.FC<TutorialModalProps> = ({
  isOpen,
  strokeCount,
  drawnStrokeSeq,
  onStepChange,
  onClose,
  onLoadSample,
}) => {
  const [stepIdx, setStepIdx] = useState(0);
  const [rect, setRect] = useState<Rect | null>(null);
  const [hasMeasured, setHasMeasured] = useState(false);
  const [drewDuringCanvasStep, setDrewDuringCanvasStep] = useState(false);
  const canvasStartSeqRef = useRef(drawnStrokeSeq);
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [cardSize, setCardSize] = useState({ width: 332, height: 220 });

  const currentStep = STEPS[stepIdx];

  // Reset cleanly when opened
  useEffect(() => {
    if (isOpen) {
      setStepIdx(0);
      setHasMeasured(false);
      setDrewDuringCanvasStep(false);
      canvasStartSeqRef.current = drawnStrokeSeq;
    } else {
      onStepChange?.(null);
    }
  }, [isOpen]); // eslint-disable-line react-hooks/exhaustive-deps

  // Notify parent of active step & snapshot drawnStrokeSeq when entering Step 3 ('canvas')
  useEffect(() => {
    if (!isOpen) return;
    onStepChange?.(currentStep.id);
    if (currentStep.id === 'canvas') {
      canvasStartSeqRef.current = drawnStrokeSeq;
      setDrewDuringCanvasStep(false);
    }
  }, [isOpen, currentStep.id, onStepChange]); // eslint-disable-line react-hooks/exhaustive-deps

  // Celebrate ONLY when the user actually draws a new stroke during Step 3!
  useEffect(() => {
    if (!isOpen || currentStep.id !== 'canvas') return;
    if (drawnStrokeSeq > canvasStartSeqRef.current) {
      setDrewDuringCanvasStep(true);
    }
  }, [isOpen, currentStep.id, drawnStrokeSeq]);

  const measure = useCallback(() => {
    if (!isOpen) return;
    const targetRect = computeSpotlightRect(STEPS[stepIdx]);
    setRect(targetRect);
    if (cardRef.current) {
      const cr = cardRef.current.getBoundingClientRect();
      if (cr.width > 0 && cr.height > 0) {
        setCardSize((prev) =>
          Math.abs(prev.width - cr.width) > 1 || Math.abs(prev.height - cr.height) > 1
            ? { width: cr.width, height: cr.height }
            : prev,
        );
      }
    }
  }, [isOpen, stepIdx]);

  // Measure target immediately + after layout settles (e.g. Impact panel uncollapsing)
  useLayoutEffect(() => {
    if (!isOpen) return;
    measure();
    const raf = window.requestAnimationFrame(() => {
      measure();
      setHasMeasured(true);
    });
    const t = window.setTimeout(measure, 120);
    window.addEventListener('resize', measure);
    return () => {
      window.cancelAnimationFrame(raf);
      window.clearTimeout(t);
      window.removeEventListener('resize', measure);
    };
  }, [isOpen, measure, drewDuringCanvasStep, strokeCount]);

  // Track dynamic card height changes cleanly via ResizeObserver
  useEffect(() => {
    if (!isOpen || !cardRef.current || typeof ResizeObserver === 'undefined') return;
    const el = cardRef.current;
    const ro = new ResizeObserver(() => {
      const { width, height } = el.getBoundingClientRect();
      if (width > 0 && height > 0) {
        setCardSize((prev) =>
          Math.abs(prev.width - width) > 1 || Math.abs(prev.height - height) > 1
            ? { width, height }
            : prev,
        );
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [isOpen, rect !== null]); // eslint-disable-line react-hooks/exhaustive-deps

  // Keyboard navigation (Escape always works; Arrows yield when focused on <input>/<select>)
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLSelectElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        setStepIdx((i) => Math.min(STEPS.length - 1, i + 1));
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setStepIdx((i) => Math.max(0, i - 1));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !rect) return null;

  const step = currentStep;
  const isFirst = stepIdx === 0;
  const isLast = stepIdx === STEPS.length - 1;

  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const gap = 16;
  const margin = 12;
  const cw = Math.min(336, vw - margin * 2);
  const ch = cardSize.height;

  // Position the stitched-wood guide card cleanly beside the spotlight without obscuring it
  let cardLeft = margin;
  let cardTop = margin;

  switch (step.preferredSide) {
    case 'bottom-left':
      cardLeft = clamp(rect.left, margin, vw - cw - margin);
      cardTop = clamp(rect.bottom + gap, margin, vh - ch - margin);
      break;
    case 'top':
      cardLeft = clamp(rect.left + rect.width / 2 - cw / 2, margin, vw - cw - margin);
      cardTop = clamp(rect.top - ch - gap, margin, vh - ch - margin);
      break;
    case 'right-of-map':
      if (vw >= 900 && rect.right + gap + cw <= vw - margin) {
        // Sits neatly over the dimmed right-hand scrim, leaving 100% of the map cutout open!
        cardLeft = rect.right + gap;
        cardTop = clamp(rect.top + 24, margin, vh - ch - margin);
      } else {
        // Narrow viewport fallback: bottom-center above the dock
        cardLeft = clamp((vw - cw) / 2, margin, vw - cw - margin);
        cardTop = clamp(vh - ch - 18, margin, vh - ch - margin);
      }
      break;
    case 'left':
      if (rect.left - cw - gap >= margin) {
        cardLeft = rect.left - cw - gap;
        cardTop = clamp(rect.top + 36, margin, vh - ch - margin);
      } else {
        cardLeft = clamp((vw - cw) / 2, margin, vw - cw - margin);
        cardTop = clamp(vh - ch - 20, margin, vh - ch - margin);
      }
      break;
    case 'bottom-right':
      cardLeft = clamp(rect.right - cw, margin, vw - cw - margin);
      cardTop = clamp(rect.bottom + gap, margin, vh - ch - margin);
      break;
  }

  const transitionCls = hasMeasured ? 'transition-all duration-300 ease-out' : '';

  return (
    <div
      className="fixed inset-0 z-50 pointer-events-none"
      role="dialog"
      aria-modal="false"
      aria-label="ReLeaf Interactive Guide"
    >
      {/* 4 Translucent Scrim Panels Around the Cutout (Leaves the Highlighted Control 100% Interactive!) */}
      <div
        className={`fixed left-0 right-0 top-0 bg-[#201309]/52 backdrop-blur-[1px] pointer-events-auto ${transitionCls}`}
        style={{ height: `${Math.max(0, rect.top)}px` }}
      />
      <div
        className={`fixed left-0 right-0 bottom-0 bg-[#201309]/52 backdrop-blur-[1px] pointer-events-auto ${transitionCls}`}
        style={{ top: `${Math.min(vh, rect.bottom)}px` }}
      />
      <div
        className={`fixed left-0 bg-[#201309]/52 backdrop-blur-[1px] pointer-events-auto ${transitionCls}`}
        style={{
          top: `${rect.top}px`,
          height: `${rect.height}px`,
          width: `${Math.max(0, rect.left)}px`,
        }}
      />
      <div
        className={`fixed right-0 bg-[#201309]/52 backdrop-blur-[1px] pointer-events-auto ${transitionCls}`}
        style={{
          top: `${rect.top}px`,
          height: `${rect.height}px`,
          left: `${Math.min(vw, rect.right)}px`,
        }}
      />

      {/* Crisp Glowing Spotlight Frame Around the Active UI Region */}
      <div
        className={`fixed rounded-xl pointer-events-none ${transitionCls}`}
        style={{
          left: `${rect.left}px`,
          top: `${rect.top}px`,
          width: `${rect.width}px`,
          height: `${rect.height}px`,
          border: '3px solid #fff7e4',
          boxShadow:
            '0 0 0 3px rgba(110, 59, 22, 0.55), 0 0 28px rgba(255, 241, 198, 0.48)',
        }}
      />

      {/* Compact Anchored Hand-Drawn Guide Card */}
      <div
        ref={cardRef}
        className={`fixed pointer-events-auto hd-panel p-3.5 ${transitionCls}`}
        style={{
          left: `${cardLeft}px`,
          top: `${cardTop}px`,
          width: `${cw}px`,
        }}
      >
        {/* Header: Leaf mark + Step count + Skip/Close */}
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-1.5">
            <ArtIcon artKey="logo" className="w-5 h-5 shrink-0" alt="ReLeaf" />
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#24633c]">
              Quick Tour • {stepIdx + 1} / {STEPS.length}
            </span>
          </div>
          <div className="flex items-center gap-1">
            {!isLast && (
              <button
                type="button"
                onClick={onClose}
                className="text-[11px] font-extrabold text-[#6f4420] hover:text-[#2b1506] px-1.5 py-0.5 cursor-pointer"
              >
                Skip
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close guide"
              className="hd-btn w-6 h-6 flex items-center justify-center cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Concise Title + Body */}
        <h2 className="text-[21px] font-bold font-display text-[#3a200d] leading-tight">
          {step.title}
        </h2>
        <p className="text-[12.5px] text-[#4a2b10] leading-relaxed font-semibold mt-1">
          {step.body}
        </p>

        {/* Live Action Hint (Celebrates when you draw a real stroke on Step 3!) */}
        <div
          className={`mt-2.5 px-2.5 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1.5 ${
            step.id === 'canvas' && drewDuringCanvasStep
              ? 'bg-[#dcfce7] border border-[#24633c]/40 text-[#1c5231]'
              : 'hd-card text-[#5c3515]'
          }`}
        >
          {step.id === 'canvas' && drewDuringCanvasStep ? (
            <>
              <CheckCircle2 className="w-3.5 h-3.5 text-[#24633c] shrink-0" />
              <span>Nice stroke! Click Next to see your live Oakville numbers.</span>
            </>
          ) : (
            <span>{step.hint}</span>
          )}
        </div>

        {/* Step Dots + Clear Primary / Secondary Buttons */}
        <div className="flex items-center justify-between gap-2 mt-3 pt-2 border-t border-[#6e3b16]/20">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
              disabled={isFirst}
              className="hd-btn inline-flex items-center gap-1 px-2.5 py-1 text-xs font-extrabold disabled:opacity-35 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back
            </button>
            <div className="flex items-center gap-1" aria-label="Tour progress">
              {STEPS.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setStepIdx(idx)}
                  aria-label={`Step ${idx + 1}: ${s.title}`}
                  className={`h-2 rounded-full transition-all cursor-pointer ${
                    idx === stepIdx ? 'w-5 bg-[#24633c]' : 'w-2 bg-[#b89566] hover:bg-[#9c7848]'
                  }`}
                />
              ))}
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {isLast && strokeCount === 0 && (
              <button
                type="button"
                onClick={() => {
                  onLoadSample();
                  onClose();
                }}
                className="hd-btn inline-flex items-center gap-1 px-2.5 py-1 text-xs font-extrabold cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#24633c]" />
                Sample
              </button>
            )}
            {!isLast ? (
              <button
                type="button"
                onClick={() => setStepIdx((i) => Math.min(STEPS.length - 1, i + 1))}
                className="hd-btn-primary inline-flex items-center gap-1 px-3.5 py-1 text-xs font-extrabold cursor-pointer"
              >
                Next
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="hd-btn-primary inline-flex items-center gap-1 px-3.5 py-1 text-xs font-extrabold cursor-pointer"
              >
                Done
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
