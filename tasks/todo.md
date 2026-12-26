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

# House viewer – DG balcony SW side halved (owner, 2026-12-19) - done
- [x] SW projection halved; SE side first halved, then set to 2.60 m on the owner's request (no separate landing needed); railings/soffit/walkable area follow (`DGB` in `viewer/app.js`).
- [x] Corner posts kept; gap at the old slab thickness closed.
- [x] Labelled as the owner's change (room card, open questions).
- Verified in headless Chrome: renders from SW, SE, top and the SE strip; railings stop walking at the new edges; EG->OG stair ends at 0.00. Playwright (`make test`) not installed, same stair walk run through Chrome directly.
- Open: engineer to confirm slab support.

# House viewer: realistic light (stage 1 of 3)

### Context
The house model is accurate but looks flat: there are no shadows, white ceilings look dark grey, lamps light nothing, and evening mode tints everything orange. Better light improves every room and the exterior at once. It also lets the owner see how much sun the narrower DG balcony brings to the OG.

Outcome: a walkthrough with believable daylight and evening light, and a sun that can be set by date and time. It must still walk smoothly, stay one self-contained HTML file (raw WebGL1, no libraries), and keep Plan and Designed working.

Stages 2 (stone, wood, glass) and 3 (furniture, plants, surroundings) follow later, each with its own check-in. They are not part of this plan.

### What the owner will see
1. **Sun shadows** from roof, balconies, railings, walls and furniture, with sun patches on the floors.
2. **Natural room light**: brighter near windows, softer deeper in the room, white ceilings that look white.
3. **Contact shading** where furniture meets floor and walls.
4. **Sun control** in the Layers panel: date and time sliders, plus buttons for 21 June, 21 March and 21 December.
5. **Real evening**: dark blue outside, warm lit rooms, glowing windows, no orange trees.
6. **Glitches fixed**: striped kitchen cabinets and the ground gaps beside the house.
7. **Quality setting**: Auto / High / Light, so phones stay smooth.

### Approach
Main file: `viewer/app.js` (shader, `draw()`, state `S`). Controls go in `viewer/shell.html`, the cabinet fix in `viewer/design.js`. Reuse the proven parts of `studio/engine.js`: `shadowTarget`, `lightMatrix`, `shadow()`, depth packing, `ssao()` and `aces()`.

1. **Colour handling.** Work in linear light, then apply exposure and ACES. Re-tune colours so oak, greige, render and Taj Mahal keep their current hue.
2. **Sun shadows.** One shadow map fitted to the house, not the whole terrain. Glass casts no shadow. Redraw it only when the sun, level, or Plan/Designed changes, so walking costs almost nothing extra. In cutaway views only visible floors cast shadows; in walk mode the whole house always does.
3. **Room light.** On load, measure how much sky each point of a coarse 3D grid can see, using about 64 sky directions rendered as depth maps. Store it in one small texture and sample it slightly off each surface to limit leaks through walls. Add a small bounce term. Recompute only for Plan/Designed. Cutaway views get extra ambient light.
4. **Lamps.** Put the existing downlights, pendants and LED strips into a list and add their warm light to the same grid, per room, so it does not leak into the next room. Evening uses this instead of the global orange tint (`uEve`).
5. **Contact shading.** Depth pre-pass plus SSAO from the studio. Off in Light quality.
6. **Sun position.** Standard solar formula for Tomils (46.77° N, 9.44° E), with summer/winter time. The plans name the façades (valley side = Südwest), so the first version uses exactly 225° for that side. First task: look for a north arrow in the PDF and correct the angle if there is one. Otherwise label it *Assumed*.
7. **Glitches.**
   - Cabinets: the walnut box is solid and its front coincides with the glass. Build it as an open carcass with shelves behind the glass.
   - Ground: `terrain.cells` is cut out to x 15.9 but the building ends at about 15.3. Fill cells outside the real footprint.
8. **Quality.** Auto measures frame time and lowers contact shading, then resolution. If a feature is unsupported, fall back to the simpler light instead of failing.

### Order of work
- [x] Copy this plan to `tasks/todo.md`; check the PDF for a north arrow
- [x] Fix the two glitches
- [x] Colour handling + sun shadows + sun control -> check renders
- [x] Room light + lamps + evening -> check renders
- [x] Contact shading + quality setting
- [x] Full verification; update `CLAUDE.md`, open questions and `tasks/todo.md`; rebuild `dist/rofna-house.html`
- [~] Show before/after images and stop for feedback before stage 2

### Limits to state in the viewer
- Mountains are not modelled, so real sun starts later and ends earlier than shown, especially in winter.
- Sun times are a design aid, not a certified daylight study.

### Verification
- **Before/after renders** through headless Chrome, from the same cameras as before: exterior day/evening, OG cutaway, living room, kitchen, DT, DG balcony. Also EG and UG rooms, in both Plan and Designed.
- **Sun check:** compare computed sun height at solar noon with known values for Tomils (about 66.7° on 21 June, 43° at equinox, 20° on 21 December). Confirm shadows fall the right way.
- **Balcony check:** render the OG at the same date and time with the 2.55 m and 1.28 m SW projection (temporary build in the scratchpad) and show both.
- **Walk test:** stair EG -> OG still ends at 0.00; DG railings still stop at the edges.
- **Speed:** measure frame time before and after on this Mac, target under 16 ms on High. Phone speed cannot be tested here, so the owner checks it on their own phone.
- No shader or console errors; all existing switches still work.

### Review (2026-12-19)
- North arrow found on the site plan and OG plan: valley façade faces 238.2°, not 225°. Used throughout, tagged *Plan*.
- Sun height at solar noon: 66.7° / 43.2° / 19.8° (21 Jun / 21 Mar / 21 Dec) = expected. Stair walk ends at 0.00, DG railings hold.
- Speed on this Mac at 2400 px wide: High 3.5-4.3 ms/frame (before: 2.1-2.5), load adds ~0.7 s. Phones not tested.
- Older bug fixed on the way: furniture glass was visible in Plan.
- Balcony: on 21 March the halved SW side lets sun onto the dining floor at 14:00 (none with 2.55 m) and much deeper at 16:00.
- Left for stage 2/3: stone veins, timber shimmer, glass reflections of the room, block trees/plants/fire, empty horizon, DT lounge has no lamps besides the fire.

# House viewer: materials (stage 2) and furniture, plants, surroundings (stage 3)

### Context
Stage 1 gave the house real light and the owner is happy with it. The better light now exposes what is still simple: squiggly Taj Mahal veins, shimmering roof timber, glass and mirrors that reflect nothing, furniture made of plain boxes, blocky trees and fire, and a plot floating in empty sky.

Outcome: surfaces that match the owner's reference images, softer and more believable furniture and plants, and the real landscape around the house, including a sun that sets behind the real mountains.

Owner decisions: **real swisstopo data** for the surroundings (sending the site location to swisstopo is approved), and **hidden LED strips** for the DT lounge.

Unchanged rules: one self-contained HTML file, raw WebGL1, no data loaded at runtime, Plan and Designed both work, anything not in the plans is labelled.


### Stage 2: materials
Files: `viewer/app.js` (shader material branches, `draw()`), `viewer/design.js` (mirrors, appliances).

1. **Natural stone.** Redraw Taj Mahal (`m==4`) with soft, diagonal, layered veins in gold-beige, after `source/ref_kitchen.png`. Travertine (`m==3`) gets fine horizontal bands and small pores, after `source/ref_bathroom.jpeg`.
   Patterns stay computed in the shader: the only real Taj Mahal sample is 347 x 112 px, so a photo texture would blur and repeat.
2. **Wood.** Smoked oak, walnut and stained fir (`m==1, 6, 20`) with finer grain, occasional knots and board variation, after `source/gebeizte_fassade.png` and the references. Kitchen fronts and furniture get grain in the right direction.
3. **No more shimmer.** Fine patterns fade to their average colour with distance (`OES_standard_derivatives`, with a distance-based fallback). Applies to timber, roof, joints, gravel and stone walls.
4. **Surface feel.** Each material gets its own roughness: matt fronts, satin stone, polished brass, glossy appliances. Light relief for stone walls, timber and fabric.
5. **Reflections.**
   - A small reflection image (cube map) is taken around the viewer, refreshed only after moving about a metre or when the light changes. Used by glass, ovens, hob, brass, polished stone and water.
   - Bathroom mirrors show a true mirror image: one extra render, only for the nearest mirror in view.
   - Both are off in Light quality, and Auto drops them first.

**Pause here:** show before/after images and get feedback before stage 3.


### Stage 3a: furniture, fire, plants
Files: `viewer/design.js` (helpers `sofa`, `bed`, `chair`, `table`, `plant`, `pendant`, fireplaces), `viewer/app.js` (`blossomTree`, mesh builder `MB`).

1. **Soft shapes.** Add a rounded-box builder with smooth normals to `MB`. Use it for sofas (separate seat and back cushions), beds (mattress, duvet, pillows), chairs and the bath. Every piece keeps its exact position and footprint, so walking and collisions do not change.
2. **Lived-in details, kept few.** Glasses and dishes in the kitchen cabinets, books, a vase, towels, curtains at the large windows. Labelled as design proposals.
3. **Fire.** Logs with moving, see-through flames instead of a glowing box; gentle flicker.
4. **Plants and trees.** Leaf cards cut out in the shader instead of cylinders. The two cherry trees get real branching and blossom clusters, after `source/cherry-blossom.jpg`; same position and size.
5. **DT lounge.** Warm LED strips along the timber roof edges (`MAT.EMIS`). The existing `collectLamps()` makes them light the room automatically. Labelled as a proposal.

### Stage 3b: real surroundings
New: `tools/fetch_terrain.py` -> `data/surroundings.json` (inlined by `tools/build_html.py`). `viewer/app.js` gets the landscape, horizon and sun blocking.

1. **Locate the house.** Look up the neighbouring addresses on the site plan (Rofna 8 and 10) through the swisstopo address search, then place the house with the site-plan dimensions and the north arrow (façade 238.2°). Only the public address or coordinates are sent: no name, e-mail or project details. Check the result against the plan height of 923.65 m.
2. **Terrain.** Elevation service for the nearby slope (about 300 m, fine) and the valley and mountains (up to about 20 km, coarse). Requests are spaced out and cached in `data/cache/`, so rebuilds work offline. The plan-based terrain around the house stays and blends into the real slope.
3. **Horizon and sun.** Compute the mountain skyline for every direction. The sun disappears behind it at the right time, and the panel shows when direct sun reaches and leaves the site on that day.
4. **Neighbouring houses.** Footprints from the site plan, as plain light blocks. Heights from swisstopo where available, otherwise assumed and labelled. They cast shadows.
5. **Landscape look.** Meadow, forest and rock coloured by height and slope, with distance haze, plus a continued street. No aerial photos, to keep the file small.
6. **Labels.** Credit "© swisstopo" in the panel. Replace the note that mountains are missing. Keep "design aid, not a daylight study".

If swisstopo cannot be reached or lacks something, stop and tell the owner instead of inventing data.


### Order of work
- [x] Write this plan to `tasks/todo.md`
- [x] Stage 2: stone and wood -> shimmer -> surface feel -> reflections
- [x] Stage 2 checks, docs, before/after images -> **pause for feedback**
- [x] Stage 3a: rounded furniture -> fire -> plants and trees -> DT strips -> check renders
- [x] Stage 3b: locate -> fetch -> terrain and horizon -> sun blocking -> neighbours
- [x] Final checks; update `CLAUDE.md`, open questions, `tasks/todo.md`; rebuild `dist/rofna-house.html`

### Verification
- **Renders** with headless Chrome from the stage 1 cameras, plus close-ups: island top, backsplash, shower wall, bathroom mirror, roof timber, sofa, fire, trees, and the view from the OG balcony to the valley. Compare with the reference images. Day and evening, Plan and Designed.
- **Shimmer:** two renders from almost the same position; the difference on roof and timber must drop clearly compared with today.
- **Mirror:** an object on one side of the bathroom appears on the correct side in the mirror.
- **Walk test:** stair ends at 0.00, DG railings hold, no furniture footprint changed.
- **Surroundings:** house height within about 1 m of the plan value; skyline spot-checked against known peaks; sun times compared before and after adding mountains.
- **Speed and size:** High under 10 ms per frame on this Mac at Retina size (now about 4 ms); file under about 1.5 MB (now 0.2 MB). Phone check by the owner.
- No shader or console errors; all existing switches still work.

### Not included
Kitchen studio, changes to the architecture or room layouts, photo-real path-traced stills, publishing the page online, and commits (only when asked).

### Review stage 2 (materials)
- Taj Mahal, travertine, smoked oak, walnut and stained fir redrawn; kitchen, table and vanity walnut has grain along the long side.
- Reflections: one image per room (256 px cube, retaken on room / light / finish change, every 2 m outdoors) + true mirror image for the nearest mirror. Walk mode, High quality only; Auto drops them first.
- Shimmer (pixels that jump when the camera turns by 0.0004 rad): roof 2.32 -> 0.85 %, timber 3.97 -> 0.78 %. Oak floor view not better (2.31 -> 2.75 %).
- Speed pitfall found and fixed: `fwidth` inside the material branches made the GPU run every material for every pixel (141 ms/frame). Derivatives are now taken once at the top of `main()`.
- Mirror side checked with a red marker box; 24 combinations of quality / state / light / mode without GL errors; works without the derivatives extension. Stair 0.00, railings hold. Phones not tested.
- Images: `data/previews/mat_before_*.jpg`, `mat_after_*.jpg`.

# OG living/kitchen and Sep. WC after the owner's pictures (2026-12-19)
- [x] Kitchen rebuilt from the Holzin drawings, living/dining furnished after `kitchen_haupt_img.jpeg`, Sep. WC after `Modern Minimalist Bathroom Retreat.png`
- [x] Fixed on the way: dining table was turned 90° against the plan; wall pieces at windows stood 5 cm into the rooms and left slots; Plan view must not be lit by lamps
- [x] Checks: 5 walking routes free, stair 0.00, railings hold, 24 mode combinations without GL errors, High ~8.5 ms/frame in the new dining view (stage 2: ~5-6). Depth pre-pass tried: slower, removed.
- Differences left: fireplace and columns (plan) are not in the picture; wall recess in the WC picture is not in the plan; island sink drawn flat.
- Sofas, chairs etc. in the other rooms are still boxes (stage 3a).
- [x] Owner (2026-12-19): placeholder plants (pot + green cylinder) removed on all floors. Do not add floor plants again in stage 3a unless asked.
- [x] DT roof edge (owner report 2026-12-19): glass railing and wall wedges came through the roof; railing now only in the cut-outs, cut-outs 4.50 m wide per plan, eaves band interrupted there, SE glass ends at the wall (z 10.64).

# UG, kitchen, cheminée (2026-12-20)
- [x] UG: five steps + landing, door heights, two false openings removed, Gang/Vorraum names as on the plan, floors in Technik and Keller 2
- [x] Keller: way between the doors free, sanitary distribution, shelves, wine rack; GIM: real equipment, mirror, dark walls
- [x] OG kitchen north run after Ansicht A (26.11.2026); living room carpet 3.32 x 3.00 -> 2.50 x 2.30 m; single chair removed
- [x] Switch "Cheminée in the OG living room" (fire, flue, shaft, chimney, collision, room light)
- [x] Mirrors: 24-bit depth (stripes gone)
- Open: steel columns Orso Ø159 (OG, DT) are in the plan, not modelled.
- [x] Switches for the pink and the white cherry tree (tree, shadow, daylight)

# OG Sep. WC after `Seamless White Wall Bathroom.png` (2026-12-25)
- [x] Stone-look wall + floor: light warm grey-beige, 120×120 joints (shader `m==37` rewritten; only used in this room)
- [x] Fluted walnut floating vanity, light stone top, round vessel basin, tall brushed bronze mixer, LED strip washing floor and wall
- [x] Bronze flush plate, olive towel on bronze hook, olive vase with dry branch, amber soap bottle, bronze paper holder
- [x] Textured beige/olive painting in a bronze frame on the W wall (new `MAT.ARTW`), round backlit mirror, recessed downlight; brass tube light and integrated basin removed
- Assumed: tile joint positions, vanity height (top 0.84) and depth (0.50), mirror Ø 0.84, painting 0.60 × 0.95

# House viewer: closer to real – stages 3a + 3b + DG offices (owner, 2026-12-26)

### Context
Review renders (26.12., 13 walk views) showed: OG living/kitchen, Sep. WC and gym look close to real; the rest falls behind.
(1) the view out of every window (blocky cherry trees, stepped white terrain, empty sky, glass reflections so strong the glass looks frosted);
(2) furniture outside the OG is plain boxes (beds, EG sofa/chairs, DT bench); (3) small giveaways: orange-box fire, stepped round-mirror edge,
no door leaves, razor-sharp edges, no skirting, bare windows. Owner also wants two DG rooms changed to offices and wood in the DG hallway.

### Owner changes (do first)
1. **DG Zimmer 1 = office, male look.** Black desk in front of the larger window (W, z 1.28-2.86), sitter looks out; monitor, keyboard,
   black leather office chair. Opposite (E) wall: anthracite wardrobe with glass doors (lit inside). Dark rug, desk lamp. Bed removed.
2. **DG Zimmer 3 = office.** White desk with monitor in front of the S window door (looking to the valley; x 6.5-7.44 stays free to
   the balcony). Opposite (N) wall, x 5.65-7.60: sofa in the OG living-room green `[0.19,0.315,0.215]`, same soft build. Bed removed.
3. **DG Treppe/Gang floor = smoked oak** like the rooms (`assemble.py`, finish exception for DG only). Stair treads stay ceramic.
   Update owner spec in `CLAUDE.md` (hallways ceramic, except DG Gang).

### Stage 3a: furniture, details, fire, trees
4. Soft furniture with the existing `rbox`/`lathe` helpers: `bed()` (mattress, duvet, pillows, upholstered headboard), `sofa()` (seat + back
   cushions, arms), `chair()` (rounded seat/back), table/desk tops with rounded edges. Same footprints and `solid()` -> walking unchanged.
5. Rounded edges on kitchen worktops/fronts where cheap; **skirting** (6 cm, wall colour) along room walls on oak floors.
6. **Curtains** (sheer, `MAT.SHEER`) at the large DG/EG windows; bedside lamps, throw, books, towels – few, proposals.
7. **Fire** (OG + DT): logs + animated see-through flames (`MAT.FIRE` shader uses time), gentle flicker of the fire light.
8. **Door leaves**: open at ~90°, at the plan door gaps (interior, 2.00 m), oak veneer leaf + black lever. Assumption, labelled.
9. **Round mirrors** as a real disc (no stacked slices) -> smooth edge. **Downlight pools** (soft cone on walls) if cheap.
10. **Cherry trees**: branching trunk + rounded blossom clusters (no cubes), same position/size.
11. **DT lounge**: warm LED strips along the roof edges (`MAT.EMIS`, lights the room via `bakeLight`), soft sofa.

### Stage 3b: real surroundings (swisstopo, approved 2026-12-19)
12. `tools/fetch_terrain.py`: locate via swisstopo address search (Rofna 8/10, Tomils), place with site-plan dims + north arrow;
    heights via the swisstopo profile service: polar rays (360 x up to ~20 km) + fine near grid (~300 m). Cache in `data/cache/`.
    -> `data/surroundings.json`, inlined by `build_html.py`. Only public address/coordinates are sent.
13. Viewer: landscape mesh (meadow/forest/rock by height + slope, distance haze), blended into the plan terrain; skyline per direction
    -> sun hidden behind mountains; sun-in/out times in the panel; "© swisstopo" credit. If data unavailable: stop and report.
14. Neighbouring houses: plain light blocks from the site plan, assumed heights, labelled; cast shadows.
15. **Glass**: lower reflection on window glass so the outside is visible (keep a light Fresnel).

### Stage 4: photo still
16. When the camera rests (walk + orbit): accumulate jittered frames (sub-pixel AA, soft sun, SSAO rotation), ~32 frames; "Save image" button.

### Verification
- Re-render the 13 review views (`/private/tmp/.../rooms.mjs` -> to be added as `tools/room_shots.mjs`) + exterior; compare before/after.
- Walk test: stair 0.00, DG railings, furniture footprints, doors passable. No GL/console errors; Plan + Designed; day + evening.
- Speed: High < 10 ms/frame; file size stays reasonable (< ~2 MB).

### Order of work
- [x] Plan (this section)
- [x] 1-3 owner changes -> renders
- [x] 4-11 stage 3a -> renders
- [x] 12-15 stage 3b -> renders
- [x] 16 photo still
- [x] Checks, CLAUDE.md, open questions, rebuild dist

### Review stage 3 (2026-12-26)
- Done: 1-8, 10-16 and the owner changes; renders in `data/previews/r3_after_*` (before: `r3_before_*`).
- Not done: downlight light pools (9, second half); `MAT.SHEER` not needed (curtains use fabric drape).
- Landscape: swisstopo fit 21.36 px/m, residual max 4.7 m; plan vs swisstopo ground differs 0.4-2.6 m at the plan border (blended). Neighbour heights assumed, no land-use data (meadow/forest/rock from height + slope).
- Fixed on the way: far-terrain ridges rendered black (shader flipped the normal on back faces; terrain now uses the unflipped normal); orbit camera could go below the real slope (clamped); near/plan terrain seam (fan triangulation on the plan border).
- Checks: stair 0.00, DG rooms + balcony reachable, GL errors 0, photo still 16 frames OK. File 0.52 MB, ~380k triangles.

# [x] UG Eingang after `source/ug_eingang/visualization_eingang.jpeg` (owner, 2026-12-26)
- Long wall: full-height walnut wardrobe (flush doors, black recessed grip) + open niche with shelf, LED under the shelf, coat hooks, upholstered bench over drawers.
- Opposite wall: floating cream sideboard with LED wash below, round backlit mirror (slim bronze rim), mushroom table lamp, stone vase with olive branches, bowl, books.
- Light beige large-format ceramic floor, warm white walls, downlights in a row; entrance door walnut with tall black bar handle and narrow side lights (as far as the plan allows).
- Plan geometry rules; sizes assumed and labelled.

# [x] UG Gang after `source/ug_eingang/visualization_gang.jpeg` (owner, 2026-12-26)
- White walls, light beige large-format ceramic floor + the five steps up to the landing (as on the plan, ug.py), white skirting.
- Spiral crystal chandelier (round ceiling disc, strands of glass beads in a helix) above the steps; downlights in a row.
- Misty forest prints in black frames: one on the end wall above the landing, two on the long wall; flush white door with black lever.
- On the landing: olive-green vase with branches, two woven amber lanterns. Sizes/positions assumed and labelled.
- Done: Eingang + Gang built as above; Haustür restyled (also visible in Plan, as before an assumed design). Notes with Plan/You/Assumed tags via `pipeline/dg.py`.

# [x] Door leaves flat against the wall + switch (owner, 2026-12-26)
- Leaves stood out into rooms and blocked views. Now: 90° only when the leaf lies along a side wall at the jamb, else 180° flat on the wall beside the door; no leaf where neither fits (9 doors, e.g. Spensa, DG Du/WC). Own layer `doors`, switch "Door leaves" in the panel; no sun shadow.

# [x] Platform lift (owner, 2026-12-26)
- From the plan: Plattform-Lift z.B. Cibes A5000-Semi, shaft 1.45 × 1.40 m south of the stair, door to the hallway, all levels UG-DT (pages 3-7 identical).
- `pipeline/lift.py`: shaft room on all levels; lobby x 2.63-3.85 to the EG/OG Gang and DG Treppe/Gang; UG Gang without the shaft.
- app.js: shaft panels, glass door (12 cm aluminium frame around a large pane, per owner) + handle + call button on every level, platform + control panel + handrail + light at the OG; door is a walk obstacle; level buttons at the lift door arrive at the lift.
- Checked: renders og_lift/og_liftin/ug_lift/dg_lift, walk stops at the door, arrival on DG/UG at the lift, elsewhere default spawn, GL 0.
