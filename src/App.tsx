import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Coins,
  FileText,
  MapPin,
  Settings,
  Sparkles,
  SplitSquareHorizontal,
} from 'lucide-react';
import {
  BRUSHES,
  BRUSH_ORDER,
  BUDGET_TIERS,
  OAKVILLE_LOCATIONS,
} from './data/oakvilleData';
import { calculateImpact } from './engine/impactCalculator';
import { ArtIcon } from './components/ArtIcon';
import { BrushToolbar } from './components/BrushToolbar';
import { ImpactDashboard } from './components/ImpactDashboard';
import { MapCanvas, type MapCanvasHandle } from './components/MapCanvas';
import { ProposalModal } from './components/ProposalModal';
import { SettingsModal } from './components/SettingsModal';
import { TutorialModal, type TourStepId } from './components/TutorialModal';
import type {
  AppMode,
  BasemapMode,
  BrushId,
  InteractionMode,
  Stroke,
} from './types/sketch';

const STORAGE_PREFIX = 'releaf-strokes-v2-';
const TUTORIAL_SEEN_KEY = 'releaf-tutorial-seen-v1';

function hasSeenTutorial(): boolean {
  try {
    return localStorage.getItem(TUTORIAL_SEEN_KEY) === '1';
  } catch {
    return true;
  }
}

function loadSavedStrokes(locationId: string): Stroke[] {
  try {
    const raw = localStorage.getItem(`${STORAGE_PREFIX}${locationId}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

interface ToastMessage {
  id: number;
  text: string;
  tone: 'info' | 'warn' | 'success';
}

export const App: React.FC = () => {
  const [locationId, setLocationId] = useState<string>(OAKVILLE_LOCATIONS[0].id);
  const [appMode, setAppMode] = useState<AppMode>('playground');
  const [basemap, setBasemap] = useState<BasemapMode>('satellite');
  const [interactionMode, setInteractionMode] = useState<InteractionMode>('draw');
  const [activeBrush, setActiveBrush] = useState<BrushId>('trees');
  const [brushWidthMeters, setBrushWidthMeters] = useState<number>(
    BRUSHES.trees.defaultWidthMeters,
  );
  const [budgetTierId, setBudgetTierId] = useState<string>(BUDGET_TIERS[1].id);
  const [customBudgetCad, setCustomBudgetCad] = useState<number | null>(null);
  const [enforceBudgetCap, setEnforceBudgetCap] = useState<boolean>(false);

  const [showZones, setShowZones] = useState<boolean>(true);
  const [strictZoning, setStrictZoning] = useState<boolean>(true);
  const [compareEnabled, setCompareEnabled] = useState<boolean>(false);
  const [strokes, setStrokes] = useState<Stroke[]>(() =>
    loadSavedStrokes(OAKVILLE_LOCATIONS[0].id),
  );
  const [tutorialOpen, setTutorialOpen] = useState<boolean>(
    () => !hasSeenTutorial() && loadSavedStrokes(OAKVILLE_LOCATIONS[0].id).length === 0,
  );
  const [tourStep, setTourStep] = useState<TourStepId | null>(null);
  const [drawnStrokeSeq, setDrawnStrokeSeq] = useState<number>(0);
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false);
  const [redoStack, setRedoStack] = useState<Stroke[][]>([]);
  const [historyStack, setHistoryStack] = useState<Stroke[][]>([]);

  const handleCloseTutorial = useCallback(() => {
    setTutorialOpen(false);
    try {
      localStorage.setItem(TUTORIAL_SEEN_KEY, '1');
    } catch {
      // Ignore storage errors
    }
  }, []);

  const [proposalOpen, setProposalOpen] = useState(false);
  const [snapshotUrl, setSnapshotUrl] = useState('');
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const mapCanvasRef = useRef<MapCanvasHandle | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const location = useMemo(
    () => OAKVILLE_LOCATIONS.find((loc) => loc.id === locationId) ?? OAKVILLE_LOCATIONS[0],
    [locationId],
  );

  const effectiveBudgetTier = useMemo(() => {
    const base = BUDGET_TIERS.find((tier) => tier.id === budgetTierId) ?? BUDGET_TIERS[1];
    if (customBudgetCad !== null) {
      return {
        ...base,
        id: 'custom-budget',
        name: 'Custom Oakville Budget',
        budgetCad: customBudgetCad,
      };
    }
    return base;
  }, [budgetTierId, customBudgetCad]);

  const summary = useMemo(
    () => calculateImpact(strokes, location, effectiveBudgetTier),
    [strokes, location, effectiveBudgetTier],
  );

  const budgetBlocked =
    appMode === 'budget' && enforceBudgetCap && summary.isOverBudget;

  const notify = useCallback((text: string, tone: 'info' | 'warn' | 'success' = 'info') => {
    setToast({ id: Date.now(), text, tone });
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3400);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(`${STORAGE_PREFIX}${locationId}`, JSON.stringify(strokes));
    } catch {
      // Ignore storage quota errors
    }
  }, [locationId, strokes]);

  const commitStrokes = useCallback((nextStrokes: Stroke[]) => {
    setStrokes((prev) => {
      setHistoryStack((hist) => [...hist.slice(-24), prev]);
      setRedoStack([]);
      return nextStrokes;
    });
  }, []);

  // Ensure Step 3 ('canvas') of the guided tour is always immediately drawable with visible zones
  useEffect(() => {
    if (tutorialOpen && tourStep === 'canvas') {
      setInteractionMode('draw');
      setCompareEnabled(false);
      setShowZones(true);
    }
  }, [tutorialOpen, tourStep]);

  const handleAddStroke = useCallback((stroke: Stroke) => {
    setStrokes((prev) => {
      setHistoryStack((hist) => [...hist.slice(-24), prev]);
      setRedoStack([]);
      return [...prev, stroke];
    });
    setDrawnStrokeSeq((n) => n + 1);
  }, []);

  const handleEraseStroke = useCallback((strokeId: string) => {
    setStrokes((prev) => {
      const exists = prev.some((s) => s.id === strokeId);
      if (!exists) return prev;
      setHistoryStack((hist) => [...hist.slice(-24), prev]);
      setRedoStack([]);
      return prev.filter((s) => s.id !== strokeId);
    });
  }, []);

  const handleUndo = useCallback(() => {
    setHistoryStack((hist) => {
      if (hist.length === 0) return hist;
      const previous = hist[hist.length - 1];
      setStrokes((current) => {
        setRedoStack((redo) => [...redo, current]);
        return previous;
      });
      return hist.slice(0, -1);
    });
  }, []);

  const handleRedo = useCallback(() => {
    setRedoStack((redo) => {
      if (redo.length === 0) return redo;
      const next = redo[redo.length - 1];
      setStrokes((current) => {
        setHistoryStack((hist) => [...hist, current]);
        return next;
      });
      return redo.slice(0, -1);
    });
  }, []);

  const handleClear = useCallback(() => {
    if (strokes.length === 0) return;
    commitStrokes([]);
    notify('Canvas cleared — ready for a fresh redesign!', 'info');
  }, [commitStrokes, notify, strokes.length]);

  const handleSelectBrush = useCallback((brushId: BrushId) => {
    setActiveBrush(brushId);
    setBrushWidthMeters(BRUSHES[brushId].defaultWidthMeters);
    setInteractionMode('draw');
  }, []);

  const handleSwitchLocation = useCallback(
    (nextLocationId: string) => {
      setLocationId(nextLocationId);
      setStrokes(loadSavedStrokes(nextLocationId));
      setHistoryStack([]);
      setRedoStack([]);
      setCompareEnabled(false);
      const nextLoc = OAKVILLE_LOCATIONS.find((l) => l.id === nextLocationId);
      if (nextLoc) notify(`Switched to ${nextLoc.name}`, 'info');
    },
    [notify],
  );

  const handleLoadSample = useCallback(() => {
    commitStrokes(location.sampleStrokes);
    setInteractionMode('draw');
    notify(`Loaded sample redesign for ${location.name}`, 'success');
  }, [commitStrokes, location.name, location.sampleStrokes, notify]);

  const handleOpenProposal = useCallback(() => {
    if (tutorialOpen) handleCloseTutorial();
    const snap = mapCanvasRef.current?.captureSnapshot() ?? '';
    setSnapshotUrl(snap);
    setProposalOpen(true);
  }, [handleCloseTutorial, tutorialOpen]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (tutorialOpen || settingsOpen || proposalOpen) {
        return;
      }
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) {
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
        return;
      }
      const num = Number(e.key);
      if (num >= 1 && num <= BRUSH_ORDER.length) {
        handleSelectBrush(BRUSH_ORDER[num - 1]);
        return;
      }
      if (e.key.toLowerCase() === 'p') setInteractionMode('pan');
      if (e.key.toLowerCase() === 'e') setInteractionMode('erase');
      if (e.key.toLowerCase() === 'd') setInteractionMode('draw');
      if (e.key.toLowerCase() === 'z') setShowZones((v) => !v);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleRedo, handleSelectBrush, handleUndo, proposalOpen, settingsOpen, tutorialOpen]);

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#e8dcc5] select-none">
      {/* 100% Full-Bleed Interactive Oakville Map Canvas */}
      <MapCanvas
        ref={mapCanvasRef}
        location={location}
        basemap={basemap}
        interactionMode={interactionMode}
        activeBrush={activeBrush}
        brushWidthMeters={brushWidthMeters}
        strokes={strokes}
        compareEnabled={compareEnabled}
        showZones={showZones}
        strictZoning={strictZoning}
        budgetBlocked={budgetBlocked}
        modalOpen={settingsOpen || proposalOpen || (tutorialOpen && tourStep !== 'canvas')}
        onAddStroke={handleAddStroke}
        onEraseStroke={handleEraseStroke}
        onNotify={notify}
      />

      {/* Obviously Hand-Drawn Stitched-Wood Floating Top Bar */}
      <header className="fixed top-3 left-3.5 right-3.5 z-30 pointer-events-none flex flex-wrap items-center justify-between gap-2">
        {/* Left: Hand-Drawn Leaf Logo + Oakville Site Picker */}
        <div
          data-tour="site-picker"
          className="pointer-events-auto hd-bar px-2.5 py-1 flex items-center gap-2.5"
        >
          <ArtIcon artKey="logo" className="w-8 h-8 shrink-0" alt="ReLeaf hand-drawn leaf" />
          <div className="pr-2.5 border-r-2 border-[#6f3b16]/25">
            <h1 className="text-[22px] font-bold font-display text-[#3a200d] leading-none">
              ReLeaf
            </h1>
          </div>
          <div className="flex items-center gap-1.5">
            <MapPin className="w-4 h-4 text-[#24633c] shrink-0" />
            <select
              value={locationId}
              onChange={(e) => handleSwitchLocation(e.target.value)}
              aria-label="Choose Oakville location"
              className="text-xs font-extrabold text-[#3a200d] bg-transparent focus:outline-none cursor-pointer max-w-[225px]"
            >
              {OAKVILLE_LOCATIONS.map((loc) => (
                <option key={loc.id} value={loc.id}>
                  {loc.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Right: Clean Hand-Drawn Action Bar (Mode, Compare, Tutorial, Settings, Export) */}
        <div
          data-tour="top-actions"
          className="pointer-events-auto hd-bar px-2 py-1 flex flex-wrap items-center gap-1.5"
        >
          <button
            type="button"
            onClick={() => {
              const next = appMode === 'playground' ? 'budget' : 'playground';
              setAppMode(next);
              notify(
                next === 'playground'
                  ? 'Playground Mode: No budget limit!'
                  : 'Budget Mode: Design within an Oakville CAD budget!',
                'info',
              );
            }}
            title="Switch between Playground (No Cap) and Budget Mode"
            className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-extrabold cursor-pointer ${
              appMode === 'budget' ? 'hd-btn-pressed' : 'hd-btn'
            }`}
          >
            {appMode === 'playground' ? (
              <Sparkles className="w-3.5 h-3.5 text-[#24633c]" />
            ) : (
              <Coins className="w-3.5 h-3.5 text-[#8a4b08]" />
            )}
            <span className="font-display text-sm leading-none">
              {appMode === 'playground' ? 'Playground' : 'Budget Mode'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              const next = !compareEnabled;
              setCompareEnabled(next);
              if (next && tutorialOpen) handleCloseTutorial();
            }}
            title="Compare raw concrete vs your ReLeaf redesign"
            className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-extrabold cursor-pointer ${
              compareEnabled ? 'hd-btn-pressed' : 'hd-btn'
            }`}
          >
            <SplitSquareHorizontal className="w-3.5 h-3.5" />
            <span className="font-display text-sm leading-none">Compare</span>
          </button>

          <button
            type="button"
            onClick={() => (tutorialOpen ? handleCloseTutorial() : setTutorialOpen(true))}
            title="Start the interactive spotlight tour"
            className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-extrabold cursor-pointer ${
              tutorialOpen ? 'hd-btn-pressed' : 'hd-btn'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5 text-[#24633c]" />
            <span className="font-display text-sm leading-none">Tutorial</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (tutorialOpen) handleCloseTutorial();
              setSettingsOpen(true);
            }}
            aria-label="Open Settings"
            title="Open Settings (Map Style, Zones, Budget)"
            className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-extrabold cursor-pointer ${
              settingsOpen ? 'hd-btn-pressed' : 'hd-btn'
            }`}
          >
            <Settings className="w-3.5 h-3.5 text-[#5c3515]" />
            <span className="font-display text-sm leading-none">Settings</span>
          </button>

          <button
            type="button"
            onClick={handleOpenProposal}
            className="hd-btn inline-flex items-center gap-1 px-3 py-1 text-xs font-extrabold text-[#1c5231] cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5" />
            <span className="font-display text-sm leading-none">Export</span>
          </button>
        </div>
      </header>

      {/* Hand-Drawn Toast Notification */}
      {toast && (
        <div
          key={toast.id}
          className="fixed bottom-24 left-1/2 -translate-x-1/2 z-[60] pointer-events-none px-4 max-w-md animate-gentle-pop"
        >
          <div
            className={`hd-bar px-4 py-1.5 text-xs font-extrabold text-center ${
              toast.tone === 'warn'
                ? 'text-rose-900'
                : toast.tone === 'success'
                  ? 'text-[#1c5231]'
                  : 'text-[#3a200d]'
            }`}
          >
            {toast.text}
          </div>
        </div>
      )}

      {/* Pinned Zero-Scroll Hand-Drawn Impact & Cost Panel */}
      <ImpactDashboard
        appMode={appMode}
        summary={summary}
        location={location}
        budgetTier={effectiveBudgetTier}
        customBudgetCad={customBudgetCad}
        enforceBudgetCap={enforceBudgetCap}
        strictZoning={strictZoning}
        forceExpand={tutorialOpen && tourStep === 'impact'}
        onChangeAppMode={setAppMode}
        onSelectBudgetTier={setBudgetTierId}
        onChangeCustomBudget={setCustomBudgetCad}
        onToggleEnforceBudget={setEnforceBudgetCap}
        onToggleStrictZoning={setStrictZoning}
      />

      {/* Hand-Drawn Stitched-Wood Bottom Brush Dock */}
      <BrushToolbar
        appMode={appMode}
        interactionMode={interactionMode}
        activeBrush={activeBrush}
        brushWidthMeters={brushWidthMeters}
        canUndo={historyStack.length > 0}
        canRedo={redoStack.length > 0}
        hasStrokes={strokes.length > 0}
        onChangeInteraction={setInteractionMode}
        onSelectBrush={handleSelectBrush}
        onChangeBrushWidth={setBrushWidthMeters}
        onUndo={handleUndo}
        onRedo={handleRedo}
        onClear={handleClear}
        onLoadSample={handleLoadSample}
      />

      {/* Yousuf's Actual Hand-Drawn Settings Menu (`settings_screen.png`) */}
      <SettingsModal
        isOpen={settingsOpen}
        appMode={appMode}
        basemap={basemap}
        showZones={showZones}
        strictZoning={strictZoning}
        budgetTier={effectiveBudgetTier}
        customBudgetCad={customBudgetCad}
        enforceBudgetCap={enforceBudgetCap}
        onChangeAppMode={setAppMode}
        onChangeBasemap={setBasemap}
        onToggleZones={setShowZones}
        onToggleStrictZoning={setStrictZoning}
        onSelectBudgetTier={setBudgetTierId}
        onChangeCustomBudget={setCustomBudgetCad}
        onToggleEnforceBudget={setEnforceBudgetCap}
        onOpenTutorial={() => setTutorialOpen(true)}
        onClose={() => setSettingsOpen(false)}
      />

      {/* Live Interactive Spotlight Guided Tour */}
      <TutorialModal
        isOpen={tutorialOpen}
        strokeCount={strokes.length}
        drawnStrokeSeq={drawnStrokeSeq}
        onStepChange={setTourStep}
        onClose={handleCloseTutorial}
        onLoadSample={handleLoadSample}
      />

      {/* 1-Page Printable Proposal & JSON Export Modal */}
      <ProposalModal
        isOpen={proposalOpen}
        appMode={appMode}
        snapshotDataUrl={snapshotUrl}
        location={location}
        budgetTier={effectiveBudgetTier}
        summary={summary}
        strokes={strokes}
        onClose={() => setProposalOpen(false)}
      />
    </div>
  );
};

export default App;
