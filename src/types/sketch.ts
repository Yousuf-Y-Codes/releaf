export type BrushId =
  | 'trees'
  | 'raingarden'
  | 'bikelane'
  | 'foodgarden'
  | 'solar';

export type MeasurementMode = 'area' | 'linear';

export type BasemapMode = 'satellite' | 'street' | 'blueprint';

export type InteractionMode = 'draw' | 'erase' | 'pan';

export type AppMode = 'playground' | 'budget';

export type ZoneKind =
  | 'building'
  | 'parking'
  | 'road'
  | 'sports'
  | 'park'
  | 'water'
  | 'forest'
  | 'residential'
  | 'commercial';

export type PlacementStatus = 'ideal' | 'allowed' | 'blocked';

export interface GeoPoint {
  lat: number;
  lng: number;
  /** Stylus / touch pressure normalized to [0.25, 1.0]. Defaults to 0.72 for mouse. */
  pressure: number;
}

export interface Stroke {
  id: string;
  brushId: BrushId;
  /** Physical width of the brush stroke on the ground in real meters. */
  widthMeters: number;
  points: GeoPoint[];
}

export interface SiteZone {
  id: string;
  name: string;
  shortLabel: string;
  kind: ZoneKind;
  /** Closed polygon of [lat, lng] vertices (for building/parking/sports/park) OR road centerline (for road). */
  coords: [number, number][];
  /** Corridor half-width in meters when kind === 'road'. */
  roadHalfWidthMeters?: number;
  /** Optional anchor point for the floating map label; defaults to polygon centroid. */
  labelPos?: [number, number];
  /** Short helpful local tip shown when hovering this landmark. */
  tip: string;
}

export interface PlacementFeedback {
  status: PlacementStatus;
  zoneName: string;
  zoneKind: ZoneKind | 'open' | 'outside';
  reason: string;
}

export interface BrushDefinition {
  id: BrushId;
  name: string;
  shortName: string;
  tagline: string;
  mode: MeasurementMode;
  color: string;
  accentColor: string;
  defaultWidthMeters: number;
  unitLabel: 'm²' | 'm';
  costCadPerUnit: number;
  annualSavingsCadPerUnit: number;
  co2KgPerUnitPerYear: number;
  stormwaterLitersPerUnit: number;
  coolingFactor: number;
  produceKgPerUnitPerYear: number;
  solarKwhPerUnitPerYear: number;
  policyAlignment: string;
  sourceNote: string;
}

export interface OakvilleLocation {
  id: string;
  name: string;
  subtitle: string;
  address: string;
  center: { lat: number; lng: number };
  /** Active playable map boundary [[southLat, westLng], [northLat, eastLng]]. */
  studyBounds: [[number, number], [number, number]];
  zoom: number;
  studyAreaSqMeters: number;
  baselineCanopyPct: number;
  localContext: string;
  /** Real OpenStreetMap footprints & roadways used for landmark labels and placement rules. */
  zones: SiteZone[];
  /** Preset sample strokes placed strictly inside valid zones for 1-click preview. */
  sampleStrokes: Stroke[];
}

export interface BudgetTier {
  id: string;
  name: string;
  funder: string;
  budgetCad: number;
  description: string;
}

export interface BrushBreakdown {
  brushId: BrushId;
  name: string;
  unitLabel: 'm²' | 'm';
  quantity: number;
  costCad: number;
  annualSavingsCad: number;
  co2KgPerYear: number;
  stormwaterLiters: number;
  produceKgPerYear: number;
  solarKwhPerYear: number;
}

export interface ImpactSummary {
  totalUpgradedSqMeters: number;
  bikeLaneMeters: number;
  estimatedTreesPlanted: number;
  co2KgPerYear: number;
  stormwaterLitersPerStorm: number;
  surfaceCoolingCelsius: number;
  produceKgPerYear: number;
  solarKwhPerYear: number;
  baselineCanopyPct: number;
  projectedCanopyPct: number;
  canopyGainPct: number;
  oakvilleCanopyTargetPct: number;
  totalCostCad: number;
  annualSavingsCad: number;
  paybackYears: number | null;
  budgetUtilizationPct: number;
  isOverBudget: boolean;
  recommendedGrant: string;
  breakdown: BrushBreakdown[];
}

export interface ExportedDesign {
  app: 'ReLeaf';
  version: '2.0';
  exportedAt: string;
  mode: AppMode;
  location: {
    id: string;
    name: string;
    address: string;
    center: { lat: number; lng: number };
  };
  budgetTier: BudgetTier;
  summary: ImpactSummary;
  strokes: Stroke[];
}
