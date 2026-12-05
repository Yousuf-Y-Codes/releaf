import React, { useEffect } from 'react';
import { BookOpen, X } from 'lucide-react';
import { BUDGET_TIERS } from '../data/oakvilleData';
import type { AppMode, BasemapMode, BudgetTier } from '../types/sketch';

interface SettingsModalProps {
  isOpen: boolean;
  appMode: AppMode;
  basemap: BasemapMode;
  showZones: boolean;
  strictZoning: boolean;
  budgetTier: BudgetTier;
  customBudgetCad: number | null;
  enforceBudgetCap: boolean;
  onChangeAppMode: (mode: AppMode) => void;
  onChangeBasemap: (basemap: BasemapMode) => void;
  onToggleZones: (v: boolean) => void;
  onToggleStrictZoning: (v: boolean) => void;
  onSelectBudgetTier: (tierId: string) => void;
  onChangeCustomBudget: (amount: number | null) => void;
  onToggleEnforceBudget: (v: boolean) => void;
  onOpenTutorial: () => void;
  onClose: () => void;
}

function formatCad(amount: number): string {
  return new Intl.NumberFormat('en-CA', {
    style: 'currency',
    currency: 'CAD',
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
}

/**
 * Built directly on top of Yousuf's hand-drawn `settings_screen.png`!
 * The top ~24% displays the hand-drawn "Settings" header & gear;
 * all interactive ReLeaf controls sit cleanly in the parchment body below.
 */
export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  appMode,
  basemap,
  showZones,
  strictZoning,
  budgetTier,
  customBudgetCad,
  enforceBudgetCap,
  onChangeAppMode,
  onChangeBasemap,
  onToggleZones,
  onToggleStrictZoning,
  onSelectBudgetTier,
  onChangeCustomBudget,
  onToggleEnforceBudget,
  onOpenTutorial,
  onClose,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const activeBudgetCad = customBudgetCad ?? budgetTier.budgetCad;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-[640px] aspect-[4/3] animate-gentle-pop shadow-2xl overflow-hidden"
        style={{
          backgroundImage: "url('/art/ui/settings_screen.png')",
          backgroundSize: '100% 100%',
          backgroundRepeat: 'no-repeat',
        }}
      >
        {/* Close button tucked neatly in far top-right corner, clear of the hand-drawn gear */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Settings"
          className="hd-btn absolute top-[4.5%] right-[3.5%] w-8 h-8 flex items-center justify-center cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Controls laid cleanly inside the parchment body below the hand-drawn "Settings" divider */}
        <div className="absolute inset-x-[4.5%] top-[27.5%] bottom-[5%] overflow-y-auto studio-scroll px-3.5 py-1.5 space-y-2.5">
          {/* Row 1: Game Mode */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#6f3b16]/20">
            <div>
              <div className="font-display text-lg font-bold text-[#3a200d] leading-none">
                Sketch Mode
              </div>
              <div className="text-[11px] text-[#6f4420] font-semibold">
                Playground has no spending cap; Budget Mode sets a real CAD limit
              </div>
            </div>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => onChangeAppMode('playground')}
                className={`px-3 py-1 text-xs font-extrabold cursor-pointer ${
                  appMode === 'playground' ? 'hd-btn-pressed' : 'hd-btn'
                }`}
              >
                Playground
              </button>
              <button
                type="button"
                onClick={() => onChangeAppMode('budget')}
                className={`px-3 py-1 text-xs font-extrabold cursor-pointer ${
                  appMode === 'budget' ? 'hd-btn-pressed' : 'hd-btn'
                }`}
              >
                Budget Mode
              </button>
            </div>
          </div>

          {/* Row 2: Map View */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#6f3b16]/20">
            <div>
              <div className="font-display text-lg font-bold text-[#3a200d] leading-none">
                Map Style
              </div>
              <div className="text-[11px] text-[#6f4420] font-semibold">
                Blueprint works 100% offline with zero Wi-Fi
              </div>
            </div>
            <div className="flex gap-1.5">
              {(
                [
                  { id: 'satellite', label: 'Satellite' },
                  { id: 'street', label: 'Street' },
                  { id: 'blueprint', label: 'Blueprint' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChangeBasemap(opt.id)}
                  className={`px-2.5 py-1 text-xs font-extrabold cursor-pointer ${
                    basemap === opt.id ? 'hd-btn-pressed' : 'hd-btn'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Row 3: Smart Zoning & Highlighting */}
          <div className="grid grid-cols-2 gap-2.5 pb-2 border-b border-[#6f3b16]/20">
            <div className="flex items-center justify-between gap-2">
              <span className="font-display text-base font-bold text-[#3a200d]">
                Show Map Zones
              </span>
              <button
                type="button"
                onClick={() => onToggleZones(!showZones)}
                className={`px-3 py-1 text-xs font-extrabold cursor-pointer ${
                  showZones ? 'hd-btn-pressed' : 'hd-btn'
                }`}
              >
                {showZones ? 'ON' : 'OFF'}
              </button>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="font-display text-base font-bold text-[#3a200d]">
                Smart Zoning
              </span>
              <button
                type="button"
                onClick={() => onToggleStrictZoning(!strictZoning)}
                className={`px-3 py-1 text-xs font-extrabold cursor-pointer ${
                  strictZoning ? 'hd-btn-pressed' : 'hd-btn'
                }`}
              >
                {strictZoning ? 'ON' : 'FREE'}
              </button>
            </div>
          </div>

          {/* Row 4: Budget Controls (Visible in Budget Mode) */}
          {appMode === 'budget' && (
            <div className="space-y-2 pb-2 border-b border-[#6f3b16]/20">
              <div className="flex items-center justify-between">
                <span className="font-display text-base font-bold text-[#3a200d]">
                  Oakville Budget Cap
                </span>
                <span className="font-mono text-xs font-bold text-[#24633c]">
                  {formatCad(activeBudgetCad)}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {BUDGET_TIERS.map((tier) => {
                  const active = customBudgetCad === null && budgetTier.id === tier.id;
                  return (
                    <button
                      key={tier.id}
                      type="button"
                      onClick={() => {
                        onChangeCustomBudget(null);
                        onSelectBudgetTier(tier.id);
                      }}
                      className={`px-2.5 py-1 text-xs font-mono font-bold cursor-pointer ${
                        active ? 'hd-btn-pressed' : 'hd-btn'
                      }`}
                    >
                      {formatCad(tier.budgetCad)}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => onToggleEnforceBudget(!enforceBudgetCap)}
                  className={`ml-auto px-2.5 py-1 text-xs font-extrabold cursor-pointer ${
                    enforceBudgetCap ? 'hd-btn-pressed' : 'hd-btn'
                  }`}
                >
                  Hard Cap: {enforceBudgetCap ? 'ON' : 'OFF'}
                </button>
              </div>
              <input
                type="range"
                min={5000}
                max={350000}
                step={5000}
                value={activeBudgetCad}
                onChange={(e) => onChangeCustomBudget(Number(e.target.value))}
                className="w-full wood-slider"
              />
            </div>
          )}

          {/* Row 5: Tutorial & Done */}
          <div className="flex items-center justify-between pt-1">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenTutorial();
              }}
              className="hd-btn px-3 py-1.5 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5" />
              Replay Guided Tour
            </button>
            <button
              type="button"
              onClick={onClose}
              className="hd-btn px-4 py-1.5 text-xs font-extrabold cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
