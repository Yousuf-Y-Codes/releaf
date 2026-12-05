import React, { useEffect, useState } from 'react';
import { Download, FileJson, Printer, X } from 'lucide-react';
import type {
  AppMode,
  BudgetTier,
  ExportedDesign,
  ImpactSummary,
  OakvilleLocation,
  Stroke,
} from '../types/sketch';
import { ArtIcon } from './ArtIcon';

interface ProposalModalProps {
  isOpen: boolean;
  appMode: AppMode;
  snapshotDataUrl: string;
  location: OakvilleLocation;
  budgetTier: BudgetTier;
  summary: ImpactSummary;
  strokes: Stroke[];
  onClose: () => void;
}

function formatCad(amount: number): string {
  return new Intl.NumberFormat('en-CA', {
    style: 'currency',
    currency: 'CAD',
    maximumFractionDigits: 0,
  }).format(amount);
}

export const ProposalModal: React.FC<ProposalModalProps> = ({
  isOpen,
  appMode,
  snapshotDataUrl,
  location,
  budgetTier,
  summary,
  strokes,
  onClose,
}) => {
  const [proposalTitle, setProposalTitle] = useState(location.name);
  const [authorName, setAuthorName] = useState('');

  useEffect(() => {
    setProposalTitle(location.name);
  }, [location.id, location.name]);

  if (!isOpen) return null;

  const handleDownloadPng = () => {
    if (!snapshotDataUrl) return;
    const link = document.createElement('a');
    link.href = snapshotDataUrl;
    link.download = `releaf-${location.id}-sketch.png`;
    link.click();
  };

  const handleDownloadJson = () => {
    const payload: ExportedDesign = {
      app: 'ReLeaf',
      version: '2.0',
      exportedAt: new Date().toISOString(),
      mode: appMode,
      location: {
        id: location.id,
        name: location.name,
        address: location.address,
        center: location.center,
      },
      budgetTier,
      summary,
      strokes,
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `releaf-${location.id}-design.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#2b1e14]/55 backdrop-blur-[2px] flex items-center justify-center p-4">
      <div className="hd-panel max-w-4xl w-full max-h-[92vh] overflow-y-auto shadow-2xl">
        <div className="no-print sticky top-0 z-10 bg-[#faf3e1] border-b border-[#b99c72]/50 px-5 py-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-display font-bold leading-none text-[#3d2b1f]">
              Proposal sheet
            </h2>
            <p className="text-xs text-[#6e553e] mt-0.5">
              Print it, or download design.json for the Python 10-year report.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadPng}
              className="hd-btn inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-extrabold text-[#3d2b1f]"
            >
              <Download className="w-3.5 h-3.5" />
              PNG
            </button>
            <button
              type="button"
              onClick={handleDownloadJson}
              className="hd-btn inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-extrabold text-[#7a4b10]"
              title="Feed this JSON into python_tools/proposal_analyzer.py"
            >
              <FileJson className="w-3.5 h-3.5" />
              design.json
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="hd-btn inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-extrabold text-[#1f5c35]"
            >
              <Printer className="w-3.5 h-3.5" />
              Print / Save PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              className="hd-btn p-1.5 text-[#5a3e28]"
              aria-label="Close proposal modal"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="no-print px-6 pt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="text-xs font-extrabold text-[#3d2b1f]">
            Proposal Title
            <input
              type="text"
              value={proposalTitle}
              onChange={(e) => setProposalTitle(e.target.value)}
              className="mt-1 w-full rounded-lg border-2 border-[#b99c72] bg-[#fffdf7] px-3 py-2 text-xs font-semibold text-[#3d2b1f]"
            />
          </label>
          <label className="text-xs font-extrabold text-[#3d2b1f]">
            Prepared By
            <input
              type="text"
              value={authorName}
              placeholder="Your name"
              onChange={(e) => setAuthorName(e.target.value)}
              className="mt-1 w-full rounded-lg border-2 border-[#b99c72] bg-[#fffdf7] px-3 py-2 text-xs font-semibold text-[#3d2b1f]"
            />
          </label>
        </div>

        <div id="printable-proposal" className="p-6">
          <div className="bg-white rounded-2xl border border-stone-200 p-6 shadow-xs space-y-5">
            <div className="flex items-start justify-between border-b border-stone-200 pb-4">
              <div className="flex items-center gap-3">
                <ArtIcon artKey="logo" className="w-10 h-10" alt="ReLeaf" />
                <div>
                  <h1 className="text-xl font-bold font-display text-stone-900">{proposalTitle}</h1>
                  <p className="text-xs text-stone-500">
                    {location.address}
                    {authorName ? ` • ${authorName}` : ''} • {new Date().toLocaleDateString('en-CA')}
                  </p>
                </div>
              </div>
              <div className="text-right">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-[#1e3328]">
                  ReLeaf
                </div>
                <div className="text-xs text-stone-500">
                  {appMode === 'playground' ? 'Sketch, no cap' : budgetTier.name}
                </div>
              </div>
            </div>

            {snapshotDataUrl && (
              <div className="rounded-xl overflow-hidden border border-stone-200 bg-[#0c2335]">
                <img
                  src={snapshotDataUrl}
                  alt="ReLeaf sketched site redesign"
                  className="w-full max-h-72 object-cover"
                />
              </div>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="border border-stone-200 p-3">
                <div className="text-[11px] text-stone-500 font-medium">Cooling</div>
                <div className="text-xl font-mono font-semibold text-stone-900">
                  −{summary.surfaceCoolingCelsius.toFixed(1)}°C
                </div>
              </div>
              <div className="border border-stone-200 p-3">
                <div className="text-[11px] text-stone-500 font-medium">Stormwater / storm</div>
                <div className="text-xl font-mono font-semibold text-stone-900">
                  {summary.stormwaterLitersPerStorm.toLocaleString('en-CA')} L
                </div>
              </div>
              <div className="border border-stone-200 p-3">
                <div className="text-[11px] text-stone-500 font-medium">CO₂ / year</div>
                <div className="text-xl font-mono font-semibold text-stone-900">
                  {summary.co2KgPerYear.toLocaleString('en-CA')} kg
                </div>
              </div>
              <div className="border border-stone-200 p-3">
                <div className="text-[11px] text-stone-500 font-medium">Cost / payback</div>
                <div className="text-base font-mono font-semibold text-stone-900">
                  {formatCad(summary.totalCostCad)}
                  <span className="text-xs font-normal block text-amber-800">
                    {summary.paybackYears ? `~${summary.paybackYears} yr payback` : '—'}
                  </span>
                </div>
              </div>
            </div>

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-500 mb-2">
                What you drew
              </h3>
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="border-b border-stone-200 text-left text-stone-500">
                    <th className="py-2 pr-2">Intervention</th>
                    <th className="py-2 px-2 text-right">Scale</th>
                    <th className="py-2 px-2 text-right">Stormwater</th>
                    <th className="py-2 px-2 text-right">CO₂ / yr</th>
                    <th className="py-2 pl-2 text-right">Est. Cost (CAD)</th>
                  </tr>
                </thead>
                <tbody>
                  {summary.breakdown.map((row) => (
                    <tr key={row.brushId} className="border-b border-stone-100">
                      <td className="py-2 pr-2 font-semibold text-stone-900">{row.name}</td>
                      <td className="py-2 px-2 text-right font-mono">
                        {row.quantity.toLocaleString('en-CA')} {row.unitLabel}
                      </td>
                      <td className="py-2 px-2 text-right font-mono">
                        {row.stormwaterLiters.toLocaleString('en-CA')} L
                      </td>
                      <td className="py-2 px-2 text-right font-mono">
                        {row.co2KgPerYear.toLocaleString('en-CA')} kg
                      </td>
                      <td className="py-2 pl-2 text-right font-mono font-semibold">
                        {formatCad(row.costCad)}
                      </td>
                    </tr>
                  ))}
                  {summary.breakdown.length === 0 && (
                    <tr>
                      <td colSpan={5} className="py-4 text-center text-stone-500">
                        Nothing drawn yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="rounded-xl bg-stone-50 border border-stone-200 p-3.5 text-xs text-stone-700 space-y-1">
              <div>
                <strong>Closest grant:</strong> {summary.recommendedGrant}
              </div>
              <div>
                <strong>Canopy:</strong> this site goes from{' '}
                <strong>{summary.baselineCanopyPct}%</strong> to{' '}
                <strong>{summary.projectedCanopyPct}%</strong>. Oakville’s target is{' '}
                <strong>40% by 2057</strong>.
              </div>
              <div>
                <strong>10-year numbers:</strong> download{' '}
                <code className="font-mono bg-stone-200 px-1 rounded">design.json</code> and run{' '}
                <code className="font-mono bg-stone-200 px-1 rounded">
                  python3 python_tools/proposal_analyzer.py design.json
                </code>
                .
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
