# Rofna house – 3D walkthrough

Interactive, walkable 3D model of a planned multi-family house (Neubau MFH, Parz. 4248, Rofna, Tomils), reconstructed from the architect's ArchiCAD PDF plan set (29.08.2026, 1:100) and furnished with the owner's design choices. Output is one self-contained HTML file (`dist/rofna-house.html`) that runs in any browser and is also published as a claude.ai artifact.

## Ground rules
- **Do not invent architecture.** Geometry comes from the PDF vectors. Anything not in the plans must be labelled as an assumption in the UI (room-card tags *Plan / You / Assumed*, and the "Open questions" list in `viewer/shell.html`).
- Two states must keep working: **Plan** (bare architecture) and **Designed** (finishes + furniture).
- The viewer is **raw WebGL1, no three.js, no external scripts** (Google Fonts only). Keep it that way so the single HTML file stays self-contained and publishable. No `fetch` of local files – the model is inlined at build time.
- The owner communicates in English; plan labels are Swiss German – keep room names as on the plans.

## Layout
```
source/    plan set PDF, two Miele offers (OG main kitchen, EG rental kitchen), kitchen + bathroom reference images
pipeline/  PDF -> data/model.json
  build.py     extracts filled wall polygons by fill colour + window height labels (FST/FBR); defines constants
  open.py      detects door/window gaps by scanning from wall ends
  model.py     exterior openings (band scan of the 12.60×9.00 main block), room components, area match to plan BF values
  assemble.py  room names/finishes/levels (NAMES, BFD, finish()), slabs, garages, terraces, DT rooms, terrain grid
  extras.py    manual fixes (annex Geräteräume, stray UG bollards)
  ug.py        UG split level, room names, doors (read by hand from plan + sections)
  dg.py        owner changes 2026-12-26 (DG Gang oak, office + UG Eingang/Gang notes)
  lift.py      'Lift / Schacht' room x 1.18-2.63, z 7.20-8.60 on all 5 levels, lift lobby to the hallway; runs last
viewer/    shell.html (UI, CSS, UI object) · app.js (engine) · design.js (furniture/fixtures via window.__buildDesign)
tools/     build_html.py (inline -> dist) · screenshot.py · walk_test.py · room_shots.mjs (CDP renders of named views, no Playwright) · fetch_terrain.py (swisstopo)
data/      model.json (viewer input), model_raw.json, surroundings.json (swisstopo terrain, inlined as window.SURR), previews/ (r3_before_*/r3_after_*)
```
Commands: `make all` (pipeline + html), `make html` (after editing viewer/*), `make shots`, `make test`.
Headless tests need Chromium with SwiftShader; set `CHROME=/path/to/chrome` if Playwright's bundled one isn't installed. Screenshots are read via `canvas.toDataURL` (page screenshots time out under SwiftShader); `window.__paused=true` + `HOUSE.step()` renders single frames.

## Coordinates and levels
- Plan units: 1 m = 28.3465 pt. Origin = outer NW/NE corner of the main block (pt X0=180.685, Y0=239.658); all floor pages share it.
- World: `x` = plan right, `z` = plan down (towards SW / street / valley), `y` = up, metres relative to OG ±0.00.
- Main block 12.60 × 9.00 m outside; annex (Geräteraum) to x≈15.3; UG garages to z≈17.2; street at z≈19.

| Level | FFL | Ceiling (underside next slab) |
|---|---|---|
| UG | −6.45 (Keller/GIM −5.75, stair landing −5.57) | −3.15 |
| EG | −2.75 (rental unit) | −0.40 |
| OG | ±0.00 (main living) | +2.40 |
| DG | +2.82 (bedrooms) | +5.17 |
| DT | +5.70 (lounge + roof terrace) | pitched roof |

## Key modelled decisions (assumptions unless noted)
- Stair: U-stair with 4 winders in box x 0.48–2.42, z 4.5–7.0, centre wall x 1.43–1.53 (plan says "Treppe siehe Spezialplan" – missing). `buildStair()` in app.js.
- Roof: asymmetric gable, ridge along x at z 5.69, top +10.36; NE pitch 19.9°, SW 33.6° (documented pitches); cut-outs x 3.70–8.20 and 9.70–14.20 (DT plan chain) for z > 8.8 (plan dashes them from z 7.56, the part above the lounge as "Dachöffnung Glas-Metall"; not modelled); glass railing only inside the cut-outs. `RF` in app.js. Datum 923.65 (sections) vs 923.35 (plans) conflict unresolved.
- Window sills/heads from FST/FBR labels where matched, else defaults (see `HEAD` in model.py). Door leaves omitted; frames only.
- DT windows (FST/FBR blank on DT) set in extras.py from the plan's width/height chain + elevations: dt-1 2× NE 4.00×0.50 sill 1.45; dt-5 NW 0.60×0.60 sill 1.50; dt-4 NW stair 3.03×1.90 sill 1.16 (2×2 panes); dt-3 lounge→terrace 4.50×2.635, 4 sliding panels. Openings may carry `mul` (mullion count) / `tr` (transom height). The fixed light above dt-3 (to ~3.24, SW elevation) and the "Dachöffnung Glas-Metall" are not modelled.
- OG kitchen: sizes from the Holzin drawings (`source/kitchen/k_OG/Ansicht-*.pdf`, Grundriss): north run after Ansicht A, print 26.11.2026: x 7.40–12.20 (50 | 600 larder | 600 fridge | 19 | 3×760 niche with three glass flaps 1.52–2.04 | 2×600 ovens side by side | 51), top panel 2.07, wall free above, island x 9.00–12.20, z 2.40–3.60. Look of the whole room (green corner sofa, stone table, shell chairs, brass bar lamp, ceiling LED lines, sheer curtains at the SE window – open, gathered at both ends per owner 2026-12-26, painting) after the owner's `kitchen_haupt_img.jpeg` (2026-12-19). Table direction as on the plan. Fireplace = switch `S.chem` (layers `chem`/`chemG`; flue, DT shaft and chimney `flue`/`fluecap`; always shown in Plan). FNS 4782 freezer in Spensa, light sliding door.
- UG split level (`pipeline/ug.py`, runs last, repeatable): Gang −6.45, five steps z 7.04–6.00 up to the landing −5.57 (Treppenhaus), Keller door one step down to −5.75, GIM through the Keller. Openings may carry `base` (own floor height). Keller shelves/wine rack, gym equipment and the height of window ug-4 are assumptions.
- OG Sep. WC after `source/bad_gast/Seamless White Wall Bathroom.png` (owner, 2026-12-25; replaces the earlier *Modern Minimalist Bathroom Retreat* look): 20 cm installation wall, WC x 0.90 and basin x ~1.95 per plan. Light warm stone-look porcelain 120×120 (`MAT.STONEG`, joints at x 1.25 / height 1.40) on the installation wall and floor, other walls white; fluted walnut floating vanity x 1.36–2.47 with cream stone top, round vessel basin, brushed bronze mixer/flush plate/hook/paper holder, round backlit mirror, LED under the vanity, textured painting on the W wall (`MAT.ARTW`), recessed downlight. Sizes/heights assumed.
- Lift (plan: "Plattform-Lift z.B. Cibes A5000-Semi", 1.45 × 1.40, same spot UG-DT): shaft inside the concrete walls x 1.18-2.63, z 7.20-8.60; front at x 2.63 = fixed panel z 7.20-7.62 + hinged door 0.96 m (hinge south, as drawn), large glass panel in a 12 cm aluminium frame (owner 2026-12-26), handle, call button; platform parked at the OG. `LIFT` + block after the stairs in app.js (layer `shell`, Plan and Designed). Walk: level buttons pressed at the lift door arrive at `LIFT.lobby` on the target floor. Look (light grey panels, aluminium) assumed.
- Sill/lintel pieces in EG/OG/DG are flush with the inner wall face (`INNER` in app.js); the concrete recess is ~10 cm wider than each window (plan).
- `S.lamps` = room lights by day (Designed only). Glow materials: `GLOWL` (LED line wash), `HALO` (round mirror), `SCONE` (wall light); soft shapes: `rbox`, `lathe`, `tube`, `surf` in design.js.
- EG rental galley: KMDA 7676, H 7860, KFN 7844 C, G 27658.
- Fireplaces: OG black 3-sided wood (closed side east = proposal); DT gas at sketched position (plan: location still open).

- Look: exterior wall faces white render (`extFaceFn` in app.js), slab undersides outside the main block (balconies) timber `MAT.SOFFIT`, garage doors timber (assumed design). OG island runs flush to the east wall (x 12.20).
- Cherry trees: one layer and switch each (`S.treeP` pink, `S.treeW` white); they cast shadows and dim the daylight only when shown.

## Light (viewer/app.js)
- Linear light + exposure + ACES; material colours stay authored as display colours. Exposure adapts in walk mode, outdoor areas seen from a room keep their own (`uExpO`).
- Sun: `sunAt(day,time)` for Tomils, CET/CEST. Orientation from the plan's north arrows (site plan p.1, OG p.5): plan +x = bearing 148.2°, valley façade = 238.2° (`SITE.bx`). `S.day`/`S.time`; `S.evening` is a fixed dusk state. Default 21 April 15:00.
- One sun shadow map (`sunMap`, redrawn only when sun/level/state changes). Glass layers (`glass` = building, `glassD` = furniture, hidden in Plan) cast none.
- `bakeLight()` on load (~0.7 s): 0.4 m grid with sky visibility (64 directions), bounce and lamp light (every `MAT.EMIS`/`MAT.FIRE` surface is a lamp, blocked by walls in plan). New EMIS geometry lights the room automatically.
- Contact shading (half-size SSAO on Retina) and `QL` quality steps; Auto steps down on slow devices.

## Materials and reflections (viewer/app.js)
- Patterns are computed in the fragment shader, no image textures. `n2(p,k)` / `fbm(p,k)`: `k` = pattern scale in cells per metre, used to fade detail below pixel size. **Never call `dFdx`/`fwidth` inside a material branch** (30x slower); use `PX`/`PU`, taken once in `main()`.
- Roughness / reflectance / metal per material: the `ro,f0,me` line in `main()`. Relief via `hb` (height in metres), only for rough materials (relief + reflections gives dotted edges).
- `MAT.WALH` = walnut with horizontal grain, `MAT.GLOSS` = black glass (ovens, hobs, TVs), `MAT.MIRROR` = mirror face (found by `collectMirrors()`).
- `envUpdate()` = reflection image per room, `mirrorUpdate()` = planar image of the nearest mirror; both walk mode + High only. All passes go through `scene()`.

## Owner's specifications (source of truth for design layer)
Flooring: hallways/stairs/bathrooms/terraces light beige-grey ceramic; rooms incl. living & kitchen smoked oak. Exception (owner 2026-12-26): DG Treppe/Gang hallway smoked oak, stair treads stay ceramic. Kitchen: follow plan, Miele offers in `source/`, Taj Mahal quartzite island, style of `ref_kitchen.png`. Bathrooms: colours of `ref_bathroom.jpeg` (limewash, travertine ivory, smoked walnut, matt black), walk-in showers, wall-hung WCs. GIM = home gym in dark colours. EG furnished as rental for one person, materials like OG.

- DG balcony: **SW side at the full plan projection 2.55 m** (edge z 11.55; halved on 2026-12-19, back to full width per owner 2026-12-26); **SE side 2.60 m** (edge x 15.20, owner). `DGB` in app.js overrides the slabs/room from model.json. Corner posts (carry DT) stand on the slab as drawn.

## Owner changes 2026-12-26 (design.js)
- DG Zimmer 1 = office (black desk at the W window, sitter looks out; anthracite glass-door wardrobe `glassWardrobe()` on the E wall). DG Zimmer 3 = office (white desk at the S window door, green sofa as OG living on the N wall).
- UG Eingang after `source/ug_eingang/visualization_eingang.jpeg`: walnut wardrobe wall (W) with niche/bench/lit shelf, limewash E wall with floating cream sideboard + LED wash, round backlit mirror (`mirror(...,{R,cy,noLights})`), mushroom lamp, olive branches; Haustür walnut leaf + long black bar (app.js). UG Gang after `visualization_gang.jpeg`: spiral crystal chandelier at z 7.30 (bottom 2.15 m above the Gang floor), `forestPrint()` prints, vase + lanterns on the landing. All sizes assumed.
- Furniture is soft (`sofa/bed/chair/desk/officeChair/...` on a local `frame()`), door leaves are generated for interior openings 0.60–1.05 m, fully open flat against a wall (90° along a side wall at the jamb, else 180° onto the wall face; no leaf where neither fits, 14 of 23 doors), own layer `doors`, switch `S.doors` "Door leaves" (owner 2026-12-26; assumed), skirting in app.js, curtains `curtains()`, fire `fireBed()` with animated `MAT.FLAME`.

## Surroundings + photo still (app.js)
- `data/surroundings.json` from `tools/fetch_terrain.py` (swisstopo geocoding + profile/height services; only public addresses/coordinates are sent; cache `data/cache/swisstopo`, git-ignored). Near 5 m grid blended into the plan terrain (box `PB`), far polar mesh (240 rays to 30 km, `MAT.TERR`, own lighting, drawn first with `VPF` then depth cleared), neighbour blocks with assumed 7 m eaves + gable, skyline -> `sunInfo().hidden`, `sunWindow(day)`.
- Photo still: when the view rests, Halton-jittered frames accumulate (up to 32, `S.photo`), `HOUSE.still(n)`, `HOUSE.saveImage()`.
- Shader gotcha: never put `//` comments inside the GLSL strings or one-line JS statements that get joined - it silently cuts the rest of the line.

## Known gaps / good next steps
- Balcony outlines smaller than documented BF (OG 59.31, DG 48.15 m²). OG SE strip x 13.1–16.3, z 2.9–9.0 now added (1 m wider than DG per owner) in app.js (assumed, wraps the SE side); DG SE strip (assumed) added too, now 2.60 m wide, see `DGB` above.
- The three steel columns "Orso Ø159" at the OG windows (also on DT) are in the plan but not modelled.
- Some interior "openings" are false positives from the gap scan (filtered: width > 1.35 m or inside stair box).
- Needed from architect: stair special plan, roof plan, DT final (Vorabzug), datum confirmation.

## Kitchen studio (separate tool, `dist/kitchen-studio.html`)
Restyle the two kitchens (OG main, EG rental galley) with LEICHT surfaces in 3D; own raw-WebGL1 engine, independent of the house viewer.
- `studio/` engine.js (textured materials, 2 shadow-mapped lights, SSAO, tiled jittered `still()` export), kit.js (helpers), scene_og.js / scene_eg.js (geometry by material slot + UI roles), shell.html (UI).
- `tools/scrape_materials.py` (boehm-interieur.com list + XXL-Keramik images) -> `data/leicht_materials.json`; `tools/extract_leicht_swatches.py` (official LEICHT Modern Style 2026 catalogue swatches) -> `data/leicht_swatches.json`; `tools/texsynth.py` + `tools/build_studio.py` -> seamless textures (synthesised; veined stone is mirror-tiled) and `dist/kitchen-studio.html`. `make studio`, `make studio-shots` (set `CHROME=` to an installed Chromium).
- EG geometry from the Holzin plans in `source/kitchen/k_EG`; OG from `viewer/design.js` + `k_OG` renders. Fronts/worktop/etc. defaults are assumptions (see tasks/todo.md).
