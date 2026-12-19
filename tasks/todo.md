# Kitchen Studio – 3D material configurator

## Done
- [x] Step 1: material list scraped from boehm-interieur.com (`tools/scrape_materials.py`)
  - `data/leicht_materials.json`: 46 LEICHT front series, 408 colour names, 2 carcass colours, 47 XXL-Keramik worktop swatches
  - images in `source/kitchen/materials/{fronts,carcass,worktops}/`
  - Limits: site has NO per-colour swatches / hex values for fronts (one image per series). Steinwerk page = project photos only.

## Findings that shape the plan
- Viewer is raw WebGL1; every surface is a *procedural* shader keyed by `MAT.*` id + per-vertex colour (`aC`). No textures, no normal maps, no PBR, one global `uFront` colour.
- Kitchens are built in `viewer/design.js` (OG: ~l.114-147 north run, island, Spensa; EG galley) from `c.b(...)` boxes using `MAT.FRONT / TAJ / WAL / BRASS / BLACK`.
- Ground rule: single self-contained HTML, no external fetch -> textures must be inlined (data URIs) at build time.

## Plan (to confirm before starting)
1. **Material library** – pick a *curated* subset (~30-50 fronts + ~20 worktops/backsplashes) from the JSON, normalise to 1024² tiles (webp/jpg), add `data/kitchen_materials.json` (id, label, tile file, base colour, roughness, metalness, real-world tile size in m).
2. **Engine: texture support** in `viewer/app.js` – new `MAT.TEXT` path: sampler2D atlas + per-vertex material slot, world-space UVs (so grain/scale is metric), roughness/spec from library, optional normal-ish detail. Keep procedural materials as fallback; Plan/Designed states unchanged.
3. **Kitchen zones** – tag kitchen parts in `design.js` by role (front, tall front, worktop, backsplash, wall cabinet, carcass/plinth, handle/profile, sink/tap) for OG and EG so each role maps to a selectable material.
4. **Configurator UI** (in `shell.html`) – per kitchen (OG/EG): choose role -> series -> colour; live update; presets (current design, light, dark, wood). Saves selection to localStorage + exportable JSON.
5. **High-res output** – "Render still" button: offscreen canvas at 4K+ (tiled render + supersampling, camera presets from the `k_OG/k_EG` reference views), PNG download.
6. **Verify** – `make test`, `make shots`, side-by-side vs `source/kitchen/k_*/*.jpg`; check Plan/Designed still work.

## Decisions (owner, 2026-10-09)
- A. Separate `dist/kitchen-studio.html` (own shell + the two kitchens + fixed camera views); reuse engine code, don't touch the main viewer.
- B. Source REAL LEICHT per-colour swatches first (dealer/LEICHT downloads); only then build the library.
- C. Quality = textured materials + soft shadows/baked AO + 4K supersampled stills (no path tracer).

## Done (B)
- [x] Official LEICHT catalogue "Modern Style 2026" (leicht.com/de/service/catalog, pp.140-176) has real per-colour swatches with LEICHT numbers.
  `tools/extract_leicht_swatches.py` -> `data/leicht_swatches.json` + `source/kitchen/materials/leicht_swatches/<section>/` (266 swatches: lacquer, laminate/FENIX, wood veneer, glass, concrete, stone, ceramic, worktops incl. 683 Taj Mahal).
  Limits: ~350x110 px (150 dpi print) -> fine for colour + grain reference, too small to tile as 4K textures directly. Known nit: one duplicate (p170 carbon grey). Other catalogues on the same page (BAHIA, KYOTO brochures, AKII-IV) not mined yet.

## Milestone 1 – done (2026-10-09)
- [x] `studio/engine.js` raw-WebGL1 engine: tileable textures (REPEAT + mipmaps + aniso), per-slot materials (rough/spec/bump/metal/emissive), 2 shadow-mapped lights (sun through the windows + soft top fill), window-lit env reflections, ACES tone map, orbit/pan/zoom + click-to-select surface.
- [x] `studio/scene_og.js` OG kitchen from plan dimensions (north run, Taj Mahal niche + glass cabinets, ovens, island with hob/sink/LED) in a simplified room with the real E/S glazing.
- [x] `studio/shell.html` UI: 8 restylable surfaces (fronts, tall units, cabinet frames, worktops, backsplash, carcass, floor, walls), 312 materials (LEICHT swatches + XXL-Keramik), search, scale slider, 5 camera views, Day/Overcast/Evening, 4 presets, Save PNG, JSON export/import, localStorage.
- [x] `tools/build_studio.py` (+ `make studio`, `make studio-shots`) -> `dist/kitchen-studio.html` (9.7 MB, self-contained). `tools/studio_shot.py` for headless screenshots (needs `CHROME=` pointing at an installed Chromium).
- Verified: headless SwiftShader renders, no console errors; presets/lighting/views switch; pick test hits front/worktop/backsplash/wallcab/floor/tall.

## Known quality gaps (-> milestone 2)
- Textures are 350 px swatches mirrored 2x2: visible mirror symmetry/banding on stone & floor. Fix = patch-quilting synthesis to large seamless textures at build time (+ larger XXL images).
- Lighting: no AO / GI, shadows only from 2 lights -> add baked AO, 4K supersampled export, soft sun.
- Geometry: fronts are flat slabs (no grip profile), no props, simplified room; Spensa side, tile zone and dining area not modelled.
- Defaults are my pick from the swatch catalogue (greige = 134 olive grey, floor = 266 wild oak barrique) - confirm against the Miele/LEICHT offer.

## Milestone 2 - done (2026-10-09)
- [x] EG rental galley (`studio/scene_eg.js`) from the Holzin plans: tall wall (fridge, Miele oven H 7860, pantry, 2 doors, alu grip rail at 0.89), run 2960 (dishwasher, sink/bins, drawers, hob unit, spice pull-out, worktop 0.92, backsplash to 1.22), window per Ansicht B (sill 1.275). OG/EG switch in the UI, per-kitchen state in localStorage.
- [x] Quality: depth pre-pass + SSAO, slope-scaled shadow bias, brighter environment for metals.
- [x] 4K stills: `E.still(W,H,passes)` renders tiled with sub-pixel jitter (AA), jittered sun disc (soft shadows) and jittered dome fill (soft AO); UI "Render still..." (1280x720 .. 5120x2880, 8/32/96 passes), dashed 16:9 frame. Idle preview refines itself (10 passes) when the camera stops.
- [x] Textures: non-mirrored seamless synthesis (`tools/texsynth.py`) for wood/laminate/granular stone/XXL; veined stones (kurtosis > 12: Taj Mahal, Breccia, Negresco, ...) stay mirror-tiled because quilting from a 350 px swatch destroys long veins. Grain direction is auto-detected and oriented per role (fronts vertical, floors/worktops along the long axis).
- [x] Reference overlay: owner's k_OG/k_EG renders embedded (1024x768) with opacity slider + 4:3 guide so cameras can be matched by eye. Kitchen-zone floor role (renders show ceramic there; default stays smoked oak per owner spec).
- Verified headless (SwiftShader): UI flow kitchen switch -> pick material -> persistence -> Render still -> PNG download (1280x720, 8 passes, 31 s software GL); no page errors.

## Open / next
- Camera views are approximate matches to the renders (not fitted); use the overlay to fine-tune, then store in the `views` of scene_*.js.
- Veined stone still shows mirror symmetry at close range; real fix needs larger source images (LEICHT/dealer slab photos).
- Spensa sink run, dining area, pendant lights, props not modelled; LED strip does not light its surroundings.
- 8K stills would need > 1 GB of accumulation memory (capped at 5120x2880 in the UI).
- Defaults (134 olive grey fronts, 266 wild oak floor, 683 Taj Mahal) are assumptions to confirm against the Miele/LEICHT offers.
