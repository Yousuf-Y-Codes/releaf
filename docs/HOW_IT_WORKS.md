# How ReLeaf Works — Plain-English Guide for Presenting

Read this before judging so you can confidently explain **any file, feature, or formula** in your project!

---

## 1. Big Picture (How All the Pieces Fit Together)
ReLeaf has **two clean halves**:
1. **The Interactive Web Studio (`src/`)** — Built with React, TypeScript, Tailwind CSS, Leaflet, and an HTML5 `<canvas>` overlay. Everything runs right in the browser with zero server setup and works even offline.
2. **The Python 10-Year Proposal Analyzer (`python_tools/`)** — Built with pure Python 3 (applying the *Introduction to Python* workshop). It reads any `design.json` exported from the web app and calculates a full 10-year financial & climate projection.

---

## 2. File-by-File Map (What Every Single File Does)

### Data & Types
- **`src/types/sketch.ts`** — The TypeScript "blueprints" (interfaces) describing what a `Stroke`, `GeoPoint`, `BrushDefinition`, `OakvilleLocation`, and `ImpactSummary` look like so bugs get caught before the app even runs.
- **`src/data/oakvilleData.ts`** — All real Oakville facts & conservative Ontario unit numbers in one place:
  - **5 Brushes:** Native Canopy Trees, Depave Rain Garden, Protected Bike Lane, Halton Food Garden, Solar Parking Canopy.
  - **3 Oakville Sites:** Iroquois Ridge HS (`1123 Glenashton Dr`, Transit Lines 20/56/80), Oakville GO (`214 Cross Ave`), and Kerr Village (`Kerr St & Lakeshore Rd W`).
  - **3 Real Funding Tiers:** HEN Generation Green (`$15k`), HEN OakvilleReady ORCCA (`$50k`), and Town of Oakville Streetscape (`$250k`).
  - **1-Click Sample Redesigns:** Realistic pre-placed strokes for each site so judges can see a rich example instantly.

### The Brain: Spatial Math, Smart Zoning & CAD ROI Engine (`src/engine/`)
- **`src/engine/zoning.ts`** — Real urban land-use validation powered by **actual OpenStreetMap polygons** for Iroquois Ridge HS (`43.4888, -79.6993`), Iroquois Ridge Community Centre, IRHS Parking Lots, Sports Fields, and Glenashton Drive (plus Oakville GO & Kerr Village):
  - Uses ray-casting **point-in-polygon** checks for buildings, parking lots, parks, and sports fields, plus **point-to-polyline meter distance** for street corridors.
  - Evaluates every brush against every zone (`ideal`, `allowed`, or `blocked`) so ReLeaf highlights valid spots in emerald, marks blocked zones in red hatching, shows live location names on hover, and prevents illegal placements (like trees in active traffic or bike lanes through the school roof!).
- **`src/engine/geoMath.ts`** — Turns your brushstrokes into real-world Oakville measurements:
  - **`haversineDistanceMeters(a, b)`**: Standard spherical Earth formula to measure exact meters along a **Bike Lane**.
  - **`latLngToLocalMeters(point, origin)`**: Converts latitude/longitude into simple `(x, y)` meters around the school so we can measure ground area cleanly.
  - **`rasterizeStrokesToMeterCells(strokes, origin)`**: **Your coolest technical talking point!** Imagine laying a giant grid of `1m × 1m` squares over Iroquois Ridge's parking lot. Wherever your brush touches, we add that square's ID (`"x,y"`) into a JavaScript `Set`. Because a `Set` only stores unique items, **scribbling over the same spot 5 times still only counts it once**—zero fake/double-counted CO₂ or cost!
  - **`metersPerPixelAtZoom(lat, zoom)`**: Keeps your brush physically accurate on screen (e.g., a `10m` tree brush automatically shrinks/grows visually when you zoom out/in).
- **`src/engine/impactCalculator.ts`** — Multiplies those exact `m²` and `m` measurements by our conservative Ontario coefficients to calculate:
  - **Oakville Canopy % Gain** toward the official **40% by 2057** goal.
  - **Surface Cooling (°C)** using an asymptotic curve (`5.5 * (1 - e^(-3.4 * coverage))`) so it rises realistically and caps at `-5.5°C` instead of claiming an impossible `-40°C`!
  - **Stormwater Absorbed (L/storm)** for a heavy 25mm Oakville rainstorm.
  - **CO₂ Reduced (kg/yr)**, **Local Produce (kg/yr)**, and **Solar Energy (kWh/yr)**.
  - **Municipal Economics (CAD):** Capital cost, annual municipal savings, simple payback period (`cost / annualSavings`), budget % bar, and automatic grant recommendation.
- **`src/engine/__tests__/impactCalculator.test.ts`** — 7 automated unit tests proving the Haversine math, anti-double-counting grid, cooling cap, and CAD ROI math all work accurately.

### The Visual Interface (`src/components/` + `src/App.tsx`)
- **`src/components/ArtIcon.tsx` + `public/art/`** — Automatically loads custom hand-drawn Krita PNGs (`logo.png`, `trees.png`, `raingarden.png`, `bikelane.png`, `foodgarden.png`, `solar.png`, `mascot.png`) if placed in `public/art/`, falling back smoothly to crisp built-in vector SVGs.
- **`src/components/MapCanvas.tsx`** — Full-bleed interactive map with floating clickable Oakville landmark pins, visual valid/blocked zone overlays, live hover zone status pill, pressure-sensitive stylus drawing (`PointerEvent`), Before/After curtain, and an **Offline Blueprint** rendered from the real OpenStreetMap footprints!
- **`src/components/BrushToolbar.tsx`** — Procreate/Figma-style floating bottom-center dock with large tactile brush tiles, ground-scale width slider (`3m–24m`), Draw/Erase/Pan buttons, Undo/Redo/Clear, and 1-click **Sample** preset.
- **`src/components/ImpactDashboard.tsx`** — Collapsible floating right drawer with **3 uncluttered tabs**:
  1. **Impact:** Big high-contrast numbers with everyday translations (*bathtubs of floodwater*, *km of driving avoided*, *Oakville homes powered*) + Oakville 40% Canopy gauge.
  2. **Mode / Budget:** Switch between **Playground Mode (No Budget)** and **Budget Challenge Mode** (real grants or custom CAD slider, remaining balance, optional hard budget lock, 3-goal Oakville Challenge checklist, and Smart Zoning toggle).
  3. **Details:** Visual bar chart breakdown + transparent **"View Formulas & Ontario Sources"** modal.
- **`src/components/ProposalModal.tsx`** — Clean 1-page printable **OakvilleReady / Town of Oakville Proposal** showing your sketched blueprint snapshot, KPI strip, itemized CAD table, and buttons for **Print / Save PDF**, **Download PNG**, and **Export `design.json`**.
- **`src/components/SketchIcons.tsx`** — Hand-drawn-style SVG logo and brush icons.
- **`src/App.tsx`** — Connects everything together, manages Undo/Redo stacks, saves your sketches automatically in `localStorage` per Oakville location, and adds keyboard shortcuts (`1–5` brushes, `D` draw, `E` erase, `P` pan, `Ctrl+Z` undo).

### The Python Workshop Module (`python_tools/`)
- **`python_tools/proposal_analyzer.py`** — Pure Python 3 standard-library CLI tool:
  - Reads an exported `design.json` (or prompts interactively with `input()` if run with no arguments).
  - Projects **10 years** of municipal cashflow (accounting for 2% annual utility/stormwater cost inflation AND a 2.5%/yr routine maintenance budget!), calculates the break-even year, converts 10-year CO₂ into equivalent passenger cars taken off the QEW, multiplies stormwater across 18 heavy Ontario storms/year, and saves a clean Markdown brief (`OakvilleReady_Proposal_Report.md`).
- **`python_tools/test_proposal_analyzer.py`** — 4 automated Python `unittest` tests verifying the 10-year math and file output.

---

## 3. Useful Shortcuts During Your Demo
- **`1`–`5`** — Instantly switch between the 5 green brushes
- **`D` / `E` / `P`** — Switch between Draw, Erase, and Pan/Zoom
- **`Ctrl + Z` / `Ctrl + Y`** — Undo / Redo
- **Offline Backup:** If school Wi-Fi lags during judging, click **`Offline Blueprint`** in the top bar—your sketches stay right where they are on a crisp architectural drafting board!
