import {
  BRUSHES,
  BRUSH_ORDER,
  OAKVILLE_CANOPY_TARGET_PCT,
  SQ_METERS_PER_TREE,
} from '../data/oakvilleData';
import type {
  BrushBreakdown,
  BrushId,
  BudgetTier,
  ImpactSummary,
  OakvilleLocation,
  Stroke,
} from '../types/sketch';
import {
  computeStrokeLengthMeters,
  rasterizeStrokesToMeterCells,
} from './geoMath';

/**
 * Maximum realistic daytime surface temperature reduction (°C) from
 * dense urban shade, depaving, and evapotranspiration on a city block.
 */
const MAX_SURFACE_COOLING_C = 5.5;

/**
 * Recommends the most realistic local Oakville / HEN funding stream
 * based on total estimated project capital cost.
 */
export function recommendFundingStream(totalCostCad: number): string {
  if (totalCostCad <= 0) {
    return 'Draw on the map to match an Oakville / HEN funding program';
  }
  if (totalCostCad <= 15_000) {
    return 'HEN Generation Green Youth School Grant (≤ $15k)';
  }
  if (totalCostCad <= 55_000) {
    return 'HEN OakvilleReady ORCCA Community Action Grant (≤ $55k)';
  }
  return 'Town of Oakville Capital Streetscape & Climate Adaptation Budget';
}

/**
 * Evaluates all strokes on a given Oakville site and returns both
 * environmental impact metrics and municipal CAD economic ROI figures.
 */
export function calculateImpact(
  strokes: Stroke[],
  location: OakvilleLocation,
  budgetTier: BudgetTier,
): ImpactSummary {
  const grouped = new Map<BrushId, Stroke[]>();
  for (const id of BRUSH_ORDER) {
    grouped.set(id, []);
  }
  for (const stroke of strokes) {
    grouped.get(stroke.brushId)?.push(stroke);
  }

  const allAreaCells = new Set<string>();
  const breakdown: BrushBreakdown[] = [];

  let bikeLaneMeters = 0;
  let treeAreaSqMeters = 0;
  let co2KgPerYear = 0;
  let stormwaterLitersPerStorm = 0;
  let weightedCoolingArea = 0;
  let produceKgPerYear = 0;
  let solarKwhPerYear = 0;
  let totalCostCad = 0;
  let annualSavingsCad = 0;

  for (const brushId of BRUSH_ORDER) {
    const brush = BRUSHES[brushId];
    const brushStrokes = grouped.get(brushId) ?? [];

    let quantity = 0;

    if (brush.mode === 'area') {
      const cells = rasterizeStrokesToMeterCells(brushStrokes, location.center);
      quantity = cells.size;
      for (const cell of cells) {
        allAreaCells.add(cell);
      }
      if (brushId === 'trees') {
        treeAreaSqMeters = quantity;
      }
      weightedCoolingArea += quantity * brush.coolingFactor;
    } else {
      const rawLength = brushStrokes.reduce(
        (acc, s) => acc + computeStrokeLengthMeters(s),
        0,
      );
      quantity = Math.round(rawLength);
      if (brushId === 'bikelane') {
        bikeLaneMeters = quantity;
      }
      weightedCoolingArea += quantity * brush.coolingFactor;
    }

    const costCad = Math.round(quantity * brush.costCadPerUnit);
    const savingsCad = Math.round(quantity * brush.annualSavingsCadPerUnit);
    const co2 = Math.round(quantity * brush.co2KgPerUnitPerYear);
    const stormwater = Math.round(quantity * brush.stormwaterLitersPerUnit);
    const produce = Math.round(quantity * brush.produceKgPerUnitPerYear);
    const solar = Math.round(quantity * brush.solarKwhPerUnitPerYear);

    totalCostCad += costCad;
    annualSavingsCad += savingsCad;
    co2KgPerYear += co2;
    stormwaterLitersPerStorm += stormwater;
    produceKgPerYear += produce;
    solarKwhPerYear += solar;

    if (quantity > 0) {
      breakdown.push({
        brushId,
        name: brush.name,
        unitLabel: brush.unitLabel,
        quantity,
        costCad,
        annualSavingsCad: savingsCad,
        co2KgPerYear: co2,
        stormwaterLiters: stormwater,
        produceKgPerYear: produce,
        solarKwhPerYear: solar,
      });
    }
  }

  const totalUpgradedSqMeters = allAreaCells.size;
  const estimatedTreesPlanted =
    treeAreaSqMeters > 0
      ? Math.max(1, Math.round(treeAreaSqMeters / SQ_METERS_PER_TREE))
      : 0;

  // Asymptotic cooling curve: strictly driven by living green cover (trees,
  // depaved rain gardens & planted beds), saturating realistically at MAX_SURFACE_COOLING_C.
  const coverageRatio = weightedCoolingArea / Math.max(1, location.studyAreaSqMeters);
  const surfaceCoolingCelsius =
    weightedCoolingArea <= 0
      ? 0
      : Number(
          (MAX_SURFACE_COOLING_C * (1 - Math.exp(-3.4 * coverageRatio))).toFixed(1),
        );

  // Canopy % increase relative to site study area (capped at 85% max feasible cover)
  const canopyGainPct = Number(
    Math.min(
      85 - location.baselineCanopyPct,
      (treeAreaSqMeters / Math.max(1, location.studyAreaSqMeters)) * 100,
    ).toFixed(1),
  );
  const projectedCanopyPct = Number(
    (location.baselineCanopyPct + canopyGainPct).toFixed(1),
  );

  const paybackYears =
    annualSavingsCad > 0
      ? Number((totalCostCad / annualSavingsCad).toFixed(1))
      : null;

  const budgetUtilizationPct =
    budgetTier.budgetCad > 0
      ? Math.round((totalCostCad / budgetTier.budgetCad) * 100)
      : 0;

  return {
    totalUpgradedSqMeters,
    bikeLaneMeters,
    estimatedTreesPlanted,
    co2KgPerYear,
    stormwaterLitersPerStorm,
    surfaceCoolingCelsius,
    produceKgPerYear,
    solarKwhPerYear,
    baselineCanopyPct: location.baselineCanopyPct,
    projectedCanopyPct,
    canopyGainPct,
    oakvilleCanopyTargetPct: OAKVILLE_CANOPY_TARGET_PCT,
    totalCostCad,
    annualSavingsCad,
    paybackYears,
    budgetUtilizationPct,
    isOverBudget: totalCostCad > budgetTier.budgetCad,
    recommendedGrant: recommendFundingStream(totalCostCad),
    breakdown,
  };
}
