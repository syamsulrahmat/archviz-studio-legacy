# Context Handoff & Decision Log

Use this document when resuming development on another machine (e.g., switching between Office PC and Personal PC).

---

## 1. Project Evolution & Key Architectural Decisions

1. **Origin (Photoshop MCP Prototype — Oct–Nov 2026):**
   - Built an MCP bridge (`photoshop-archviz`) to Adobe Photoshop 2026 and validated exact material isolation & swatch color matching on **Joyhome 八千代町第7期 A-A3** (`7680×5760` 8K D5 Render).
   - Validated all 6 exterior materials numerically and visually against client swatches and the finished studio master PSD (`H-1027_八千代町第7期A.psd`).
   - **Key Failure Learned:** Storing `.venv/` and `.agents/` inside Nextcloud Virtual Files caused sync corruption (`ModuleNotFoundError: No module named 'mcp'` and vanished `.agents/`). **Never store repos inside Nextcloud/OneDrive.**

2. **Strategic Pivot (Dec 2026 — 100% Browser-Native Web App):**
   - **Goal:** Replace slow manual Photoshop editing with a dedicated, ultra-smooth **Browser-Based ArchViz Studio** accessible to everyone in the office via Chrome/Edge.
   - **Why 100% Browser-Native (No Python Backend):**
     - WebGL2 supports textures up to `16384×16384` directly on the creator's local GPU → **zero 80 MB LAN upload latency**, **60 FPS real-time preview**, and **< 1s full 8K export** using the **exact same GLSL shaders** (*single source of truth*).
     - Web Workers handle MaterialID parsing, sunlit-face clustering, and swatch analysis off the main thread in `< 150 ms`.
     - Single stack (`React + TypeScript + Vite + Tailwind + WebGL2 + Web Workers`), zero-install for office users, trivial static LAN hosting.

---

## 2. Core Features Required by User

1. **Silky-smooth 8K (`7680×5760`) GPU Viewport** (pan/zoom, Before/After split slider, 1:1 detail inspection).
2. **Automatic Face Detection** (sunlit vs. shadow planes via luminance clustering + morphological erosion; optional `Normal` + `Z-Depth` pass support).
3. **Auto Color Matching Engine** (Sunlit-face sampler overlay, Multi-material swatch cropper, 3-channel Curves with Highlight Anchor for dark wood, Tier-2 Vibrance/Lightness).
4. **Shadow & Lighting Studio** (Global Sun Dial, Ambient Occlusion pass, Grounding Shadow `gelap`, Sun Wash `terang`, Custom Cast Shadow / Gobo).
5. **Sky Replacement + Anti-Halo Defringe** & **Window/Glass Reflection Studio** (Fresnel falloff, sky reflection, interior visibility, tint).
6. **Studio Asset Placer (Plantation, People, Cars) + Automatic Shadow Fall-Off:**
   - Drag-and-drop assets from Studio Library.
   - Automatic ground-projected cast shadow following the Global Sun Dial: sharp **Contact Shadow** at base + **Progressive Penumbra Blur Fall-Off** with distance + 1-click **Match Scene Lighting**.
7. **Non-Destructive Recipes (`.avz` JSON)** for instant cross-view consistency (View A -> View B/C).

---

## 3. How to Resume on Personal PC

1. `git clone https://github.com/syamsulrahmat/archviz-studio.git` (or `git pull`).
2. `npm install`
3. Open folder in Antigravity (`AGENTS.md` and `.agents/skills/` load automatically).
4. Check `PROGRESS.md` for the current active phase and next task.
