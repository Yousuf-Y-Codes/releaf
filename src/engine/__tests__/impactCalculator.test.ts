import { describe, expect, it } from 'vitest';
import { BUDGET_TIERS, OAKVILLE_LOCATIONS } from '../../data/oakvilleData';
import type { Stroke } from '../../types/sketch';
import {
  computeStrokeLengthMeters,
  haversineDistanceMeters,
  rasterizeStrokesToMeterCells,
} from '../geoMath';
import { calculateImpact, recommendFundingStream } from '../impactCalculator';

const IRHS = OAKVILLE_LOCATIONS[0];
const ORCCA_BUDGET = BUDGET_TIERS[1];

describe('ReLeaf geoMath spatial engine', () => {
  it('computes accurate Haversine distance across Glenashton Dr (~100m)', () => {
    const a = { lat: 43.479, lng: -79.688 };
    const b = { lat: 43.4799, lng: -79.688 }; // ~0.0009 deg latitude ≈ 100m
    const dist = haversineDistanceMeters(a, b);
    expect(dist).toBeGreaterThan(95);
    expect(dist).toBeLessThan(105);
  });

  it('deduplicates overlapping strokes on the 1m² grid (anti-double-counting)', () => {
    const strokeA: Stroke = {
      id: 's1',
      brushId: 'trees',
      widthMeters: 10,
      points: [
        { lat: 43.4793, lng: -79.6877, pressure: 0.7 },
        { lat: 43.4795, lng: -79.6877, pressure: 0.7 },
      ],
    };

    const singleCells = rasterizeStrokesToMeterCells([strokeA], IRHS.center);
    // Drawing the exact same stroke 3 times over the same patch must NOT triple area
    const tripleCells = rasterizeStrokesToMeterCells(
      [strokeA, { ...strokeA, id: 's2' }, { ...strokeA, id: 's3' }],
      IRHS.center,
    );

    expect(singleCells.size).toBeGreaterThan(150);
    expect(tripleCells.size).toBe(singleCells.size);
  });

  it('computes linear bike lane length accurately', () => {
    const bikeStroke: Stroke = {
      id: 'b1',
      brushId: 'bikelane',
      widthMeters: 4,
      points: [
        { lat: 43.4785, lng: -79.6885, pressure: 0.7 },
        { lat: 43.4794, lng: -79.6885, pressure: 0.7 },
      ],
    };
    const len = computeStrokeLengthMeters(bikeStroke);
    expect(len).toBeGreaterThan(95);
    expect(len).toBeLessThan(105);
  });
});

describe('ReLeaf sustainability & CAD ROI calculator', () => {
  it('returns clean zero metrics when no strokes have been drawn', () => {
    const summary = calculateImpact([], IRHS, ORCCA_BUDGET);
    expect(summary.totalUpgradedSqMeters).toBe(0);
    expect(summary.totalCostCad).toBe(0);
    expect(summary.co2KgPerYear).toBe(0);
    expect(summary.stormwaterLitersPerStorm).toBe(0);
    expect(summary.surfaceCoolingCelsius).toBe(0);
    expect(summary.paybackYears).toBeNull();
    expect(summary.projectedCanopyPct).toBe(IRHS.baselineCanopyPct);
  });

  it('computes realistic metrics and CAD payback for the IRHS sample redesign', () => {
    const summary = calculateImpact(IRHS.sampleStrokes, IRHS, ORCCA_BUDGET);

    expect(summary.totalUpgradedSqMeters).toBeGreaterThan(1000);
    expect(summary.bikeLaneMeters).toBeGreaterThan(100);
    expect(summary.estimatedTreesPlanted).toBeGreaterThan(20);
    expect(summary.co2KgPerYear).toBeGreaterThan(1000);
    expect(summary.stormwaterLitersPerStorm).toBeGreaterThan(20000);
    expect(summary.produceKgPerYear).toBeGreaterThan(100);
    expect(summary.solarKwhPerYear).toBeGreaterThan(10000);
    expect(summary.surfaceCoolingCelsius).toBeGreaterThan(0.5);
    expect(summary.surfaceCoolingCelsius).toBeLessThanOrEqual(5.5);
    expect(summary.projectedCanopyPct).toBeGreaterThan(IRHS.baselineCanopyPct);
    expect(summary.totalCostCad).toBeGreaterThan(50000);
    expect(summary.paybackYears).not.toBeNull();
    expect(summary.paybackYears!).toBeGreaterThan(3);
    expect(summary.paybackYears!).toBeLessThan(20);
    expect(summary.breakdown.length).toBe(5);
  });

  it('caps surface cooling realistically even with massive coverage', () => {
    const hugeStroke: Stroke = {
      id: 'huge',
      brushId: 'trees',
      widthMeters: 120,
      points: [
        { lat: 43.478, lng: -79.689, pressure: 0.8 },
        { lat: 43.4805, lng: -79.686, pressure: 0.8 },
      ],
    };
    const summary = calculateImpact([hugeStroke], IRHS, ORCCA_BUDGET);
    expect(summary.surfaceCoolingCelsius).toBeLessThanOrEqual(5.5);
    expect(summary.projectedCanopyPct).toBeLessThanOrEqual(85);
  });

  it('matches Oakville / HEN funding streams accurately by cost', () => {
    expect(recommendFundingStream(0)).toContain('Draw on the map');
    expect(recommendFundingStream(12000)).toContain('Generation Green');
    expect(recommendFundingStream(42000)).toContain('ORCCA');
    expect(recommendFundingStream(180000)).toContain('Town of Oakville');
  });

  it('produces zero street cooling & zero stormwater for Solar Panels alone', () => {
    const solarStroke: Stroke = {
      id: 'solar-only',
      brushId: 'solar',
      widthMeters: 12,
      points: [
        { lat: 43.4875, lng: -79.7008, pressure: 0.8 },
        { lat: 43.4878, lng: -79.7004, pressure: 0.8 },
      ],
    };
    const s = calculateImpact([solarStroke], IRHS, ORCCA_BUDGET);
    expect(s.surfaceCoolingCelsius).toBe(0);
    expect(s.stormwaterLitersPerStorm).toBe(0);
    expect(s.canopyGainPct).toBe(0);
    expect(s.solarKwhPerYear).toBeGreaterThan(10000);
    expect(s.co2KgPerYear).toBeGreaterThan(500);
  });

  it('produces zero street cooling & zero stormwater for Bike Lanes alone', () => {
    const bikeStroke: Stroke = {
      id: 'bike-only',
      brushId: 'bikelane',
      widthMeters: 4,
      points: [
        { lat: 43.48737, lng: -79.69952, pressure: 0.72 },
        { lat: 43.4884, lng: -79.69834, pressure: 0.72 },
      ],
    };
    const s = calculateImpact([bikeStroke], IRHS, ORCCA_BUDGET);
    expect(s.surfaceCoolingCelsius).toBe(0);
    expect(s.stormwaterLitersPerStorm).toBe(0);
    expect(s.bikeLaneMeters).toBeGreaterThan(100);
    expect(s.co2KgPerYear).toBeGreaterThan(400);
  });

  it('produces cooling & canopy for Trees, flood relief for Rain Gardens, and produce for Food Gardens', () => {
    const treeStroke: Stroke = {
      id: 'tree-only',
      brushId: 'trees',
      widthMeters: 12,
      points: [
        { lat: 43.4882, lng: -79.6998, pressure: 0.8 },
        { lat: 43.4886, lng: -79.7001, pressure: 0.8 },
      ],
    };
    const trees = calculateImpact([treeStroke], IRHS, ORCCA_BUDGET);
    expect(trees.surfaceCoolingCelsius).toBeGreaterThan(0);
    expect(trees.canopyGainPct).toBeGreaterThan(0);
    expect(trees.estimatedTreesPlanted).toBeGreaterThan(10);

    const rainStroke: Stroke = { ...treeStroke, id: 'rain-only', brushId: 'raingarden' };
    const rain = calculateImpact([rainStroke], IRHS, ORCCA_BUDGET);
    expect(rain.stormwaterLitersPerStorm).toBeGreaterThan(20000);
    expect(rain.canopyGainPct).toBe(0);

    const foodStroke: Stroke = { ...treeStroke, id: 'food-only', brushId: 'foodgarden' };
    const food = calculateImpact([foodStroke], IRHS, ORCCA_BUDGET);
    expect(food.produceKgPerYear).toBeGreaterThan(500);
    expect(food.solarKwhPerYear).toBe(0);
  });
});
