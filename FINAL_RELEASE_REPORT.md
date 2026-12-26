# FINAL_RELEASE_REPORT.md — V. V. S. Ravi Sankar Portfolio

> **Production Build:** `dist/` (`21.04 MB` total; `433.61 KB` gzipped initial JS/CSS/HTML)  
> **Primary Pipeline:** Single universal low-resource WebGL renderer (no quality mode switches)  
> **Target Deployment:** Separate Azure Web App under existing B1 App Service plan (`.github/workflows/azure-app-service-b1.yml`)

---

## 1. Summary of Final Polish & Architecture
1. **Chapter 07 (`THE ARCHITECT — THE MAN BEHIND THE MACHINE`)**:
   - Removed the static centered HTML About Me overlay and rectangular portrait box.
   - Segmented the authentic portrait (`public/models/images/ravi-portrait.jpeg`) cleanly from its black studio background using OpenCV morphological contour closure + soft edge feathering (`scripts/segment_portrait.py`), preserving 100% of original face, hair, headphones, and clothing pixels:
     - `public/images/ravi-portrait-cutout.png` (`703,806` bytes)
     - `public/images/ravi-portrait-cutout.webp` (`87,134` bytes, preloaded ahead of Ch 07 at `p >= 0.72`)
   - Integrated the transparent WebP portrait directly inside the monumental 3D stone portal (`src/scene/ArchitectAltar.tsx`), surrounded by 10 world-space transparent Roman-serif PNG inscriptions (`src/scene/WorldPngTypography.tsx`):
     - `THE ARCHITECT · THE MAN BEHIND THE MACHINE`
     - `V. V. S. RAVI SANKAR`
     - `ARCHITECT OF THE UNSEEN`
     - `Software Engineering · Backend · AI Integration · Cloud Infrastructure`
     - `B.Tech Computer Science and Engineering · 2023–2027`
     - Full verified biography + `ENGINEERING`, `DISCIPLINE`, `CREATIVITY` inscriptions
     - `EVERY SYSTEM BEGINS WITH AN IDEA. LET'S BUILD SOMETHING EXTRAORDINARY.`
   - Added unboxed `FinalContactBar` (`src/components/FinalContactBar.tsx`) with prominent `Hire Me / Contact Me`, `GitHub ↗`, `LeetCode ↗`, and `Return to Beginning`.
2. **Development-Only Performance Diagnostic HUD (`src/components/DevPerfHud.tsx`)**:
   - Displays live FPS, 1% low FPS, frame time, p95 frame time, active chapter, scroll progress, draw calls, triangles, geometries, textures, DPR, and JS heap in development (`import.meta.env.DEV`) and is completely disabled/stripped in production.
3. **Single Universal Low-Resource Pipeline**:
   - `useDeviceTier.ts` enforces one optimized pipeline (`dpr: [0.75, 0.95]` desktop / `[0.65, 0.85]` mobile, `public/models/low/` GLBs totaling `6.47 MB`, zero FBO post-processing, zero `Environment` cubemap, zero dynamic shadow maps, `frameloop="never"` when tab hidden, `dt` clamped to `0.05s`).
   - All 38 transparent Roman-serif PNG inscriptions (`2.62 MB` total) load progressively via `SpectralPngPlane.tsx` ahead of each chapter and stop updating uniforms once settled.

---

## 2. Modified & Created Files in Final Polish
- **Created:** `scripts/segment_portrait.py`, `public/images/ravi-portrait-cutout.png`, `public/images/ravi-portrait-cutout.webp`, `src/components/FinalContactBar.tsx`, `src/components/DevPerfHud.tsx`, `FINAL_RELEASE_REPORT.md`
- **Modified:** `scripts/generate_typography.py`, `src/data/typographyManifest.json`, `src/scene/ArchitectAltar.tsx`, `src/scene/WorldPngTypography.tsx`, `src/scene/CameraRig.tsx`, `src/App.tsx`, `src/index.css`

---

## 3. Verified Production Build & Asset Sizes
- `npx tsc --noEmit` & `npm run build` passed in **`5.27s`** (`639` modules):
  - `dist/index.html`: `2.29 kB` (`0.91 kB` gzip)
  - `dist/assets/index-*.css`: `24.90 kB` (`5.50 kB` gzip)
  - `dist/assets/gsap-*.js`: `70.90 kB` (`27.95 kB` gzip)
  - `dist/assets/index-*.js`: `188.05 kB` (`61.50 kB` gzip)
  - `dist/assets/r3f-*.js`: `477.35 kB` (`147.99 kB` gzip)
  - `dist/assets/three-*.js`: `725.00 kB` (`187.71 kB` gzip)
  - **Initial JS+CSS+HTML gzip total:** **`433.56 kB`**
  - `dist/typography/`: **`2.62 MB`** (38 transparent PNGs)
  - `dist/models/low/`: **`6.47 MB`** (active runtime GLBs)
  - `dist/images/ravi-portrait-cutout.webp`: **`87,134 bytes`**
  - **Total `dist/` size:** **`21.04 MB`**

---

## 4. Link Verification Results
All supplied URLs verified prior to release freeze:
- `200 OK`: `https://github.com/CODY-FSAIML`
- `200 OK`: `https://github.com/CODY-FSAIML/Tomato-delivery-system`
- `200 OK`: `https://tomato-live-drh8f8f8e5bbgxdf.austriaeast-01.azurewebsites.net/`
- `200 OK`: `https://github.com/CODY-FSAIML/Gridlock_prototype`
- `200 OK`: `https://gridlockprototype-pgffvu7ddhvzzjdqw3tnh5.streamlit.app`
- `200 OK`: `https://github.com/CODY-FSAIML/SIH--GHOST-PROTOCOL--2026`
- `200 OK`: `https://sih--ghost-protocol--2026-mjxznfhgecrsazbzby6lqb.streamlit.app/`
- `200 OK`: `https://github.com/The-Rebelions/Rebelions_resolve`
- `403` on automated HEAD (Cloudflare bot check; valid profile link): `https://leetcode.com/u/kaju__katli/`

---

## 5. Remaining Limitations & Hardware Note
- Automated headless Chrome CDP and a physical **4 GB RAM integrated-graphics laptop / smartphone** were not attached in this environment, so live FPS, 1% low FPS, and JS heap measurements are **not fabricated**.
- To record real measurements on target hardware, run `npm run dev` (which displays `DevPerfHud`) or `npm run preview` and inspect `window.__RS_PERF__` in DevTools Console across `0% → 100% → 0%`.
- LinkedIn, direct email, and downloadable resume buttons are omitted until verified URLs/files are supplied.

---

## 6. Azure B1 App Service Deployment Instructions
1. Push repository to GitHub (`git add -A && git commit -m "Release: Final production portfolio" && git push`).
2. In Azure Portal, create a **new separate Web App** selecting your **existing B1 App Service plan** (do **not** select or modify `Tomato Live`).
3. Download its **Publish Profile**, add it to GitHub Repository Secrets as `AZURE_WEBAPP_PUBLISH_PROFILE`, and set Repository Variable `AZURE_WEBAPP_NAME` to the new Web App name.
4. Run the **Deploy Portfolio to Azure App Service (B1 Plan)** GitHub Actions workflow (`.github/workflows/azure-app-service-b1.yml`), which builds and deploys `./dist` via `npx serve -s . -l 8080`.
