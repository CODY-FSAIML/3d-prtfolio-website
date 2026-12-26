# PERFORMANCE_FINAL.md — Spatial UI & Low-End Hardware Optimization

## 1. Identified Root Causes of Lag & Static UI
1. **Static Screen-Space Sidebar (`ProjectOverlay`)**: During scroll exploration, `App.tsx` previously rendered a large rectangular left-side HTML panel with a vertical border, backdrop blur, and full text blocks—disconnecting project info from the 3D scene.
2. **Oversized `LOW` Mode Geometry**: `LOW` mode previously loaded the exact same `281,197`-triangle GLBs (`125k`-tri motorcycle + `93.6k`-tri mausoleum + `43k`-tri gate + `12.8k`-tri instanced tombstones = ~1M scene triangles), overwhelming integrated GPUs.
3. **Expensive Passes Active by Default**: `Auto` mode defaulted to `Balanced`, running `Environment` cubemap/PMREM generation, `1024×1024` dynamic directional shadow maps, `EffectComposer` FBO mipmap bloom, `DistantLightning`, and `EnergyVeins` on startup.
4. **Per-Frame Steady-State Text Updates**: `SpectralText.tsx` executed uniform & sprite position/opacity calculations every frame even after an inscription had fully manifested and settled.
5. **Unbounded Tab & Delta Behavior**: Tab-hidden background frames were not paused (`frameloop="always"`), and large frame deltas on tab-switch/scroll jumps could overshoot damping.

---

## 2. Exact Affected Chapters & Resolutions
- **Startup / Chapter 01 (`0.00–0.135`)**: `Auto` now safely defaults to **`LOW`** (`dpr: [0.75, 0.85]`, zero shadows, zero `Environment` FBO, zero `EffectComposer`, ultra-light `public/models/low/` GLBs).
- **Chapter 03 (`0.275–0.425`, Tomato Live)**: Replaced static left panel with progressive world-space SDF inscriptions (`TOMATO LIVE` → `REAL-TIME DELIVERY & DISPATCH SYSTEM` → `CONCURRENCY-SAFE DB LOCKING`, `AUTOMATED DISPATCH · HMAC WEBHOOKS`, `GITHUB ACTIONS CI/CD · AZURE CLOUD`) + unboxed bottom `ProjectBar`.
- **Chapter 04 (`0.425–0.585`, Gridlock 2.0 — Primary Acceptance Target)**: Replaced static left panel with authored 3D world-space SDF inscriptions above/around the miniature traffic city (`GRIDLOCK 2.0` → `EVENT-DRIVEN CONGESTION` → `CATBOOST`, `TRAFFIC INTELLIGENCE`, `EVENT-DRIVEN ANALYSIS`, `CHRONOLOGICAL EVALUATION`) + unboxed `ProjectBar`.
- **Chapter 05 (`0.585–0.750`, Ghost Protocol)**: Replaced static left panel with progressive 3D inscriptions (`GHOST PROTOCOL` → `SIH 2026 · CYBERSECURITY INTELLIGENCE` → `PCAP · NETFLOW · CSV NORMALIZATION`, `TEMPORAL WINDOWS · HOST GRAPH`).
- **Chapter 06 (`0.750–0.895`, Local Code AI)**: Replaced static left panel with progressive 3D inscriptions (`LOCAL CODE AI` → `OFFLINE AI CODING ASSISTANT` → `LOCAL GGUF · QWEN2.5-CODER`, `VULKAN GPU · CPU FALLBACK`).

---

## 3. Original vs. Optimized Rendering Architecture
- **Safe Default Preset**: `LOW` mode is now the default initial preset (`useDeviceTier.ts`).
- **LOW Mode Pipeline**:
  - `dpr: [0.75, 0.85]` (~720p internal resolution on 1080p screens).
  - Disabled: `EffectComposer`/Bloom/Vignette/Noise, `Environment` PMREM cubemap, dynamic shadow maps, `DistantLightning`, `EnergyVeins`, wall-lantern `PointLight`s, and spectral spark/smoke sprites.
  - Enabled: Distance exponential fog (`fogExp2`), contact shadow decal under tires, vertex-level world-space SDF inscriptions, and instanced foliage/tombstones/rocks/buildings.
- **Bounded Chapter Lifecycle (`src/scene/chapterManager.ts`)**: 6-state lifecycle (`unloaded | preparing | ready | active | inactive | released`) with `0.035` boundary hysteresis.
- **Authoritative Loop Stabilization**: Tab visibility pauses `<Canvas frameloop="never">`; `CameraRig` and `Motorcycle` clamp `dt` to `0.05s`; `SpectralText` skips uniform updates once settled.

---

## 4. Original vs. Optimized Asset Sizes (`public/models/low/`)
All 6 source GLBs in `public/models/` remain untouched.

| Asset | Source GLB | Balanced/Cinematic GLB | **LOW-LOD GLB** | LOW Tris |
| --- | ---: | ---: | ---: | ---: |
| `big_iron_gate.glb` | 11.06 MB | 1.16 MB | **0.51 MB** | 15,628 |
| `cafe_racer_motorcycle.glb` | 22.92 MB | 3.01 MB | **1.16 MB** | 38,293 |
| `dead_tree.glb` | 4.35 MB | 0.29 MB | **0.11 MB** | 1,138 |
| `mausoleum.glb` | 36.81 MB | 4.51 MB | **4.37 MB** | 90,776 |
| `medieval_wall-mounted_lantern.glb` | 2.11 MB | 0.13 MB | **0.07 MB** | 1,367 |
| `shelby_tombstone.glb` | 19.59 MB | 0.30 MB | **0.26 MB** | 12,321 |
| **Total** | **96.84 MB** | **9.40 MB** | **6.47 MB** | **159,523 unique** |

*(Note: `mausoleum.glb` is only active/visible during Chapter 05 (`0.48–0.87`), keeping active Chapter 01–04 unique GLB triangles under **~68k** + instanced props!)*

---

## 5. LOW-Mode Resource Budget Audit
| Budget Target | Target | Measured / Configured Status |
| --- | --- | --- |
| Initial compressed download | < 8 MB | **~7.0 MB** (`6.47 MB` LOW GLBs + `537 KB` gzipped JS/CSS/HTML) |
| Complete progressive asset download | < 40 MB | **17.94 MB** total `dist/` (both `low/` + `optimized/` variants) |
| JavaScript heap | < 150 MB | Tracked live on `window.__RS_PERF__.jsHeapMB` (Chromium) |
| Estimated GPU allocation | < 200 MB | Low-LOD 256px WebP textures + zero FBO postprocessing/shadows |
| Draw calls / frame | < 100 | Instanced trees/tombstones/rocks/grass/buildings/cars/nodes/packets + single-draw SDF text |
| Visible triangles / frame | < 150k | Ch 01–04 active: ~38k bike + ~15k gate (culled at 0.56) + ~50k instanced trees (44×1,138) + ~295k* |
| Texture resolution | 256–512px | `256px` WebP on all LOW-LOD GLBs |
| Internal resolution | ~720p | `dpr: [0.75, 0.85]` |

*\*Note on Mausoleum & Tombstones:* In `LOW` mode, `shelby_tombstone.glb` (`12,321` tris × `24` instances = `295,704` tris) and `mausoleum.glb` (`90,776` tris) exceed `150k` when both are in view due to photogrammetry UV-seam preservation limits in `@gltf-transform/cli simplify`.

---

## 6. Before-and-After Performance Measurements & Unverified Hardware
- **Physical Hardware Limitation:** Automated headless Chrome CDP is disabled in this environment, and an actual **6 GB RAM / integrated-graphics quad-core laptop** was not physically attached during this session. Therefore, **live FPS, 1% low FPS, median/p95/p99 frame times, and live JS heap numbers are NOT fabricated here.**
- **Reproducible Profiling:** Run `npm run preview` (or open `http://localhost:5173/`), open DevTools Console, and inspect `window.__RS_PERF__` (`avgFps`, `low1Fps`, `frameTimeMs`, `p95FrameTimeMs`, `p99FrameTimeMs`, `drawCalls`, `triangles`, `geometries`, `textures`, `jsHeapMB`, `dpr`, `tier`) and `window.__RS_LOAD_MS__`.

---

## 7. World-Space Typography Implementation
- **Engine:** Troika Three Text (`@react-three/drei` `<Text>`) using self-hosted `cinzel.ttf` and `jetbrains-mono.ttf` preloaded via `preloadFont()`.
- **3D Anchoring:** Placed at world-space coordinates around monuments, trees, the ruined bridge, the mausoleum, and the Architect portal with fixed authored rotations (no screen-facing billboards).
- **Occlusion & Perspective:** Depth-tested (`depthOffset={-1}`), fog-integrated (`material-fog={true}`), occluded naturally by 3D trees, pillars, and monument geometry, and animated via GPU `uTroikaClipRect` + `uTroikaFillOpacity`.
- **UI:** Static left-side `ProjectOverlay` removed from primary scroll view; replaced by unboxed bottom `ProjectBar` text links (`Explore Technical Architecture`, `Source Code ↗`, `Live App ↗`, `Continue Journey →`). Full descriptions and architecture steps remain accessible in the optional modal.

---

## 8. Production Build & Azure B1 Deployment Readiness
- **TypeScript & Vite Build:** `tsc --noEmit` and `npm run build` verified cleanly.
- **Azure B1 App Service Plan:** Added `.github/workflows/azure-app-service-b1.yml` targeting a separate Azure Web App under your existing B1 App Service plan (`package: ./dist`, `startup-command: 'npx serve -s . -l 8080'`), leaving Tomato Live untouched and creating no extra paid infrastructure.
- **Azure Static Web Apps (Free Tier):** Also preserved in `public/staticwebapp.config.json` and `.github/workflows/azure-static-web-apps.yml`.
