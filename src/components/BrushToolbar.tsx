import React from 'react';
import {
  Eraser,
  Hand,
  PenTool,
  Redo2,
  Sparkles,
  Trash2,
  Undo2,
} from 'lucide-react';
import { BRUSHES, BRUSH_ORDER } from '../data/oakvilleData';
import type { AppMode, BrushId, InteractionMode } from '../types/sketch';
import { ArtIcon } from './ArtIcon';

interface BrushToolbarProps {
  appMode: AppMode;
  interactionMode: InteractionMode;
  activeBrush: BrushId;
  brushWidthMeters: number;
  canUndo: boolean;
  canRedo: boolean;
  hasStrokes: boolean;
  onChangeInteraction: (mode: InteractionMode) => void;
  onSelectBrush: (brushId: BrushId) => void;
  onChangeBrushWidth: (meters: number) => void;
  onUndo: () => void;
  onRedo: () => void;
  onClear: () => void;
  onLoadSample: () => void;
}

export const BrushToolbar: React.FC<BrushToolbarProps> = ({
  appMode,
  interactionMode,
  activeBrush,
  brushWidthMeters,
  canUndo,
  canRedo,
  hasStrokes,
  onChangeInteraction,
  onSelectBrush,
  onChangeBrushWidth,
  onUndo,
  onRedo,
  onClear,
  onLoadSample,
}) => {
  const dotPreviewPx = Math.max(8, Math.min(18, Math.round(brushWidthMeters * 0.72)));

  return (
    <div className="fixed bottom-3 left-1/2 -translate-x-1/2 z-30 max-w-[calc(100vw-24px)]">
      <div
        data-tour="brush-dock"
        className="hd-bar px-2.5 py-1.5 flex flex-wrap items-center justify-center gap-2"
      >
        {/* Hand-Drawn Tool Buttons (Swap to real pressed-down wood texture when active!) */}
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onChangeInteraction('draw')}
            title="Draw with stylus or mouse (D)"
            className={`flex items-center gap-1 px-2.5 py-1.5 text-xs font-extrabold cursor-pointer ${
              interactionMode === 'draw' ? 'hd-btn-pressed' : 'hd-btn'
            }`}
          >
            <PenTool className="w-3.5 h-3.5 text-[#24633c]" />
            <span className="hidden md:inline font-display text-sm leading-none">Draw</span>
          </button>
          <button
            type="button"
            onClick={() => onChangeInteraction('erase')}
            title="Erase stroke (E)"
            className={`flex items-center gap-1 px-2.5 py-1.5 text-xs font-extrabold cursor-pointer ${
              interactionMode === 'erase' ? 'hd-btn-pressed' : 'hd-btn'
            }`}
          >
            <Eraser className="w-3.5 h-3.5 text-rose-700" />
            <span className="hidden md:inline font-display text-sm leading-none">Erase</span>
          </button>
          <button
            type="button"
            onClick={() => onChangeInteraction('pan')}
            title="Move map (P) — or hold Space / right-drag anytime"
            className={`flex items-center gap-1 px-2.5 py-1.5 text-xs font-extrabold cursor-pointer ${
              interactionMode === 'pan' ? 'hd-btn-pressed' : 'hd-btn'
            }`}
          >
            <Hand className="w-3.5 h-3.5 text-[#6f3b16]" />
            <span className="hidden md:inline font-display text-sm leading-none">Move</span>
          </button>
        </div>

        <div className="hidden sm:block h-8 w-[2px] bg-[#6f3b16]/25 rounded-full" />

        {/* 5 Hand-Drawn Stitched Wood Brush Buttons */}
        <div className="flex items-center gap-1.5">
          {BRUSH_ORDER.map((id, idx) => {
            const brush = BRUSHES[id];
            const isSelected = activeBrush === id && interactionMode === 'draw';
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelectBrush(id)}
                title={`${brush.name} — ${brush.tagline}`}
                className={`relative flex flex-col items-center justify-center px-2 py-1 min-w-[66px] cursor-pointer ${
                  isSelected ? 'hd-btn-pressed -translate-y-0.5' : 'hd-btn'
                }`}
              >
                <span className="absolute top-0 left-0.5 text-[9px] font-mono font-bold text-[#6f3b16]">
                  {idx + 1}
                </span>

                <ArtIcon artKey={id} className="w-7 h-7" alt={brush.name} />

                <span className="font-display text-[13px] font-bold text-[#3a200d] leading-none mt-0.5 whitespace-nowrap">
                  {brush.shortName}
                </span>

                {appMode === 'budget' && (
                  <span className="text-[9px] font-mono font-bold text-[#24633c] leading-none mt-0.5 tabular-nums">
                    ${brush.costCadPerUnit}/{brush.unitLabel}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="hidden sm:block h-8 w-[2px] bg-[#6f3b16]/25 rounded-full" />

        {/* Ground-Scale Brush Size */}
        <div className="hd-card flex items-center gap-2 px-2.5 py-1.5">
          <div className="w-5 h-5 flex items-center justify-center shrink-0">
            <span
              className="rounded-full transition-all duration-150"
              style={{
                width: `${dotPreviewPx}px`,
                height: `${dotPreviewPx}px`,
                backgroundColor: `${BRUSHES[activeBrush].color}77`,
                border: `1.5px solid ${BRUSHES[activeBrush].color}`,
              }}
            />
          </div>
          <input
            type="range"
            min={3}
            max={24}
            step={1}
            value={brushWidthMeters}
            onChange={(e) => onChangeBrushWidth(Number(e.target.value))}
            aria-label="Brush width in meters"
            className="w-16 wood-slider cursor-pointer"
          />
          <span className="text-[11px] font-mono font-bold text-[#3a200d] w-7 text-right tabular-nums">
            {brushWidthMeters}m
          </span>
        </div>

        {/* History + Sample */}
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo}
            title="Undo (Ctrl+Z)"
            className="hd-btn p-1.5 disabled:opacity-40 cursor-pointer"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onRedo}
            disabled={!canRedo}
            title="Redo (Ctrl+Y)"
            className="hd-btn p-1.5 disabled:opacity-40 cursor-pointer"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onClear}
            disabled={!hasStrokes}
            title="Clear all strokes"
            className="hd-btn p-1.5 text-rose-800 disabled:opacity-40 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onLoadSample}
            title="Load sample Oakville redesign"
            className="hd-btn ml-0.5 inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-extrabold text-[#1e5734] cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span className="hidden md:inline font-display text-sm leading-none">Sample</span>
          </button>
        </div>
      </div>
    </div>
  );
};
