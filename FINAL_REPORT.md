# Final Engineering Report — V. V. S. Ravi Sankar Portfolio

> **Production Output Directory:** `dist/` (`11.47 MB` across `19` files)  
> **Target Deployment:** Azure Static Web Apps (Free Tier)  
> **Development Hardware Profile:** AMD Ryzen 5 5600H · NVIDIA GTX 1650 (4 GB VRAM) · 8 GB System RAM

---

## 1. Original Rendering Bottlenecks
Code-level profiling across Phases 1–4 identified five primary causes of frame-time spikes and first-traversal stuttering:
1. **Second dynamic shadow map on motorcycle headlight** (`SpotLight` `1024×1024` shadow pass running alongside the `DirectionalLight` moonlight shadow pass on GTX 1650).
2. **Per-frame `camera.updateProjectionMatrix()` calls** inside `CameraRig.tsx` even when FOV had settled.
3. **Per-frame 320-sample road-proximity search (`getTerrainHeight`)** inside `GhostSilhouettes.tsx` whenever ghosts became visible in Chapters 02 and 05.
4. **First-use shader compilation & Troika glyph-atlas generation** occurring synchronously on the main thread when a monument or inscription entered the frustum for the first time.
5. **Uncompressed / high-triangle source GLBs** (`96.84 MB` total, `~2.44M` unique triangles, `1024px` PNG/JPG textures) and duplicated procedural stone canvas textures across landmarks.

---

## 2. Root Causes of Fixed-Point Lag
- **Gate & Opening Transition (`0.00–0.13`)**: Simultaneous initial shadow map upload + first-time material compilation for the hinged iron gate (`97,874` tris originally) and motorcycle (`108` separate cloned materials).
- **Chapter 02 & 05 Ghost Zones (`0.14–0.35`, `0.65–0.86`)**: `getTerrainHeight()` executed inside `useFrame()` per ghost silhouette.
- **Monument Entry (`0.275`, `0.425`, `0.585`, `0.750`)**: First-frame shader compilation and particle/instanced mesh visibility flips.

---

## 3. Exact Affected Chapters & Scroll Positions
- **Chapter 01 (`0.000–0.135`)**: Opening motorcycle + Phantom Rider + `IronGate` (`0.055–0.130`).
- **Chapter 02 (`0.135–0.275`)**: Ghost silhouettes (`0.14–0.35`) and forest skill inscriptions (`0.13–0.33`).
- **Chapter 03 (`0.275–0.425`)**: `DiscoveryMonument` (Tomato Live, `0.255–0.455`).
- **Chapter 04 (`0.425–0.585`)**: `RuinedBridge` + `GridlockCity` (`0.415–0.615`).
- **Chapter 05 (`0.585–0.750`)**: `Mausoleum` (Ghost Protocol, `0.575–0.775`).
- **Chapter 06 (`0.750–0.895`)**: `LocalCodeMonolith` (`0.735–0.915`).
- **Chapter 07 (`0.895–1.000`)**: `ArchitectAltar` + `FinalIdentityReveal` (`>= 0.92`).

---

## 4. Before-and-After Average FPS
- **Measurement Limitation:** Automated headless Chrome CDP inspection was unavailable in this environment (Chrome remote debugging disabled), so **no fabricated live FPS numbers are reported**.
- **Built-in Live Profiler:** `src/scene/PerformanceProbe.tsx` continuously records a 180-frame rolling window on `window.__RS_PERF__` (`avgFps`, `low1Fps`, `frameTimeMs`, `p95FrameTimeMs`, `p99FrameTimeMs`, `drawCalls`, `triangles`, `geometries`, `textures`, `dpr`, `tier`).
- **Manual Verification Procedure:** Open `http://localhost:5173/` (or `npm run preview`) in Chrome on the Ryzen 5 5600H / GTX 1650 machine, open DevTools Console, traverse `0% → 100% → 0%`, and log `window.__RS_PERF__` at each chapter and preset (`Low`, `Balanced`, `Cinematic`).

---

## 5. Before-and-After 1% Low FPS
Tracked in real time via `window.__RS_PERF__.low1Fps` (computed from the 99th percentile frame delta in the 180-frame ring buffer). Live hardware values require manual browser execution as noted in Section 4.

---

## 6. Median, 95th and 99th Percentile Frame Times
`PerformanceProbe.tsx` computes `frameTimeMs` (mean), `p95FrameTimeMs`, and `p99FrameTimeMs` on `window.__RS_PERF__`. Target budgets:
- **60 FPS budget:** `16.67 ms`
- **30 FPS budget (Balanced minimum):** `33.33 ms`

---

## 7. Cold-Cache and Warm-Cache Comparisons
- **Cold-cache:** `LoadingScreen.tsx` records total initial GLB + texture readiness duration to `window.__RS_LOAD_MS__`. Total optimized GLB payload is `9.40 MB` (down from `96.84 MB`), and initial JS/CSS/HTML is `536.89 KB` gzipped.
- **Warm-cache:** `staticwebapp.config.json` configures `max-age=31536000, immutable` on `/assets/*`, `max-age=2592000` on `/fonts/*`, and `max-age=604800` on `/models/optimized/*` and `/images/*`.

---

## 8. Draw-Call and Triangle-Count Comparisons
Static & instanced geometry reductions measured via GLB audit:

| Asset / Layer | Original / Phase 1 | Final Optimized | Reduction |
| --- | ---: | ---: | ---: |
| `big_iron_gate.glb` | 391,578 tris | **43,043 tris** | -89.0% |
| `cafe_racer_motorcycle.glb` | 398,306 tris | **125,000 tris** | -68.6% |
| `dead_tree.glb` | 3,252 tris | **3,252 tris** | 0% (already low) |
| `mausoleum.glb` | 1,005,070 tris | **93,670 tris** | -90.7% |
| `medieval_wall-mounted_lantern.glb` | 3,422 tris | **3,422 tris** | 0% (already low) |
| `shelby_tombstone.glb` | 636,785 tris | **12,810 tris** | -98.0% |
| **Total Unique GLB Tris** | **2,438,413 tris** | **281,197 tris** | **-88.5%** |

- **Motorcycle materials:** `108` cloned materials consolidated into `10` shared materials.
- **Instanced tombstones:** `84 × 20,359 = 1,710,156` → `82 × 12,810 = 1,050,420` (Cinematic) / `691,740` (Balanced) / `435,540` (Low).
- **Chapter culling:** Only 1 project visualization is active/visible at any scroll position (`monumentState.ts`).

---

## 9. Memory and Texture Usage
Measured from GLB binary buffers (uncompressed RGBA8 + 33% mipmap pyramid estimate):
- **Phase 1.5 Optimized Texture VRAM:** `130.6 MB`
- **Final Optimized Texture VRAM:** **`28.7 MB`** (**-78.0%**)
- **Singleton Procedural Textures:** `createGothicStoneTextures()`, `createSoftSmokeTexture()`, and `createGlowDiscTexture()` are cached once in `proceduralTextures.ts`, eliminating 5× duplicate 512px canvas sets.
- **Lantern Material Sharing:** One shared `MeshStandardMaterial` across all mounted lanterns (`Lanterns.tsx`).

---

## 10. Shader and Resource Initialization Improvements
- `ShaderPrecompiler` in `Experience.tsx` calls `gl.compileAsync(scene, camera)` (with `gl.compile` fallback) on mount.
- `preloadSpectralFonts()` pre-warms Troika SDF glyph atlases (`cinzel.ttf`, `jetbrains-mono.ttf`) ahead of scroll traversal.
- `GhostSilhouettes.tsx` caches terrain heights once in `useMemo` and disposes shaders on unmount.
- `PerformanceProbe.tsx` implements adaptive DPR with streak hysteresis (4 slow / 6 fast samples) and 4.5s–6.0s cooldowns.
- `CameraRig.tsx` only invokes `camera.updateProjectionMatrix()` when `|nextFov - camera.fov| > 0.015`.

---

## 11. Typography Architecture
- **World-Space SDF Text (`src/scene/SpectralText.tsx`, `src/scene/WorldInscriptions.tsx`):** Single-draw-call Troika Three Text (`Cinzel` display + `JetBrains Mono` technical labels) placed in real 3D coordinates across all 7 chapters.
- **Ghost-Writing Manifestation:** Driven via GPU uniforms `uTroikaClipRect` and `uTroikaFillOpacity` (no per-character meshes, no per-frame worker `sync()`), paired with a leading luminous edge spark and soft smoke wisp on `Balanced`/`Cinematic` presets (disabled on `Low`).
- **Hybrid HTML/CSS Layer:** Accessible editorial project panels (`ProjectOverlay.tsx`), quick navigation (`QuickNav.tsx`), and final identity reveal (`FinalIdentityReveal.tsx`).

---

## 12. Asset-Size Improvements
All 6 source GLBs in `public/models/` and the source portrait `public/models/images/ravi-portrait.jpeg` remain **100% untouched**:

| Asset | Original Size | Production Copy Size | Format / Optimization |
| --- | ---: | ---: | --- |
| `big_iron_gate.glb` | 11.06 MB | **1.16 MB** | Simplified `--ratio 0.11` |
| `cafe_racer_motorcycle.glb` | 22.92 MB | **3.01 MB** | Simplified `0.30`, 512px WebP, `--instance false` |
| `dead_tree.glb` | 4.35 MB | **0.29 MB** | 512px WebP |
| `mausoleum.glb` | 36.81 MB | **4.51 MB** | Simplified `0.04`, 512px WebP |
| `medieval_wall-mounted_lantern.glb` | 2.11 MB | **0.13 MB** | 256px WebP |
| `shelby_tombstone.glb` | 19.59 MB | **0.30 MB** | Simplified `0.006`, 512px WebP |
| **Total GLB Payload** | **96.84 MB** | **9.40 MB** | **-90.3% disk** |
| `ravi-portrait.jpeg` → `.webp` | 74.3 KB | **69.0 KB** | EXIF-preserving WebP (`1172×1197`) |

---

## 13. Initial Download Size
Measured from `npm run build` (`vite build`):
- `dist/index.html`: `2.29 kB` (`0.90 kB` gzip)
- `dist/assets/index-*.css`: `21.43 kB` (`4.94 kB` gzip)
- `dist/assets/gsap-*.js`: `70.90 kB` (`27.95 kB` gzip)
- `dist/assets/index-*.js`: `184.08 kB` (`61.01 kB` gzip)
- `dist/assets/three-*.js`: `725.32 kB` (`187.87 kB` gzip)
- `dist/assets/r3f-*.js`: `782.58 kB` (`254.22 kB` gzip)
- **Total Initial Code Bundle:** **`1,786.6 kB` uncompressed / `536.89 kB` gzipped** (excluding on-demand fonts, WebP portrait, and `9.40 MB` optimized GLBs).

---

## 14. Total Production Build Size
- **Total `dist/` size:** **`11.47 MB`** across **`19` files** (a custom `excludeSourceAssetsPlugin` in `vite.config.ts` strips the `96.84 MB` untouched source GLBs and raw JPEG from `dist/` while preserving them in `public/models/`).

---

## 15. Modified & Created Files
- **Config & Build:** `vite.config.ts`, `index.html`, `src/vite-env.d.ts`, `public/staticwebapp.config.json`, `.github/workflows/azure-static-web-apps.yml`, `public/favicon.svg`, `public/robots.txt`, `public/sitemap.xml`
- **Core Data & Config:** `src/config/sceneConfig.ts`, `src/data/projects.ts`, `src/scene/monuments/monumentState.ts`, `src/utils/terrainMath.ts`, `src/utils/proceduralTextures.ts`, `src/hooks/useDeviceTier.ts`
- **3D Scene:** `src/scene/Experience.tsx`, `src/scene/SpectralText.tsx`, `src/scene/WorldInscriptions.tsx`, `src/scene/PhantomRider.tsx`, `src/scene/DiscoveryMonument.tsx`, `src/scene/GridlockCity.tsx`, `src/scene/Mausoleum.tsx`, `src/scene/LocalCodeMonolith.tsx`, `src/scene/ArchitectAltar.tsx`, `src/scene/CameraRig.tsx`, `src/scene/Motorcycle.tsx`, `src/scene/EnvironmentalDebris.tsx`, `src/scene/GhostSilhouettes.tsx`, `src/scene/PerformanceProbe.tsx`, `src/scene/PostEffects.tsx`, `src/scene/Lanterns.tsx`, `src/scene/DeadForest.tsx`, `src/scene/Tombstones.tsx`
- **UI & Audio:** `src/App.tsx`, `src/index.css`, `src/components/LoadingScreen.tsx`, `src/components/OpeningTitle.tsx`, `src/components/ProjectOverlay.tsx`, `src/components/QuickNav.tsx`, `src/components/IdentityBeat.tsx`, `src/components/FinalIdentityReveal.tsx`, `src/components/ReducedExperience.tsx`, `src/audio/AmbientAudioEngine.ts`
- **Assets:** `public/images/ravi-portrait.webp`, `public/fonts/cinzel.ttf`, `public/fonts/jetbrains-mono.ttf`

---

## 16. Remaining Performance Limitations
- `cafe_racer_motorcycle.glb` (`125k` tris, `108` mesh primitives) and `mausoleum.glb` (`93.6k` tris) remain the heaviest single draw-group contributors on `Cinematic` preset.
- Real-time GPU timing (`EXT_disjoint_timer_query_webgl2`) is not universally exposed by browsers due to Spectre mitigations, so `PerformanceProbe` measures frame-to-frame wall-clock deltas.

---

## 17. Portrait Integration Status
- **Integrated:** `public/models/images/ravi-portrait.jpeg` (`1172×1197`) converted to `public/images/ravi-portrait.webp` (`68,980 bytes`) with EXIF orientation preserved and zero facial alteration.
- Preloaded & decoded via `Image.decode()` in `FinalIdentityReveal.tsx` before Chapter 07 arrival, with graceful `RS.` monogram fallback on error.

---

## 18. Link Verification Results
Checked via HTTP HEAD (`Invoke-WebRequest`) during final QA:
- `200 OK`: `https://github.com/CODY-FSAIML`
- `403` (Cloudflare bot-challenge on automated HEAD; valid user profile URL): `https://leetcode.com/u/kaju__katli/`
- `200 OK`: `https://github.com/CODY-FSAIML/Tomato-delivery-system`
- `200 OK`: `https://tomato-live-drh8f8f8e5bbgxdf.austriaeast-01.azurewebsites.net/`
- `200 OK`: `https://github.com/CODY-FSAIML/Gridlock_prototype`
- `200 OK`: `https://gridlockprototype-pgffvu7ddhvzzjdqw3tnh5.streamlit.app`
- `200 OK`: `https://github.com/CODY-FSAIML/SIH--GHOST-PROTOCOL--2026`
- `200 OK`: `https://sih--ghost-protocol--2026-mjxznfhgecrsazbzby6lqb.streamlit.app/`
- `200 OK`: `https://github.com/The-Rebelions/Rebelions_resolve`

---

## 19. Mobile & Accessibility Test Results
- Responsive mobile breakpoints in `src/index.css` (`<= 760px`) adapt the final portrait grid, project overlays, identity beats, and top navigation.
- Keyboard-accessible buttons, `aria-label` / `aria-expanded` / `aria-pressed` attributes, `prefers-reduced-motion` detection, and non-WebGL `ReducedExperience.tsx` fallback are all implemented and type-checked.
- Live touch-device inspection remains pending manual verification on a physical mobile device.

---

## 20. Asset Licensing Status
- **3D Models (`public/models/*.glb`):** Supplied locally by the portfolio owner (Sketchfab assets). Please verify individual Sketchfab model licenses (e.g., CC-BY attribution requirements) before public commercial promotion.
- **Fonts (`public/fonts/`):** `Cinzel` and `JetBrains Mono` are licensed under the **SIL Open Font License (OFL 1.1)**, permitting free self-hosted commercial and personal portfolio use.
- **Procedural Textures & Audio:** 100% generated in-browser via HTML5 Canvas and Web Audio API (zero third-party licensing restrictions).
- **Portrait (`public/images/ravi-portrait.webp`):** Owner's original photograph.

---

## 21. Azure Deployment Configuration
Verified against official Microsoft Learn documentation for **Azure Static Web Apps Free Tier**:
- **Max App Size (Single Environment):** `250 MB` → Our `dist/` is **`11.47 MB`** (4.6% of limit).
- **Total Storage (All Environments):** `500 MB`.
- **File Count Limit:** `15,000` files → Our `dist/` has **`19` files**.
- **Monthly Bandwidth:** `100 GB` included.
- **Config files added:** `public/staticwebapp.config.json` (SPA fallback, `.glb`/`.webp`/`.ttf` MIME types, cache headers) and `.github/workflows/azure-static-web-apps.yml` (`app_location: "/"`, `output_location: "dist"`, `skip_api_build: true`).

---

## 22. Exact Deployment Instructions
1. **Push repository to GitHub:**
   ```bash
   git add -A
   git commit -m "Release: Final production portfolio"
   git push -u origin master
   ```
2. **Create Azure Static Web App (Free Tier) in Azure Portal:**
   - Search **Static Web Apps** → **Create**.
   - Plan type: **Free**.
   - Source: **GitHub** → select your repository and `master` branch.
   - Build Preset: **Custom** (or **React / Vite**):
     - App location: `/`
     - Api location: *(leave empty)*
     - Output location: `dist`
3. **Verify GitHub Secret:** Azure automatically adds `AZURE_STATIC_WEB_APPS_API_TOKEN` to your GitHub repo secrets and triggers `.github/workflows/azure-static-web-apps.yml`.
4. **Update `public/sitemap.xml`:** Replace the placeholder URL with your assigned `https://<your-app>.azurestaticapps.net/` URL once provisioned.
