# Graph Report - umrah-hajj-simulator  (2026-11-15)

## Corpus Check
- 139 files · ~127,445 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 7 file(s) not represented in the graph (top: .glb 4, (none) 1, .css 1)

## Summary
- 1188 nodes · 3597 edges · 62 communities (54 shown, 8 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 36 edges (avg confidence: 0.88)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- App Layout & Metadata
- Nabawi Building Elements
- Makkah World Config
- Madinah City Layout
- Nabawi Mesh Rendering
- Core Game Engine
- Game Canvas & Crowd
- Shopping System
- Journey Chapters
- Character Meshes
- Blender Minifig Tools
- Hotel Interior
- Mall System
- Autopilot Logic
- Asset Documentation
- Haram Arcade Config
- Madinah Landmarks
- Haram Core Config
- Hotel Data
- Blender Character Tools
- Quba Bus System
- React Three Libraries
- Mataf & Crowd
- Sai Logic
- Airport Config
- Procedural Characters
- Python Utilities
- Haram Building Render
- Dua System
- Day 1 Mission Data
- Character Rendering
- Arrival Missions
- Manager Role Data
- Outfit System
- TypeScript Config
- Blender Mesh Tools
- Holy Sites Concepts
- Makkah Arrival
- Certificate System
- Role System
- Navigation Graph
- Madinah Hotspots
- Brick Library Builder
- Project Roadmap
- Brand Identity
- Hajj Data
- Arrival Logic
- Brand Colors
- Tasbih Logo Mark
- Input System
- App Icon
- Brick Style Shader
- Hajj Locations
- Test Checklist
- Next.js Config
- Transport Concepts
- Prayer Book
- Maqam Ibrahim
- Navigation Concept
- Certificate Concept
- Tahallul Ritual
- Zamzam Well

## God Nodes (most connected - your core abstractions)
1. `useGame` - 104 edges
2. `react` - 47 edges
3. `Inst()` - 39 edges
4. `Game()` - 36 edges
5. `three` - 35 edges
6. `Plaque()` - 34 edges
7. `@react-three/fiber` - 25 edges
8. `Player()` - 25 edges
9. `@react-three/rapier` - 24 edges
10. `Pt` - 24 edges

## Surprising Connections (you probably didn't know these)
- `Minifigure Character` --conceptually_related_to--> `minifig.glb`  [INFERRED]
  README.md → docs/ASSETS.md
- `Models Folder README` --references--> `Assets Documentation`  [EXTRACTED]
  public/models/README.txt → docs/ASSETS.md
- `run()` --indirect_call--> `ihramNext()`  [INFERRED]
  src/game/logic/ihram.test.ts → src/game/logic/ihram.ts
- `Mataf()` --indirect_call--> `matafFloorTexture()`  [INFERRED]
  src/game/render/Haram.tsx → src/game/render/textures.ts
- `Game()` --calls--> `isTransit()`  [EXTRACTED]
  src/game/Game.tsx → src/game/data/madinahMission.ts

## Import Cycles
- None detected.

## Communities (62 total, 8 thin omitted)

### Community 0 - "App Layout & Metadata"
Cohesion: 0.06
Nodes (37): metadata, viewport, Game, Page(), dependencies, next@14, react@18, react-dom@18 (+29 more)

### Community 1 - "Nabawi Building Elements"
Cohesion: 0.10
Nodes (35): CHAMBER, DOME, FENCE_HALF, FENCES, GATE_HALF, GATE_SIGNS, MINARETS, MOSQUE_WALLS (+27 more)

### Community 2 - "Makkah World Config"
Cohesion: 0.10
Nodes (28): ABRAJ_TOWERS, BLACK_STONE, CLOCK_TOWER, HIJR, KAABA, MAQAM, maqamLen, ROUTE_TO_SAFA (+20 more)

### Community 3 - "Madinah City Layout"
Cohesion: 0.10
Nodes (32): AVENUE, AVENUE_WIDTH, Bx, cityBlocks(), CROSSWALKS, distToPoly(), GateSign, grow() (+24 more)

### Community 4 - "Nabawi Mesh Rendering"
Cohesion: 0.14
Nodes (32): solidRuns(), BirAli(), Dome(), Inst(), Minaret(), palmItems(), Palms(), Sign() (+24 more)

### Community 5 - "Core Game Engine"
Cohesion: 0.16
Nodes (34): stepsFor(), Game(), bindKeyboard(), MW_MISSIONS, hasMission(), isArrival(), isMadinah(), Mode (+26 more)

### Community 6 - "Game Canvas & Crowd"
Cohesion: 0.13
Nodes (33): Crowd(), AutoAdvance(), GameCanvas(), GoalMarker(), StatsProbe(), Sun(), Kaaba(), City() (+25 more)

### Community 7 - "Shopping System"
Cohesion: 0.14
Nodes (29): Lang, PRODUCT_LIST, PRODUCTS, SAY, SHOP, SHOPS, addToCart(), BAGGAGE (+21 more)

### Community 8 - "Journey Chapters"
Cohesion: 0.13
Nodes (28): Stay, canStart(), carriesWallet(), Chapter, chapterById(), CHAPTERS, ChapterStatus, chapterStatus() (+20 more)

### Community 9 - "Character Meshes"
Cohesion: 0.10
Nodes (28): mesh(), STILL, ABAYA, Avatar, BUILD_CHOICES, DEFAULT_AVATAR, GAMIS, GREY (+20 more)

### Community 10 - "Blender Minifig Tools"
Cohesion: 0.09
Nodes (24): Animation Clips, ball(), bevel(), box(), cap(), clip(), dress(), emit() (+16 more)

### Community 11 - "Hotel Interior"
Cohesion: 0.21
Nodes (29): AutoDoor(), Bathroom(), Bed(), Bx(), Cart(), CeilingLamp(), Chair(), Cyl() (+21 more)

### Community 12 - "Mall System"
Cohesion: 0.12
Nodes (26): @react-three/fiber, floorH(), levelOf(), MALL, Ride, RIDES, PLAYER, HARAM_NAV (+18 more)

### Community 13 - "Autopilot Logic"
Cohesion: 0.14
Nodes (24): AUTO_MIN_R, autoTawafVelocity(), PACE, ritualPace(), saiProgress(), CHECKPOINTS, newTawaf(), normAngle() (+16 more)

### Community 14 - "Asset Documentation"
Cohesion: 0.08
Nodes (28): Assets Documentation, Fase 1-2 Assets, Fase 3+ Assets, GLB Format, minifig.glb, Models Folder README, Abraj Al-Bait, Baqi' (+20 more)

### Community 15 - "Haram Arcade Config"
Cohesion: 0.10
Nodes (23): arcadeColumns(), HH, MATAF_POLY, ABRAJ, kaabaToWorld(), MAQAM_PRAY, MASAA, ZAMZAM_STAND (+15 more)

### Community 16 - "Madinah Landmarks"
Cohesion: 0.10
Nodes (26): AVENUE_LENGTH, BAQI, HOME, QB, QUBA_PLAZA, InfoSection, Landmark, LANDMARKS (+18 more)

### Community 17 - "Haram Core Config"
Cohesion: 0.18
Nodes (24): AISLES, distPoly(), distSeg(), F2_BAY, floor2Columns(), Gate, GATE_HALF, hallColumns() (+16 more)

### Community 18 - "Hotel Data"
Cohesion: 0.16
Nodes (21): floorOfZone(), hotelOfZone(), HOTELS, ZAMZAM_START, ZAMZAM_STEPS, checkIn(), hasAccess(), HotelDef (+13 more)

### Community 19 - "Blender Character Tools"
Cohesion: 0.10
Nodes (14): box(), clip(), loft(), new_obj(), pose(), robe(), set_mat(), shell() (+6 more)

### Community 20 - "Quba Bus System"
Cohesion: 0.11
Nodes (20): BUS_STOP, QUBA_BUS, QUBA_ENTRY, H1, H1_FROM_QUBA, H1_TO_HOTEL, HARI1_STEPS, LeadPlan (+12 more)

### Community 21 - "React Three Libraries"
Cohesion: 0.19
Nodes (15): react, @react-three/drei, @react-three/rapier, three, GATES, MASAA_MID_X, ZAMZAM, INTERIOR (+7 more)

### Community 22 - "Mataf & Crowd"
Cohesion: 0.12
Nodes (20): MATAF, Walkers(), SaiCrowd(), Bucket, bucketsOf(), FigFallback, FigProps, Figures (+12 more)

### Community 23 - "Sai Logic"
Cohesion: 0.17
Nodes (21): moveVector(), END_EPS, inCorridor(), inGreenZone(), newSai(), SaiConfig, SaiEvent, SaiHeading (+13 more)

### Community 24 - "Airport Config"
Cohesion: 0.17
Nodes (17): AP, AP_BUS_DOOR, AP_CLAIM, AP_GUIDE, AP_LANE, AP_LANE_X, AP_QUEUE, AP_SPAWN (+9 more)

### Community 25 - "Procedural Characters"
Cohesion: 0.21
Nodes (21): Roads(), ProceduralCharacter(), archCutTexture(), canvasTexture(), carpetTexture(), courtyardTexture(), doorTexture(), facadeTexture() (+13 more)

### Community 26 - "Python Utilities"
Cohesion: 0.13
Nodes (9): box(), curved_brick(), mesh_data(), prism(), render(), ring(), brick(), course() (+1 more)

### Community 27 - "Haram Building Render"
Cohesion: 0.24
Nodes (20): Pt, HaramArches(), HaramColumns(), HaramEnvironment(), HaramLighting(), HideWhenInside(), MasjidilHaramMainBuilding(), useFacade() (+12 more)

### Community 28 - "Dua System"
Cohesion: 0.18
Nodes (18): CATEGORIES, Dua, DUA_LIST, DuaCategory, DUAS, MIQAT_STEPS, canPassMiqat(), clothedForIhram() (+10 more)

### Community 29 - "Day 1 Mission Data"
Cohesion: 0.24
Nodes (18): leadPlan(), Hotspot, ZoneInfo, countNear(), followerAt(), GROUP, LEADER, leadStep() (+10 more)

### Community 30 - "Character Rendering"
Cohesion: 0.16
Nodes (18): addLogos(), CHAR_H, Character(), Fallback, GlbCharacter(), logoTexture(), longCloth(), Props (+10 more)

### Community 31 - "Arrival Missions"
Cohesion: 0.10
Nodes (16): airportExit(), busExit(), BASE_STOPS, BELANJA_STEPS, exitFor(), HotAction, HOTEL_START, KM (+8 more)

### Community 32 - "Manager Role Data"
Cohesion: 0.20
Nodes (17): RAW, SAMPLE_MW, SAMPLE_PILGRIMS, SAMPLE_SCHEDULE, SAMPLE_TL, Bus, busManifest(), byFamily() (+9 more)

### Community 33 - "Outfit System"
Cohesion: 0.23
Nodes (17): BY_STATE, MAX_PRESETS, OutfitPreset, OutfitRule, outfitRule(), presetToApply(), Ritual, ritualOf() (+9 more)

### Community 34 - "TypeScript Config"
Cohesion: 0.11
Nodes (18): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+10 more)

### Community 35 - "Blender Mesh Tools"
Cohesion: 0.12
Nodes (9): cut(), clip_ring(), drape(), loft(), P(), patch(), ribbon(), stud_template() (+1 more)

### Community 36 - "Holy Sites Concepts"
Cohesion: 0.19
Nodes (16): Hajar Aswad, Hijr Ismail, Ka'bah, Bukit Marwah, Mas'a (Safa-Marwah), Masjidil Haram, Mataf, Next.js (+8 more)

### Community 37 - "Makkah Arrival"
Cohesion: 0.17
Nodes (13): KEMAKKAH_STEPS, run(), MissionState, MissionTick, NEAR_R, SKIP_GAIN, Step, StepKind (+5 more)

### Community 38 - "Certificate System"
Cohesion: 0.25
Nodes (13): Certificate, cleanName(), earned(), isoDate(), longDate(), MONTHS, newCertificate(), pad() (+5 more)

### Community 39 - "Role System"
Cohesion: 0.29
Nodes (12): canPlay(), emptyProgress(), EXPLORER_PLACES, JAMAAH_MISSIONS, keysOf(), mark(), RoleDef, roleDef() (+4 more)

### Community 40 - "Navigation Graph"
Cohesion: 0.20
Nodes (13): dist(), EdgeKind, findPath(), Guidance, guide(), NavEdge, NavGraph, NavNode (+5 more)

### Community 41 - "Madinah Hotspots"
Cohesion: 0.27
Nodes (7): MQ, HOTSPOTS, MADINAH_STEPS, Confidence, NABAWI_REF, RefNote, SLIDING_DOMES

### Community 42 - "Brick Library Builder"
Cohesion: 0.29
Nodes (3): arch(), Build, column()

### Community 43 - "Project Roadmap"
Cohesion: 0.22
Nodes (9): Roadmap Documentation, Expansion Pack, Fase 1: Prototipe, Fase 2: Umrah Lengkap, Fase 3: Kota Makkah, Fase 4: Madinah, Fase 5: Simulator Haji, Fase 6: Produksi (+1 more)

### Community 44 - "Brand Identity"
Cohesion: 0.28
Nodes (9): Kloterin Brand, Brand Color Gold (#D4A646), Brand Color Dark Teal (#0E4F45), Brand Color White (#FFFFFF), Prayer Beads Emblem, Imam Bead (Golden Marker), Kloterin Light Logo, Tasbih Prayer Beads Motif (+1 more)

### Community 45 - "Hajj Data"
Cohesion: 0.31
Nodes (6): HAJI, HAJI_STEPS, HAJI_ZONES, HajiZone, isHajiZone(), ZONES

### Community 46 - "Arrival Logic"
Cohesion: 0.39
Nodes (6): BAG_COLORS, BeltBag, claim(), makeBelt(), newTag(), BaggageScreen()

### Community 47 - "Brand Colors"
Cohesion: 0.33
Nodes (7): Brand Color Gold (#D4A646), Brand Color Deep Teal (#0E4F45), Brand Color White (#FFFFFF), Islamic Prayer Beads Symbolism, Kloterin Logo, Tasbih Prayer Beads Icon, Kloterin Wordmark

### Community 48 - "Tasbih Logo Mark"
Cohesion: 0.38
Nodes (7): Golden Alif Bead, Green Circle Background, Islamic Green Color, Kloterin Brand, Kloterin Mark, Tasbih Pattern, White Beads

### Community 49 - "Input System"
Cohesion: 0.52
Nodes (5): input, KEYMAP, rotateCam(), zoomCam(), Controls()

### Community 50 - "App Icon"
Cohesion: 0.40
Nodes (6): Gold Accent Color, Islamic Green Color, Kaaba Symbol, Pilgrim Circle Pattern, Tawaf Icon, Tawaf Ritual

### Community 51 - "Brick Style Shader"
Cohesion: 0.47
Nodes (5): BRICK, frag(), installBrickStyle(), Mode, modeOf()

### Community 52 - "Hajj Locations"
Cohesion: 0.40
Nodes (5): Arafah, Jabal Rahmah, Jamarat, Mina, Muzdalifah

### Community 53 - "Test Checklist"
Cohesion: 0.67
Nodes (3): Test Checklist, Manual Tests, Automated Tests

## Knowledge Gaps
- **53 isolated node(s):** `Hijr Ismail`, `Maqam Ibrahim`, `Zamzam`, `Tahallul`, `Baqi'` (+48 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 287 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **8 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `useGame` connect `Core Game Engine` to `Nabawi Mesh Rendering`, `Game Canvas & Crowd`, `Shopping System`, `Journey Chapters`, `Character Meshes`, `Hotel Interior`, `Mall System`, `Autopilot Logic`, `Haram Arcade Config`, `Madinah Landmarks`, `Hotel Data`, `Quba Bus System`, `React Three Libraries`, `Sai Logic`, `Airport Config`, `Dua System`, `Day 1 Mission Data`, `Manager Role Data`, `Outfit System`, `Certificate System`, `Role System`, `Arrival Logic`?**
  _High betweenness centrality (0.070) - this node is a cross-community bridge._
- **What connects `Hijr Ismail`, `Maqam Ibrahim`, `Zamzam` to the rest of the system?**
  _53 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `App Layout & Metadata` be split into smaller, more focused modules?**
  _Cohesion score 0.059233449477351915 - nodes in this community are weakly interconnected._
- **Why does `react` connect `React Three Libraries` to `App Layout & Metadata`, `Nabawi Building Elements`, `Madinah City Layout`, `Nabawi Mesh Rendering`, `Core Game Engine`, `Game Canvas & Crowd`, `Shopping System`, `Character Meshes`, `Hotel Interior`, `Mall System`, `Autopilot Logic`, `Haram Arcade Config`, `Madinah Landmarks`, `Haram Core Config`, `Quba Bus System`, `Mataf & Crowd`, `Sai Logic`, `Airport Config`, `Procedural Characters`, `Haram Building Render`, `Dua System`, `Day 1 Mission Data`, `Character Rendering`, `Manager Role Data`, `Outfit System`, `Certificate System`, `Role System`, `Arrival Logic`, `Input System`?**
  _High betweenness centrality (0.057) - this node is a cross-community bridge._
- **Should `Nabawi Building Elements` be split into smaller, more focused modules?**
  _Cohesion score 0.09986504723346828 - nodes in this community are weakly interconnected._
- **Why does `three` connect `React Three Libraries` to `App Layout & Metadata`, `Nabawi Building Elements`, `Madinah City Layout`, `Nabawi Mesh Rendering`, `Game Canvas & Crowd`, `Character Meshes`, `Hotel Interior`, `Mall System`, `Haram Core Config`, `Brick Style Shader`, `Mataf & Crowd`, `Sai Logic`, `Airport Config`, `Procedural Characters`, `Haram Building Render`, `Day 1 Mission Data`, `Character Rendering`?**
  _High betweenness centrality (0.021) - this node is a cross-community bridge._
- **Should `Makkah World Config` be split into smaller, more focused modules?**
  _Cohesion score 0.0953058321479374 - nodes in this community are weakly interconnected._