# ReLeaf — Draw a Cooler, Greener Oakville

> **Hack the Ridge 2026 (Solo Submission)** • *Theme: City Sustainability*
>
> **ReLeaf** (*urban heat & flood relief + re-leafing streets*) is a stylus-first civic design sketchbook that lets Oakville students and residents draw trees, depaved rain gardens, bike lanes, community food gardens, and solar canopies directly onto real streets—seeing live environmental impact and **CAD municipal ROI** per brushstroke, and exporting a 1-page **OakvilleReady / Town of Oakville** proposal.

---

## The Problem
- The **Town of Oakville** has an official goal of **40% urban forest canopy by 2057** and actively promotes **Depave** and **Rain Garden** projects to fight summer heat islands and storm flooding.
- **Halton Environmental Network (HEN)** empowers residents and high schoolers to propose local climate action through **OakvilleReady (ORCCA Grants)**, **Generation Green**, and **Halton Food**.
- **The Gap:** Everyday residents and students don't have CAD or GIS software to visualize how an ugly concrete parking lot (like the one outside **Iroquois Ridge High School on Glenashton Drive**) could be transformed—or estimate what it would actually cost and save the town.

## What ReLeaf Does
1. **Full-Bleed Stylus-First Studio:** Draw directly on top of **Satellite Imagery**, **Street Map**, or an **Offline Architectural Blueprint** (built from real OpenStreetMap footprints!) using a laptop pen (`PointerEvent` pressure), touch, or mouse. Strokes are saved in real `[lat, lng]` coordinates so they stay anchored when panning/zooming.
2. **Real OpenStreetMap Location Pins & Smart Zoning:** ReLeaf embeds the actual footprints of **Iroquois Ridge High School**, **Iroquois Ridge Community Centre**, **IRHS Parking Lots**, **Glenashton Drive (Transit 20/56/80)**, and **Sports Fields** (plus Oakville GO & Kerr Village). Green dashed highlights show ideal spots for your active brush, red hatched overlays mark restricted spots, live hover pills tell you where you're pointing, and strict zoning blocks unrealistic placements (like planting trees in active traffic or building a bike lane across a school roof!).
3. **Playground Mode vs. Budget Challenge Mode:**
   - **Playground Mode (No Budget Limit):** Pure creative sandbox with zero budget caps (still shows estimated CAD cost & payback as helpful info).
   - **Budget Challenge Mode:** Pick a real Oakville funding tier (*$15k Generation Green*, *$50k HEN OakvilleReady ORCCA*, *$250k Town Capital*) OR set any **custom CAD budget**, optionally lock drawing when the budget runs out, and complete a 3-goal Oakville sustainability challenge!
4. **Anti-Double-Counting 1m² Spatial Math & Easy-to-Read Impact:** Deduplicates overlapping brushstrokes on a `1m × 1m` grid (`Set<string>`), uses exact **Haversine** length for bike lanes, and translates metrics into relatable everyday terms (*bathtubs of floodwater*, *km of driving avoided*, *Oakville homes powered*).
5. **Custom Hand-Drawn Krita Art Support (`public/art/`):** Drop any transparent PNG drawn with a stylus (`logo.png`, `trees.png`, `raingarden.png`, `bikelane.png`, `foodgarden.png`, `solar.png`, `mascot.png`) into `public/art/` and the UI automatically displays it.
6. **Before / After Curtain, 1-Page Proposal Export & Python 10-Year Analyzer *(Workshop Implementation)*:** Compare raw concrete vs. your redesign, export a printable 1-page PDF proposal or `design.json`, and run `python_tools/proposal_analyzer.py` for a full 10-year municipal financial & climate report.

---

## Architecture

```mermaid
flowchart LR
    Stylus["Stylus / Mouse PointerEvents"] --> Canvas["MapCanvas (Leaflet + High-DPI Canvas)"]
    Canvas --> Geo["Geo-Locked Strokes ([lat, lng])"]
    Geo --> Engine["Spatial & ROI Engine (src/engine/)"]
    Engine --> Dash["Live Sustainability & CAD ROI Dashboard"]
    Geo --> Modal["1-Page Proposal Modal (PDF / PNG / JSON)"]
    Modal -->|"design.json"| Py["Python 10-Yr Analyzer (python_tools/)"]
    Py --> Report["OakvilleReady_Proposal_Report.md"]
```

---

## Hack the Ridge Workshop Implementation Bonus
- **Workshop Attended:** *Introduction to Python*
- **How It Was Implemented:** Built [`python_tools/proposal_analyzer.py`](python_tools/proposal_analyzer.py) using pure Python 3 standard library (plus [`python_tools/test_proposal_analyzer.py`](python_tools/test_proposal_analyzer.py) unit tests). It provides both:
  1. An **interactive CLI estimator** (`input()` / `print()`) for rapid terminal modeling, and
  2. A **JSON pipeline** that ingests `design.json` exported from the ReLeaf web app to calculate a 10-year municipal cashflow, break-even year, QEW car-equivalents removed, and grant-ready Markdown brief (`OakvilleReady_Proposal_Report.md`).

---

## Project Structure

```text
releaf/
├── src/
│   ├── types/sketch.ts                  # Strongly typed data models
│   ├── data/oakvilleData.ts             # Oakville sites, funding tiers, cited Ontario coefficients
│   ├── engine/
│   │   ├── geoMath.ts                   # Haversine distance & 1m² deduplicated spatial grid
│   │   ├── impactCalculator.ts          # Environmental impact & CAD municipal ROI engine
│   │   └── __tests__/impactCalculator.test.ts
│   ├── components/
│   │   ├── MapCanvas.tsx                # Leaflet + pressure-sensitive stylus canvas + offline blueprint
│   │   ├── BrushToolbar.tsx             # Mode switcher, 5 brushes, undo/redo, sample loader
│   │   ├── ImpactDashboard.tsx          # 40% canopy tracker, KPIs, CAD budget & math modal
│   │   ├── ProposalModal.tsx            # Printable 1-page proposal, PNG & JSON export
│   │   └── SketchIcons.tsx              # Hand-drawn-style ReLeaf logo & brush SVGs
│   └── App.tsx                          # Main layout, state history, localStorage, hotkeys
├── python_tools/
│   ├── proposal_analyzer.py             # 10-year projection CLI & Markdown report generator
│   ├── sample_irhs_design.json          # Sample Iroquois Ridge HS export
│   └── test_proposal_analyzer.py        # Python unittest suite
└── docs/
    ├── HOW_IT_WORKS.md                  # Plain-English breakdown of every file & formula
    └── PRESENTATION_SCRIPT.md           # 2-minute live pitch, Judge Q&A & Devpost copy
```

---

## Running Locally & Testing

### Prerequisites
- Node.js 20+ and npm
- Python 3.10+ (standard library only, no `pip install` required)

### 1. Run the ReLeaf Web App
```bash
npm install
npm run dev
```
Open the local URL printed by Vite (usually `http://localhost:5173`).

### 2. Run Automated Tests & Production Build
```bash
npm test                                                       # 18 Vitest spatial, ROI & smart zoning tests
npm run build                                                  # TypeScript strict check + Vite bundle
python3 -m unittest python_tools/test_proposal_analyzer.py -v  # 4 Python analyzer unit tests
```

### 3. Run the Python 10-Year Analyzer
```bash
# Analyze the included Iroquois Ridge HS sample design (or your exported design.json)
python3 python_tools/proposal_analyzer.py python_tools/sample_irhs_design.json

# Or launch interactive terminal mode
python3 python_tools/proposal_analyzer.py
```

---

## Originality & Artwork Disclosure
- All code, spatial geometry, zoning logic, UI layout, tests, and Python tools in this repository were written fresh during Hack the Ridge 2026.
- **Original Hand-Drawn Art (`public/art/`):** ReLeaf's hand-drawn UI textures and tutorial art are the author's own original Krita illustrations reused from prior personal projects (*Terry — Your Terra Companion* and *Hedgehog Bounce*) and personal sketches:
  - **9-slice UI panels & Settings frame (`public/art/ui/`):** stitched-wood panel tiles (`box_tile.png`, `box_tile_pressed.png` derived from `box.png`/`box_pressed.png`) and hand-drawn Settings menu frame (`settings_screen.png`).
  - **Tutorial scene & mascots (`public/art/` & `public/art/ui/`):** **Terry** (`mascot.png`, `terry_gold.png`, `terry_rose.png`), **Hedgehog** (`hedgehog.png`, `hedgehog_walk.png`), and painted meadow backdrop (`meadow_bg.png`).
  - **App emblem:** hand-drawn leaf (`public/art/logo.png`).

## Documentation for Presenting
- Read [`docs/HOW_IT_WORKS.md`](docs/HOW_IT_WORKS.md) for a plain-English explanation of every file and formula.
- Read [`docs/PRESENTATION_SCRIPT.md`](docs/PRESENTATION_SCRIPT.md) for the 2-minute live stylus table demo script, Judge Q&A cheat sheet, and ready-to-paste Devpost answers.
