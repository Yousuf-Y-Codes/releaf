# ReLeaf — Presentation Script, Judge Q&A & Devpost Copy

---

## Part 1: 2-Minute Live Table Demo Script (Best Pitch Blueprint)

> **Setup before judges walk up:**
> - Have **ReLeaf** open at `http://localhost:5173` on **Iroquois Ridge HS & Glenashton Dr** (clear canvas so they watch you draw live!).
> - Have your **laptop stylus** in your hand.
> - Have a second terminal tab ready with `python3 python_tools/proposal_analyzer.py python_tools/sample_irhs_design.json` ready to hit Enter if a judge asks about the Python workshop bonus.

### 0:00 – 0:25 | The Hook (Relatable + Local)
> "Hi! I built **ReLeaf**—urban heat and flood *relief* by *re-leafing* Oakville's streets.
>
> Right now, the Town of Oakville has an official target of **40% tree canopy by 2057**, and Halton Environmental Network runs programs like **OakvilleReady** and **Generation Green** where students and residents can pitch local climate projects. The problem is, normal people don't know how to use complex CAD or GIS software—so when you walk past a scorching concrete parking lot like the one right outside Iroquois Ridge, you have no easy way to visualize a fix or estimate what it would cost."

### 0:25 – 1:05 | Draw on the school, on purpose
- **[ACTION: Point at the full-bleed map centered on Iroquois Ridge High School with the floating landmark pins visible: `Iroquois Ridge HS`, `Community Centre`, `IRHS Parking Lot`, `Glenashton Dr • Transit`, `Sports Field`.]**
> "So this is literally **Iroquois Ridge High School** right here—loaded with real OpenStreetMap building, parking lot, sports field, and road footprints. Trees and rain gardens are allowed on the school field. Houses and yards are blocked. Watch what happens when I pick **Protected Bike Lane**: **Glenashton Drive** glows green, and the school roof and the houses turn red."
- **[ACTION: Intentionally tap the stylus on the Iroquois Ridge HS roof first so the friendly red toast pops up: *"Can't place a Bike Lane on Iroquois Ridge High School — draw along the road corridor instead!"*]**
> "It actually understands real urban zoning—you can't put a bike lane on top of our school roof or plant trees in active traffic! Now let's draw the bike lane right along Glenashton Drive, depave part of the hot **IRHS Parking Lot** into a Rain Garden, and add native canopy trees."
- **[ACTION: Draw smoothly with your stylus on the green zones, then point to the big readable everyday cards on the right.]**
> "Instead of confusing raw numbers, ReLeaf translates everything immediately—how many **bathtubs of floodwater** we kept off the street, how many **kilometers of driving** we offset every year, and our progress toward Oakville's **40% canopy goal**. And if I scribble over the same spot twice, my **1m × 1m grid** deduplicates overlaps so the math never double-counts."

### 1:05 – 1:35 | Sketch vs budget, then compare
- **[ACTION: Click `Budget` in the top bar. The right panel has the grant buttons.]**
> "Sketch mode has no spending cap. Budget mode uses a real number: the **$15k Generation Green** school grant, the **$50k OakvilleReady** grant, or **$250k** of town capital. The panel has three goals. Compare slides the map between the lot as it is and what you just drew."

### 1:35 – 2:00 | Export, Python Workshop Bonus & Close
- **[ACTION: Click `Proposal` in the top bar.]**
> "Finally, one click turns your sketch into a printable **1-page OakvilleReady proposal**—and exports `design.json` into my **Python companion tool** built from today's *Intro to Python* workshop, which computes a full **10-year municipal cashflow and carbon report**. It even has an **Offline Blueprint mode** so it works without Wi-Fi. Want to try drawing a rain garden or solar canopy on the parking lot yourself?"
- **[ACTION: Offer the judge your stylus! Judges LOVE touching a working demo.]**

---

## Part 2: Top 10 Judge Questions & Crisp Answers

1. **Q: Where do your CO₂, stormwater, and CAD cost numbers come from?**
   > "They're conservative Ontario benchmarks—like ~$575/tree for urban forestry planting, ~$155/m² for Depave rain gardens based on Green Communities Canada & Credit Valley Conservation, and NRCan Southern Ontario solar insolation (~175 kWh/m²/yr). Every single formula and source is transparent right inside the **Math** button in the app."

2. **Q: What happens if someone scribbles over the same area 10 times—does it fake huge numbers?**
   > "No! I built a **1m × 1m spatial grid rasterizer** in `src/engine/geoMath.ts`. It projects every stroke into local meters and inserts each covered square meter into a `Set`. Overlapping strokes are automatically deduplicated, and I wrote automated Vitest unit tests specifically proving that drawing a stroke 3 times on the same spot yields the exact same square meters."

3. **Q: Do the drawings break if you zoom or pan the map?**
   > "Not at all—every stylus point is converted from pixels to real `[lat, lng]` coordinates on pointer draw and re-projected whenever Leaflet moves or zooms. You can switch to **Pan** mode, zoom in or out, and your trees stay glued to Iroquois Ridge's parking lot."

4. **Q: How is this economically viable in the real world?**
   > "ReLeaf is lightweight, zero-server web software that municipalities, BIAs, schools, and community groups like HEN can embed into public consultations at near-zero hosting cost. It bridges the gap between resident ideas and municipal budgets by showing realistic CAD costs, payback periods, and grant tiers right upfront—saving planners hours of back-and-forth."

5. **Q: How did you integrate a Hack the Ridge workshop?**
   > "I attended the **Introduction to Python** workshop and built `python_tools/proposal_analyzer.py` (with automated Python `unittest` tests). It takes the `design.json` exported from the web app—or runs interactively in the terminal—to compute a 10-year cumulative climate & cashflow projection including a 2.5%/yr maintenance allowance, and writes a Markdown grant report."

6. **Q: Why didn't you just use Google Maps or an AI chatbot?**
   > "An AI chatbot gives generic text paragraphs, and full GIS tools like QGIS have a huge learning curve. ReLeaf turns urban sustainability into a **tactile, visual 30-second sketching experience** grounded in real local Oakville geography and math."

7. **Q: What if the Wi-Fi goes down during a community workshop?**
   > "Just click **Offline Blueprint** in the top bar! I built a geographic canvas drafting underlay so residents can sketch, run all spatial math, and export proposals with zero internet connection."

8. **Q: How does your surface cooling calculation avoid unrealistic results?**
   > "Instead of linear multiplication—which could claim a street drops by 30°C—it uses an exponential saturation curve (`5.5 * (1 - e^(-3.4 * coverage))`) capped at **−5.5°C**, matching real urban heat-island cooling studies."

9. **Q: Can this scale outside Oakville?**
   > "Yes! Because the spatial engine uses standard WGS84 `[lat, lng]` coordinates and Haversine geometry, adding any Canadian city is just adding a location preset and regional unit costs to `src/data/oakvilleData.ts`."

10. **Q: What was the hardest technical challenge you solved today?**
    > "Getting smooth stylus pressure drawing (`PointerEvent` with `touch-action: none`) synced seamlessly on top of Leaflet's zoom/pan coordinate system, and implementing the 1m² grid deduplication so the live math stays accurate in real time."

---

## Part 3: Ready-to-Paste Devpost Submission Copy

### Project Name
**ReLeaf**

### Tagline (One-Liner)
*Draw trees, rain gardens, bike lanes & solar canopies onto real Oakville streets with a stylus — see live climate impact & CAD municipal ROI, and export a 1-page community proposal.*

### Inspiration
The Town of Oakville has an official goal of **40% urban forest canopy by 2057**, and **Halton Environmental Network (HEN)** runs programs like **OakvilleReady** and **Generation Green** so residents and students can champion local climate projects. Yet everyday residents don't have access to GIS or CAD software to visualize how a hot concrete parking lot (like the one outside Iroquois Ridge High School on Glenashton Drive) could be transformed—or estimate what it would actually cost and save the city. I wanted to turn urban sustainability planning into something as intuitive as sketching with a pen on a map.

### What It Does
- **Stylus-First Geo-Locked Sketching:** Draw directly onto live **Satellite**, **Street**, or **Offline Architectural Blueprint** views of Oakville (Iroquois Ridge HS, Oakville GO, Kerr Village) with pressure-sensitive pen, touch, or mouse input.
- **5 Oakville-Aligned Green Brushes:** Native Canopy Trees, Depave Rain Gardens, Protected Bike & Transit Lanes, Halton Food Gardens, and Solar Parking Canopies.
- **Honest 1m² Spatial Math:** Deduplicates overlapping brushstrokes on a 1m × 1m grid and uses Haversine distance for bike lanes to compute cooling (°C), stormwater absorption (L/storm), CO₂ reduction (kg/yr), Oakville 40% canopy progress, and local food/solar outputs.
- **Municipal Cost & CAD ROI:** Estimates Ontario capital cost, annual savings, payback period, and automatically matches designs to real funding tiers (*HEN Generation Green $15k*, *HEN OakvilleReady ORCCA $50k*, or *Town of Oakville Capital*).
- **Before / After Curtain & 1-Page Proposal Export:** Compare original concrete vs. redesigned street, print a 1-page PDF proposal, download a PNG sketch, or export `design.json`.
- **Python 10-Year Financial & Climate Analyzer *(Workshop Implementation)*:** Feed any exported `design.json` into `python_tools/proposal_analyzer.py` to generate a 10-year municipal cashflow, maintenance allowance, QEW car-equivalents removed, and grant-ready Markdown report.

### How I Built It
- **Frontend:** React 19, TypeScript (strict mode), Vite, Tailwind CSS, Leaflet, and a high-DPI HTML5 Canvas overlay using `PointerEvent` pressure APIs.
- **Spatial & Economic Engine:** Pure TypeScript geometry (`src/engine/geoMath.ts` & `src/engine/impactCalculator.ts`) verified with **7 Vitest unit tests**.
- **Python Companion CLI *(Intro to Python Workshop Bonus)*:** Standard-library Python 3 analyzer (`python_tools/proposal_analyzer.py`) verified with **4 Python `unittest` tests**.

### Challenges I Ran Into
- Keeping hand-drawn stylus strokes geographically anchored while panning and zooming a Leaflet map without canvas blur on HiDPI displays.
- Preventing users from accidentally inflating CO₂ or stormwater stats by painting over the same spot multiple times—solved with a 1m² spatial cell `Set` deduplicator.
- Ensuring the app works reliably even without Wi-Fi during live judging—solved with a built-in geographic **Offline Blueprint** mode.

### Accomplishments That I'm Proud Of
- Built a complete, polished, zero-error solo project in a single 12-hour sprint with **11 passing automated tests** across TypeScript and Python.
- Grounded every single brush, coordinate, transit route, and grant tier in real **Oakville & Halton Environmental Network** initiatives.
- Made the live demo tactile and genuinely fun—judges can pick up a stylus and redesign Iroquois Ridge's street in 10 seconds.

### What I Learned
- Coordinate projections (`latLngToContainerPoint`, equirectangular local meters, Haversine formulas) and HTML5 `PointerEvent` stylus handling.
- How urban forestry, depaving, and green stormwater infrastructure create measurable municipal ROI—not just environmental benefits.
- Writing clean, modular, tested code across both TypeScript and Python under tight hackathon time constraints.

### What's Next for ReLeaf
- Importing live Town of Oakville Open Data (municipal tree inventory & storm sewer shapefiles) to compute exact block-level baseline canopy and flood risk.
- Adding collaborative neighbourhood voting so residents can submit and upvote sketches directly for OakvilleReady ORCCA grants and Town consultations.
