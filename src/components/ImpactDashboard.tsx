import React, { useEffect, useState } from 'react';
import {
  Award,
  BarChart3,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CloudRain,
  Coins,
  Info,
  Leaf,
  Lock,
  ShieldCheck,
  Sparkles,
  Sun,
  ThermometerSnowflake,
  Trees,
  Unlock,
  X,
} from 'lucide-react';
import { BRUSHES, BRUSH_ORDER, BUDGET_TIERS } from '../data/oakvilleData';
import type {
  AppMode,
  BudgetTier,
  ImpactSummary,
  OakvilleLocation,
} from '../types/sketch';
import { AnimatedNumber } from './AnimatedNumber';
import { ArtIcon } from './ArtIcon';

interface ImpactDashboardProps {
  appMode: AppMode;
  summary: ImpactSummary;
  location: OakvilleLocation;
  budgetTier: BudgetTier;
  customBudgetCad: number | null;
  enforceBudgetCap: boolean;
  strictZoning: boolean;
  forceExpand?: boolean;
  onChangeAppMode: (mode: AppMode) => void;
  onSelectBudgetTier: (tierId: string) => void;
  onChangeCustomBudget: (amount: number | null) => void;
  onToggleEnforceBudget: (value: boolean) => void;
  onToggleStrictZoning: (value: boolean) => void;
}

type PanelTab = 'impact' | 'budget' | 'breakdown';

function formatCad(amount: number): string {
  return new Intl.NumberFormat('en-CA', {
    style: 'currency',
    currency: 'CAD',
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
}

function formatCompactLiters(liters: number): string {
  const rounded = Math.round(liters);
  if (rounded >= 1_000_000) return `${(rounded / 1_000_000).toFixed(1)}M L`;
  if (rounded >= 10_000) return `${(rounded / 1_000).toFixed(1)}k L`;
  return `${rounded.toLocaleString('en-CA')} L`;
}

function formatCo2(kg: number): string {
  const rounded = Math.round(kg);
  if (rounded >= 1_000) return `${(rounded / 1_000).toFixed(1)} t/yr`;
  return `${rounded.toLocaleString('en-CA')} kg/yr`;
}

export const ImpactDashboard: React.FC<ImpactDashboardProps> = ({
  appMode,
  summary,
  location,
  budgetTier,
  customBudgetCad,
  enforceBudgetCap,
  strictZoning,
  forceExpand = false,
  onChangeAppMode,
  onSelectBudgetTier,
  onChangeCustomBudget,
  onToggleEnforceBudget,
  onToggleStrictZoning,
}) => {
  const [collapsed, setCollapsed] = useState(false);
  const [activeTab, setActiveTab] = useState<PanelTab>('impact');
  const [showMathModal, setShowMathModal] = useState(false);

  useEffect(() => {
    if (forceExpand) {
      setCollapsed(false);
      setActiveTab('impact');
    }
  }, [forceExpand]);

  const activeBudgetCad = customBudgetCad ?? budgetTier.budgetCad;
  const remainingCad = activeBudgetCad - summary.totalCostCad;
  const isOver = summary.totalCostCad > activeBudgetCad;
  const usedPct = activeBudgetCad > 0 ? Math.round((summary.totalCostCad / activeBudgetCad) * 100) : 0;

  const bathtubs = Math.round(summary.stormwaterLitersPerStorm / 150);
  const kmNotDriven = Math.round(summary.co2KgPerYear / 0.23);
  const homesPowered = Number((summary.solarKwhPerYear / 9000).toFixed(1));

  const goalCoolMet = summary.surfaceCoolingCelsius >= 0.8;
  const goalStormMet = summary.stormwaterLitersPerStorm >= 20_000;
  const goalBudgetMet = summary.totalCostCad > 0 && !isOver;
  const allChallengeGoalsMet = goalCoolMet && goalStormMet && goalBudgetMet;

  const canopyBarPct = Math.min(100, (summary.projectedCanopyPct / 50) * 100);
  const baselineBarPct = Math.min(100, (summary.baselineCanopyPct / 50) * 100);
  const targetMarkerPct = (summary.oakvilleCanopyTargetPct / 50) * 100;

  const coolingNote =
    summary.surfaceCoolingCelsius <= 0
      ? 'Draw trees or rain gardens'
      : summary.surfaceCoolingCelsius < 0.6
        ? 'Mild local cooling'
        : summary.surfaceCoolingCelsius < 1.5
          ? 'Noticeable shade relief'
          : 'Major summer cooling';

  const carbonNote =
    kmNotDriven <= 0
      ? 'All upgrades cut CO₂'
      : `≈ ${kmNotDriven.toLocaleString('en-CA')} km avoided`;

  if (collapsed && !forceExpand) {
    return (
      <div data-tour="impact-panel" className="fixed top-[72px] right-4 z-30">
        <button
          type="button"
          onClick={() => setCollapsed(false)}
          className="hd-float-btn px-3 py-2 flex items-center gap-2 cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4 text-[#6f3b16]" />
          <div className="text-left">
            <div className="text-sm font-bold font-display text-[#3a200d] leading-none">
              Oakville Impact
            </div>
            <div className="text-[11px] font-mono font-bold text-[#24633c] tabular-nums mt-0.5">
              {summary.surfaceCoolingCelsius > 0
                ? `−${summary.surfaceCoolingCelsius.toFixed(1)}°C`
                : '0.0°C'}{' '}
              • {formatCad(summary.totalCostCad)}
            </div>
          </div>
        </button>
      </div>
    );
  }

  return (
    <>
      <aside
        data-tour="impact-panel"
        className="fixed top-[70px] right-4 bottom-24 z-25 w-[354px] max-w-[calc(100vw-24px)] hd-panel flex flex-col overflow-hidden"
      >
        {/* Hand-Drawn Panel Header */}
        <div className="px-3 pt-2 pb-2 border-b-2 border-[#6f3b16]/25 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="text-[20px] font-bold font-display text-[#3a200d] leading-none truncate">
                Oakville Impact
              </h2>
              <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-[#fdf3dc] border border-[#6f3b16]/30 text-[#4a280e]">
                {appMode === 'playground' ? 'Playground' : 'Budget'}
              </span>
            </div>
            <p className="text-[11px] text-[#6f4420] font-bold mt-0.5 tabular-nums truncate">
              {summary.totalUpgradedSqMeters.toLocaleString('en-CA')} m² greened
              {summary.bikeLaneMeters > 0 ? ` • ${summary.bikeLaneMeters} m bike` : ''}
            </p>
          </div>
          {!forceExpand && (
            <button
              type="button"
              onClick={() => setCollapsed(true)}
              title="Collapse panel for full-screen drawing"
              className="hd-btn p-1 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Hand-Drawn 3-Tab Switcher */}
        <div className="px-2.5 pt-2 grid grid-cols-3 gap-1.5">
          {(
            [
              { id: 'impact', label: 'Impact', icon: Sparkles },
              { id: 'budget', label: appMode === 'playground' ? 'Mode' : 'Budget', icon: Coins },
              { id: 'breakdown', label: 'Details', icon: BarChart3 },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center justify-center gap-1 py-1 text-xs font-extrabold cursor-pointer ${
                  activeTab === tab.id ? 'hd-btn-pressed' : 'hd-btn'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span className="font-display text-sm leading-none">{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Zero-Scroll Impact Body */}
        <div className="flex-1 overflow-y-auto studio-scroll px-2.5 py-2 space-y-2">
          {activeTab === 'impact' && (
            <>
              {/* Oakville 40% Canopy Progress Bar */}
              <div className="hd-card px-2.5 py-2">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-bold font-display text-[#3a200d] flex items-center gap-1.5">
                    <Trees className="w-3.5 h-3.5 text-[#24633c]" />
                    Oakville 40% Canopy Goal
                  </span>
                  <span className="text-xs font-mono font-bold text-[#24633c]">
                    <AnimatedNumber
                      value={summary.projectedCanopyPct}
                      format={(n) => `${n.toFixed(1)}%`}
                    />
                    {summary.canopyGainPct > 0 && (
                      <span className="text-[11px] ml-1">(+{summary.canopyGainPct}%)</span>
                    )}
                  </span>
                </div>
                <div className="relative h-2.5 bg-[#e6d3b1] rounded-full overflow-hidden border border-[#6f3b16]/25">
                  <div
                    className="absolute inset-y-0 left-0 bg-[#6f3b16]/25"
                    style={{ width: `${baselineBarPct}%` }}
                  />
                  <div
                    className="absolute inset-y-0 left-0 bg-[#2f7d4d] transition-all duration-300 rounded-full"
                    style={{ width: `${canopyBarPct}%` }}
                  />
                  <div
                    className="absolute inset-y-0 w-0.5 bg-[#b45309] z-10"
                    style={{ left: `${targetMarkerPct}%` }}
                  />
                </div>
                <div className="flex justify-between text-[10px] text-[#6f4420] font-bold mt-1">
                  <span>Start: {summary.baselineCanopyPct}%</span>
                  <span>2057 Goal: 40%</span>
                </div>
              </div>

              {/* Clean 2×2 Parchment Cards */}
              <div className="grid grid-cols-2 gap-2">
                <div className="hd-card p-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-display text-sm font-bold text-[#5c3515]">Cooling</span>
                    <ThermometerSnowflake className="w-4 h-4 text-sky-700" />
                  </div>
                  <div className="text-[20px] font-mono font-bold text-[#2b1708] tracking-tight mt-0.5 leading-none">
                    <AnimatedNumber
                      value={summary.surfaceCoolingCelsius}
                      format={(n) => (n > 0.04 ? `−${n.toFixed(1)}°C` : '0.0°C')}
                    />
                  </div>
                  <p className="text-[10px] text-[#6f4420] font-semibold leading-tight mt-1">
                    {coolingNote}
                  </p>
                </div>

                <div className="hd-card p-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-display text-sm font-bold text-[#5c3515]">Floodwater</span>
                    <CloudRain className="w-4 h-4 text-teal-700" />
                  </div>
                  <div className="text-[19px] font-mono font-bold text-[#2b1708] tracking-tight mt-0.5 leading-none">
                    <AnimatedNumber
                      value={summary.stormwaterLitersPerStorm}
                      format={formatCompactLiters}
                    />
                  </div>
                  <p className="text-[10px] text-[#6f4420] font-semibold leading-tight mt-1">
                    {bathtubs > 0
                      ? `≈ ${bathtubs.toLocaleString('en-CA')} bathtubs / storm`
                      : 'Add Rain Gardens'}
                  </p>
                </div>

                <div className="hd-card p-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-display text-sm font-bold text-[#5c3515]">Carbon Cut</span>
                    <Leaf className="w-4 h-4 text-[#24633c]" />
                  </div>
                  <div className="text-[19px] font-mono font-bold text-[#2b1708] tracking-tight mt-0.5 leading-none">
                    <AnimatedNumber value={summary.co2KgPerYear} format={formatCo2} />
                  </div>
                  <p className="text-[10px] text-[#6f4420] font-semibold leading-tight mt-1">
                    {carbonNote}
                  </p>
                </div>

                <div className="hd-card p-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-display text-sm font-bold text-[#5c3515]">
                      {summary.solarKwhPerYear > 0
                        ? 'Clean Solar'
                        : summary.bikeLaneMeters > 0
                          ? 'Bike Lane'
                          : summary.produceKgPerYear > 0
                            ? 'Halton Food'
                            : 'Native Trees'}
                    </span>
                    <Sun className="w-4 h-4 text-amber-700" />
                  </div>
                  <div className="text-[19px] font-mono font-bold text-[#2b1708] tracking-tight mt-0.5 leading-none">
                    {summary.solarKwhPerYear > 0 ? (
                      <AnimatedNumber
                        value={summary.solarKwhPerYear}
                        format={(n) =>
                          n >= 10_000
                            ? `${(n / 1000).toFixed(1)} MWh`
                            : `${Math.round(n).toLocaleString('en-CA')} kWh`
                        }
                      />
                    ) : summary.bikeLaneMeters > 0 ? (
                      <AnimatedNumber
                        value={summary.bikeLaneMeters}
                        format={(n) => `${Math.round(n)} m`}
                      />
                    ) : summary.produceKgPerYear > 0 ? (
                      <AnimatedNumber
                        value={summary.produceKgPerYear}
                        format={(n) => `${Math.round(n)} kg`}
                      />
                    ) : (
                      <AnimatedNumber
                        value={summary.estimatedTreesPlanted}
                        format={(n) => `~${Math.round(n)}`}
                      />
                    )}
                  </div>
                  <p className="text-[10px] text-[#6f4420] font-semibold leading-tight mt-1">
                    {summary.solarKwhPerYear > 0
                      ? `≈ ${homesPowered} Oakville homes/yr`
                      : summary.bikeLaneMeters > 0
                        ? 'Protected cycling lane'
                        : summary.produceKgPerYear > 0
                          ? 'Local produce / yr'
                          : 'Trees planted (est.)'}
                  </p>
                </div>
              </div>

              {(summary.estimatedTreesPlanted > 0 ||
                summary.bikeLaneMeters > 0 ||
                summary.produceKgPerYear > 0 ||
                summary.solarKwhPerYear > 0) && (
                <div className="flex flex-wrap gap-1.5">
                  {summary.estimatedTreesPlanted > 0 && (
                    <span className="text-[10px] font-bold bg-[#fdf3dc] border border-[#6f3b16]/30 text-[#24633c] px-2 py-0.5 rounded-full">
                      ~{summary.estimatedTreesPlanted} trees
                    </span>
                  )}
                  {summary.bikeLaneMeters > 0 && (
                    <span className="text-[10px] font-bold bg-[#fdf3dc] border border-[#6f3b16]/30 text-[#8a4b08] px-2 py-0.5 rounded-full">
                      {summary.bikeLaneMeters}m bike
                    </span>
                  )}
                  {summary.produceKgPerYear > 0 && (
                    <span className="text-[10px] font-bold bg-[#fdf3dc] border border-[#6f3b16]/30 text-[#3f6212] px-2 py-0.5 rounded-full">
                      {summary.produceKgPerYear} kg food
                    </span>
                  )}
                  {summary.solarKwhPerYear > 0 && (
                    <span className="text-[10px] font-bold bg-[#fdf3dc] border border-[#6f3b16]/30 text-[#1d4ed8] px-2 py-0.5 rounded-full">
                      ≈ {homesPowered} homes solar
                    </span>
                  )}
                </div>
              )}

              <div className="text-[11px] text-[#5c3515] font-semibold px-1 truncate">
                {location.name} • {location.address}
              </div>
            </>
          )}

          {/* TAB 2: PLAYGROUND vs BUDGET MODE */}
          {activeTab === 'budget' && (
            <div className="space-y-2">
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => onChangeAppMode('playground')}
                  className={`p-2 text-left cursor-pointer ${
                    appMode === 'playground' ? 'hd-btn-pressed' : 'hd-btn'
                  }`}
                >
                  <div className="font-display text-base font-bold leading-none">Playground</div>
                  <div className="text-[10px] text-[#5c3515] font-semibold mt-0.5">No budget cap</div>
                </button>
                <button
                  type="button"
                  onClick={() => onChangeAppMode('budget')}
                  className={`p-2 text-left cursor-pointer ${
                    appMode === 'budget' ? 'hd-btn-pressed' : 'hd-btn'
                  }`}
                >
                  <div className="font-display text-base font-bold leading-none">Budget Mode</div>
                  <div className="text-[10px] text-[#5c3515] font-semibold mt-0.5">Real CAD cap</div>
                </button>
              </div>

              <div className="hd-card p-2.5 flex items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-bold text-[#3a200d] flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-[#24633c]" />
                    Smart Zoning Rules
                  </div>
                  <p className="text-[10px] text-[#6f4420] font-semibold mt-0.5">
                    Keeps trees off roofs &amp; traffic
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onToggleStrictZoning(!strictZoning)}
                  className={`px-2.5 py-1 text-xs font-extrabold cursor-pointer ${
                    strictZoning ? 'hd-btn-pressed' : 'hd-btn'
                  }`}
                >
                  {strictZoning ? 'ON' : 'FREE'}
                </button>
              </div>

              {appMode === 'playground' ? (
                <div className="hd-card p-3 space-y-1.5 text-xs text-[#4a280e]">
                  <div className="font-display text-base font-bold text-[#24633c]">
                    Unlimited Playground Mode
                  </div>
                  <p className="leading-snug font-medium">
                    Sketch freely with zero spending limits. Your live CAD estimate stays pinned below!
                  </p>
                  <div className="pt-1 text-[11px] font-bold">
                    Best-Fit Program: <span className="text-[#24633c]">{summary.recommendedGrant}</span>
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="hd-card p-2.5 space-y-2">
                    <div className="flex items-center justify-between text-xs font-bold text-[#3a200d]">
                      <span>Oakville Budget Cap</span>
                      <span className="font-mono text-[#24633c]">{formatCad(activeBudgetCad)}</span>
                    </div>
                    <div className="grid grid-cols-3 gap-1">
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
                            className={`py-1 px-1 text-center cursor-pointer ${
                              active ? 'hd-btn-pressed' : 'hd-btn'
                            }`}
                          >
                            <div className="text-[11px] font-mono font-bold">
                              {formatCad(tier.budgetCad)}
                            </div>
                          </button>
                        );
                      })}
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

                  <button
                    type="button"
                    onClick={() => onToggleEnforceBudget(!enforceBudgetCap)}
                    className={`w-full flex items-center justify-between px-3 py-1.5 text-xs font-extrabold cursor-pointer ${
                      enforceBudgetCap ? 'hd-btn-pressed' : 'hd-btn'
                    }`}
                  >
                    <span className="flex items-center gap-1.5">
                      {enforceBudgetCap ? (
                        <Lock className="w-3.5 h-3.5" />
                      ) : (
                        <Unlock className="w-3.5 h-3.5" />
                      )}
                      Lock Drawing at Cap
                    </span>
                    <span className="font-mono">{enforceBudgetCap ? 'ON' : 'OFF'}</span>
                  </button>

                  <div className="hd-card p-2.5 space-y-1.5">
                    <div className="font-display text-sm font-bold text-[#3a200d] flex items-center gap-1.5">
                      <Award className="w-4 h-4 text-amber-700" />
                      Oakville Sustainability Goals
                    </div>
                    {[
                      { label: 'Cool street by at least −0.8°C', done: goalCoolMet },
                      { label: 'Absorb ≥ 20,000 L per storm', done: goalStormMet },
                      { label: `Stay under ${formatCad(activeBudgetCad)} CAD`, done: goalBudgetMet },
                    ].map((goal) => (
                      <div
                        key={goal.label}
                        className={`flex items-center gap-1.5 text-[11px] ${
                          goal.done ? 'text-[#24633c] font-bold' : 'text-[#6f4420] font-medium'
                        }`}
                      >
                        <CheckCircle2
                          className={`w-3.5 h-3.5 shrink-0 ${
                            goal.done ? 'text-[#24633c]' : 'text-[#c9b08a]'
                          }`}
                        />
                        <span>{goal.label}</span>
                      </div>
                    ))}
                    {allChallengeGoalsMet && (
                      <div className="text-center text-xs font-extrabold text-[#1e5734] bg-[#dcfce7] rounded-lg py-1">
                        All 3 Oakville Goals Complete!
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: BREAKDOWN & MATH */}
          {activeTab === 'breakdown' && (
            <div className="space-y-2">
              {summary.breakdown.length === 0 ? (
                <div className="text-center py-6 px-4 hd-card">
                  <p className="font-display text-base font-bold text-[#3a200d]">
                    Nothing sketched yet
                  </p>
                  <p className="text-xs text-[#6f4420] mt-1">
                    Pick a brush below and draw on the glowing green spots.
                  </p>
                </div>
              ) : (
                <div className="space-y-1.5">
                  {summary.breakdown.map((row) => {
                    const brush = BRUSHES[row.brushId];
                    const sharePct =
                      summary.totalCostCad > 0
                        ? Math.max(8, Math.round((row.costCad / summary.totalCostCad) * 100))
                        : 20;
                    return (
                      <div key={row.brushId} className="hd-card p-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <ArtIcon artKey={row.brushId} className="w-6 h-6 shrink-0" />
                            <span className="text-xs font-bold text-[#3a200d] truncate">
                              {row.name}
                            </span>
                          </div>
                          <span className="text-xs font-mono font-bold text-[#24633c] shrink-0 tabular-nums">
                            {row.quantity.toLocaleString('en-CA')} {row.unitLabel}
                          </span>
                        </div>
                        <div className="h-2 bg-[#e6d3b1] rounded-full overflow-hidden mt-1.5">
                          <div
                            className="h-full rounded-full"
                            style={{ width: `${sharePct}%`, backgroundColor: brush.color }}
                          />
                        </div>
                        <div className="flex items-center justify-between text-[10px] text-[#6f4420] font-semibold mt-1 tabular-nums">
                          <span>Est. {formatCad(row.costCad)}</span>
                          <span className="text-[#24633c] font-bold">
                            Saves {formatCad(row.annualSavingsCad)}/yr
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <button
                type="button"
                onClick={() => setShowMathModal(true)}
                className="hd-btn w-full flex items-center justify-center gap-1.5 py-1.5 text-xs font-extrabold cursor-pointer"
              >
                <Info className="w-3.5 h-3.5" />
                View Formulas &amp; Ontario Sources
              </button>
            </div>
          )}
        </div>

        {/* Clean Pinned Cost / Budget Ledger Footer (Zero Scrolling, Cohesive Hand-Drawn Look) */}
        <div className="shrink-0 border-t-2 border-[#6f3b16]/25 px-2.5 py-2">
          {appMode === 'playground' ? (
            <div className="hd-card px-2.5 py-2 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-display text-sm font-bold flex items-center gap-1 text-[#3a200d]">
                  <Coins className="w-3.5 h-3.5 text-[#24633c]" />
                  Estimated Cost (No Cap)
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onChangeAppMode('budget');
                    setActiveTab('budget');
                  }}
                  className="text-[11px] font-extrabold text-[#24633c] hover:underline cursor-pointer"
                >
                  Set cap →
                </button>
              </div>
              <div className="grid grid-cols-3 gap-1.5 text-center">
                <div className="bg-[#f5e3be]/65 rounded-lg py-1 px-1">
                  <div className="text-[9px] text-[#6f4420] uppercase font-bold">Cost</div>
                  <div className="text-xs font-mono font-bold text-[#2b1708]">
                    <AnimatedNumber value={summary.totalCostCad} format={formatCad} />
                  </div>
                </div>
                <div className="bg-[#f5e3be]/65 rounded-lg py-1 px-1">
                  <div className="text-[9px] text-[#6f4420] uppercase font-bold">Saves/yr</div>
                  <div className="text-xs font-mono font-bold text-[#24633c]">
                    <AnimatedNumber value={summary.annualSavingsCad} format={formatCad} />
                  </div>
                </div>
                <div className="bg-[#f5e3be]/65 rounded-lg py-1 px-1">
                  <div className="text-[9px] text-[#6f4420] uppercase font-bold">Payback</div>
                  <div className="text-xs font-mono font-bold text-[#6f3b16] tabular-nums">
                    {summary.paybackYears ? `${summary.paybackYears} yrs` : '—'}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setActiveTab('budget')}
              className="hd-card w-full text-left px-2.5 py-2 hover:bg-white transition cursor-pointer"
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-display text-sm font-bold flex items-center gap-1 text-[#3a200d]">
                  <Coins className={`w-3.5 h-3.5 ${isOver ? 'text-rose-700' : 'text-[#24633c]'}`} />
                  {isOver ? 'Over Budget' : 'Budget Left'}
                </span>
                <span className={`font-mono font-bold ${isOver ? 'text-rose-700' : 'text-[#24633c]'}`}>
                  <AnimatedNumber
                    value={Math.abs(remainingCad)}
                    format={(n) => (isOver ? `−${formatCad(n)}` : formatCad(n))}
                  />
                </span>
              </div>
              <div className="h-2 bg-[#e6d3b1] rounded-full overflow-hidden mt-1.5 border border-[#6f3b16]/25">
                <div
                  className={`h-full transition-all duration-300 ${
                    isOver ? 'bg-rose-500' : 'bg-[#2f7d4d]'
                  }`}
                  style={{ width: `${Math.min(100, usedPct)}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[10px] text-[#6f4420] font-semibold mt-1 tabular-nums">
                <span>
                  {formatCad(summary.totalCostCad)} of {formatCad(activeBudgetCad)}
                </span>
                <span className="font-bold text-[#24633c]">Edit →</span>
              </div>
            </button>
          )}
        </div>
      </aside>

      {/* Transparent Methodology Modal */}
      {showMathModal && (
        <div
          className="fixed inset-0 z-[60] bg-black/45 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowMathModal(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="hd-panel max-w-2xl w-full max-h-[85vh] overflow-y-auto studio-scroll p-5 animate-gentle-pop"
          >
            <div className="flex items-start justify-between gap-4 mb-3">
              <div>
                <h3 className="text-2xl font-bold font-display text-[#3a200d]">
                  How ReLeaf Calculates Impact, Zoning &amp; CAD ROI
                </h3>
                <p className="text-xs text-[#6f4420] font-semibold mt-0.5">
                  1,392 real OpenStreetMap features + 1m² deduplicated grid + Ontario benchmarks
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowMathModal(false)}
                className="hd-btn p-1.5 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="text-xs text-[#3a200d] space-y-2 mb-3 hd-card p-3.5 font-medium">
              <p>
                <strong>1. Real Oakville OpenStreetMap Zoning:</strong> Every building roof, parking
                lot, park, forest, creek, sports field, and street is loaded from OpenStreetMap so ReLeaf
                guides realistic urban placement.
              </p>
              <p>
                <strong>2. Anti-Double-Counting 1m² Grid:</strong> Area strokes are projected into local
                meters and stored in a <code className="font-mono bg-[#ebd7b2] px-1 rounded">Set</code>{' '}
                of unique 1m × 1m cells so scribbling over the same spot twice never inflates area or cost.
              </p>
              <p>
                <strong>3. Honest Physics per Brush:</strong> Street cooling is driven strictly by living
                green cover (trees, depaved rain gardens, planted soil) capped realistically at{' '}
                <strong>−5.5°C</strong>. Solar panels &amp; bike lanes track clean power and commuter CO₂.
              </p>
            </div>

            <div className="space-y-2">
              {BRUSH_ORDER.map((id) => {
                const b = BRUSHES[id];
                return (
                  <div key={id} className="hd-card p-3 text-xs">
                    <div className="flex items-center justify-between font-bold text-[#3a200d]">
                      <span>{b.name}</span>
                      <span className="font-mono text-[#24633c]">
                        ${b.costCadPerUnit} CAD/{b.unitLabel} • saves ${b.annualSavingsCadPerUnit}/yr
                      </span>
                    </div>
                    <p className="text-[#5c3515] mt-1">{b.sourceNote}</p>
                    <p className="text-[11px] text-[#24633c] font-bold mt-0.5">
                      Policy Fit: {b.policyAlignment}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
