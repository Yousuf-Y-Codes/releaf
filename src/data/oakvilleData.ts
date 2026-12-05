import type {
  BrushDefinition,
  BrushId,
  BudgetTier,
  OakvilleLocation,
  SiteZone,
} from '../types/sketch';
import rawOsmZones from './osmZones.json';

const OSM_ZONES = rawOsmZones as unknown as Record<string, SiteZone[]>;

/**
 * Town of Oakville's official Urban Forest Strategic Management Plan target:
 * 40% urban forest canopy cover by 2057.
 */
export const OAKVILLE_CANOPY_TARGET_PCT = 40;

/**
 * Average mature canopy footprint assumed per newly planted native Oakville tree.
 */
export const SQ_METERS_PER_TREE = 18;

/**
 * Cited, transparent Ontario/Oakville unit coefficients for each green intervention.
 */
export const BRUSHES: Record<BrushId, BrushDefinition> = {
  trees: {
    id: 'trees',
    name: 'Native Canopy Trees',
    shortName: 'Canopy Trees',
    tagline: 'Red oak & sugar maple shade toward Oakville’s 40% canopy goal',
    mode: 'area',
    color: '#15803d',
    accentColor: '#4ade80',
    defaultWidthMeters: 10,
    unitLabel: 'm²',
    costCadPerUnit: 32,
    annualSavingsCadPerUnit: 6.5,
    co2KgPerUnitPerYear: 1.8,
    stormwaterLitersPerUnit: 22,
    coolingFactor: 1.0,
    produceKgPerUnitPerYear: 0,
    solarKwhPerUnitPerYear: 0,
    policyAlignment: 'Town of Oakville Urban Forest Strategic Management Plan (40% canopy by 2057)',
    sourceNote: 'Based on Ontario urban forestry planting costs (~$550–$650/tree) & i-Tree Eco averages.',
  },
  raingarden: {
    id: 'raingarden',
    name: 'Depave Rain Garden',
    shortName: 'Rain Garden',
    tagline: 'Tear up hot asphalt into native bioswales that soak up storms',
    mode: 'area',
    color: '#0f766e',
    accentColor: '#38bdf8',
    defaultWidthMeters: 9,
    unitLabel: 'm²',
    costCadPerUnit: 155,
    annualSavingsCadPerUnit: 22,
    co2KgPerUnitPerYear: 0.65,
    stormwaterLitersPerUnit: 85,
    coolingFactor: 0.45, // depaving dark asphalt into planted soil lowers surface heat moderately
    produceKgPerUnitPerYear: 0,
    solarKwhPerUnitPerYear: 0,
    policyAlignment: 'Oakville Depave Paradise & Climate Emergency stormwater resilience',
    sourceNote: 'Adapted from Credit Valley Conservation & Green Communities Canada Depave guidelines.',
  },
  bikelane: {
    id: 'bikelane',
    name: 'Protected Bike & Transit Lane',
    shortName: 'Bike Lane',
    tagline: 'Safe bollard-protected cycling along Oakville Transit corridors',
    mode: 'linear',
    color: '#d97706',
    accentColor: '#fef08a',
    defaultWidthMeters: 4,
    unitLabel: 'm',
    costCadPerUnit: 125,
    annualSavingsCadPerUnit: 19,
    co2KgPerUnitPerYear: 4.5,
    stormwaterLitersPerUnit: 0,
    coolingFactor: 0, // bike lanes cut transport emissions, not street shade/temperature
    produceKgPerUnitPerYear: 0,
    solarKwhPerUnitPerYear: 0,
    policyAlignment: 'Town of Oakville Active Transportation Master Plan & Oakville Transit links',
    sourceNote: 'Quick-build protected cycling lane costs (~$125k/km CAD) from Canadian municipal pilots.',
  },
  foodgarden: {
    id: 'foodgarden',
    name: 'Halton Food Garden',
    shortName: 'Food Garden',
    tagline: 'Raised beds & schoolyard plots growing fresh local produce',
    mode: 'area',
    color: '#65a30d',
    accentColor: '#fde047',
    defaultWidthMeters: 8,
    unitLabel: 'm²',
    costCadPerUnit: 58,
    annualSavingsCadPerUnit: 15,
    co2KgPerUnitPerYear: 0.9,
    stormwaterLitersPerUnit: 32,
    coolingFactor: 0.35, // planted soil & foliage modestly cool paved ground
    produceKgPerUnitPerYear: 2.5,
    solarKwhPerUnitPerYear: 0,
    policyAlignment: 'Halton Environmental Network (HEN) Halton Food & Generation Green youth gardens',
    sourceNote: 'Conservative Ontario community garden yield (~2.5 kg/m²/season) and build cost.',
  },
  solar: {
    id: 'solar',
    name: 'Solar Panels / Canopy',
    shortName: 'Solar Panels',
    tagline: 'Generates clean Ontario electricity on flat roofs & parking lots',
    mode: 'area',
    color: '#1d4ed8',
    accentColor: '#93c5fd',
    defaultWidthMeters: 12,
    unitLabel: 'm²',
    costCadPerUnit: 310,
    annualSavingsCadPerUnit: 29,
    co2KgPerUnitPerYear: 6.2,
    stormwaterLitersPerUnit: 0, // panels redirect rain rather than absorbing it into soil
    coolingFactor: 0, // clean energy & grid decarbonization, not living tree shade
    produceKgPerUnitPerYear: 0,
    solarKwhPerUnitPerYear: 175,
    policyAlignment: 'Oakville Community Energy Plan & deep municipal decarbonization',
    sourceNote: 'NRCan Southern Ontario PV insolation estimates (~175 kWh/m²/yr) & Ontario solar benchmarks.',
  },
};

export const BRUSH_ORDER: BrushId[] = [
  'trees',
  'raingarden',
  'bikelane',
  'foodgarden',
  'solar',
];

export const BUDGET_TIERS: BudgetTier[] = [
  {
    id: 'generation-green',
    name: 'Generation Green School Grant',
    funder: 'Halton Environmental Network (HEN)',
    budgetCad: 15000,
    description: 'Youth-led schoolyard micro-project (trees, garden beds, small rain garden).',
  },
  {
    id: 'oakville-ready',
    name: 'OakvilleReady ORCCA Pilot',
    funder: 'HEN OakvilleReady Community Grant',
    budgetCad: 50000,
    description: 'Neighbourhood-scale depaving, resilience hub shading, and rain gardens.',
  },
  {
    id: 'town-streetscape',
    name: 'Town of Oakville Streetscape',
    funder: 'Town of Oakville Capital Budget',
    budgetCad: 250000,
    description: 'Full corridor upgrade with protected bike lanes, solar canopies, and canopy infill.',
  },
];

/**
 * Exact real OpenStreetMap building, parking lot, sports field, and roadway
 * coordinates for 3 iconic Oakville locations.
 */
export const OAKVILLE_LOCATIONS: OakvilleLocation[] = [
  {
    id: 'irhs-glenashton',
    name: 'Iroquois Ridge HS & Glenashton Dr',
    subtitle: 'Hack the Ridge Venue • Transit Lines 20, 56, 80',
    address: '1123 Glenashton Dr, Oakville, ON',
    center: { lat: 43.4886, lng: -79.6996 },
    studyBounds: [
      [43.4855, -79.7060],
      [43.4920, -79.6928],
    ],
    zoom: 17,
    studyAreaSqMeters: 34000,
    baselineCanopyPct: 19,
    localContext:
      'Iroquois Ridge HS & Community Centre sit beside large exposed asphalt parking lots and Glenashton Drive (Oakville Transit Lines 20, 56 & 80) — prime ground for depaving, shading, and student bike lanes.',
    zones: OSM_ZONES['irhs-glenashton'] ?? [],
    sampleStrokes: [
      {
        id: 'sample-irhs-trees-1',
        brushId: 'trees',
        widthMeters: 11,
        points: [
          { lat: 43.48855, lng: -79.70275, pressure: 0.78 },
          { lat: 43.48882, lng: -79.7024, pressure: 0.8 },
          { lat: 43.48905, lng: -79.70205, pressure: 0.78 },
        ],
      },
      {
        id: 'sample-irhs-rain-1',
        brushId: 'raingarden',
        widthMeters: 10,
        points: [
          { lat: 43.48825, lng: -79.69978, pressure: 0.8 },
          { lat: 43.48852, lng: -79.70005, pressure: 0.82 },
          { lat: 43.48878, lng: -79.70035, pressure: 0.78 },
        ],
      },
      {
        id: 'sample-irhs-solar-1',
        brushId: 'solar',
        widthMeters: 13,
        points: [
          { lat: 43.48748, lng: -79.70082, pressure: 0.8 },
          { lat: 43.48782, lng: -79.70042, pressure: 0.8 },
        ],
      },
      {
        id: 'sample-irhs-field-trees',
        brushId: 'trees',
        widthMeters: 12,
        points: [
          { lat: 43.48902, lng: -79.70158, pressure: 0.8 },
          { lat: 43.48917, lng: -79.70103, pressure: 0.82 },
          { lat: 43.48932, lng: -79.70048, pressure: 0.78 },
        ],
      },
      {
        id: 'sample-irhs-food-1',
        brushId: 'foodgarden',
        widthMeters: 9,
        points: [
          { lat: 43.48942, lng: -79.69996, pressure: 0.75 },
          { lat: 43.48955, lng: -79.69985, pressure: 0.75 },
        ],
      },
      {
        id: 'sample-irhs-bike-1',
        brushId: 'bikelane',
        widthMeters: 4,
        points: [
          { lat: 43.48678, lng: -79.70024, pressure: 0.72 },
          { lat: 43.48737, lng: -79.69952, pressure: 0.72 },
          { lat: 43.4884, lng: -79.69834, pressure: 0.72 },
          { lat: 43.48892, lng: -79.69762, pressure: 0.72 },
        ],
      },
    ],
  },
  {
    id: 'oakville-go',
    name: 'Oakville GO & Cross Ave',
    subtitle: 'Regional Transit Hub • Massive Commuter Asphalt Lot',
    address: '214 Cross Ave, Oakville, ON',
    center: { lat: 43.4555, lng: -79.6826 },
    studyBounds: [
      [43.4525, -79.6885],
      [43.4585, -79.6770],
    ],
    zoom: 17,
    studyAreaSqMeters: 44000,
    baselineCanopyPct: 12,
    localContext:
      'High-asphalt regional commuter hub with severe summer heat-island effect and heavy stormwater runoff—prime candidate for solar parking canopies, rain gardens, and active transit links.',
    zones: OSM_ZONES['oakville-go'] ?? [],
    sampleStrokes: [
      {
        id: 'sample-go-solar-1',
        brushId: 'solar',
        widthMeters: 15,
        points: [
          { lat: 43.45565, lng: -79.68405, pressure: 0.8 },
          { lat: 43.45505, lng: -79.68345, pressure: 0.8 },
        ],
      },
      {
        id: 'sample-go-rain-1',
        brushId: 'raingarden',
        widthMeters: 10,
        points: [
          { lat: 43.45632, lng: -79.68308, pressure: 0.78 },
          { lat: 43.45605, lng: -79.68275, pressure: 0.78 },
        ],
      },
      {
        id: 'sample-go-bike-1',
        brushId: 'bikelane',
        widthMeters: 4,
        points: [
          { lat: 43.45544, lng: -79.6848, pressure: 0.72 },
          { lat: 43.45634, lng: -79.68376, pressure: 0.72 },
          { lat: 43.45695, lng: -79.6824, pressure: 0.72 },
        ],
      },
    ],
  },
  {
    id: 'kerr-village',
    name: 'Kerr Village & Lakeshore Rd W',
    subtitle: 'Walkable Main Street • OakvilleReady Resilience Area',
    address: 'Kerr St & Lakeshore Rd W, Oakville, ON',
    center: { lat: 43.4443, lng: -79.6825 },
    studyBounds: [
      [43.4415, -79.6882],
      [43.4472, -79.6768],
    ],
    zoom: 17,
    studyAreaSqMeters: 26000,
    baselineCanopyPct: 16,
    localContext:
      'Vibrant neighbourhood corridor near OakvilleReady Resiliency Hubs where street trees, depave parking pockets, and community gardens protect walkers from summer heat.',
    zones: OSM_ZONES['kerr-village'] ?? [],
    sampleStrokes: [
      {
        id: 'sample-kerr-trees-1',
        brushId: 'trees',
        widthMeters: 10,
        points: [
          { lat: 43.44332, lng: -79.68325, pressure: 0.8 },
          { lat: 43.44318, lng: -79.68305, pressure: 0.8 },
        ],
      },
      {
        id: 'sample-kerr-rain-1',
        brushId: 'raingarden',
        widthMeters: 9,
        points: [
          { lat: 43.44445, lng: -79.68155, pressure: 0.78 },
          { lat: 43.44425, lng: -79.68135, pressure: 0.78 },
        ],
      },
      {
        id: 'sample-kerr-bike-1',
        brushId: 'bikelane',
        widthMeters: 4,
        points: [
          { lat: 43.44367, lng: -79.68155, pressure: 0.72 },
          { lat: 43.44412, lng: -79.68233, pressure: 0.72 },
          { lat: 43.44473, lng: -79.68339, pressure: 0.72 },
        ],
      },
    ],
  },
];
