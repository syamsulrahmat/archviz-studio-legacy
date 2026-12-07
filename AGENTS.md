# ArchViz Studio (Web App) — Workspace Rules

## Architecture Guardrails
- **100% Browser-Native Web App:** Run all image analysis, 60 FPS GPU viewport rendering, and full 8K export directly in the browser using TypeScript, WebGL2 (GLSL), and Web Workers. Do not introduce a Python backend or desktop-only GUI dependencies unless explicitly approved for future server-side AI/database features.
- **Single Source of Truth (GLSL):** Viewport preview and full 8K export must execute the exact same shader pipeline so exported pixels match the live preview.
- **No Cloud-Synced Repos:** Never place this repository, `node_modules/`, or `.agents/` inside cloud-synced Virtual Files folders (Nextcloud, OneDrive). Sync code, rules, and skills exclusively via GitHub (`https://github.com/syamsulrahmat/archviz-studio`).

## Asset & Reference Protection
- **NEVER** modify or overwrite finished studio reference PSDs/PSBs (e.g., `04 render/final/*.psd`). Use them strictly read-only for numeric/visual benchmarking.
- **Keep Recipes Lightweight:** Persist edits as non-destructive `.avz` JSON recipes (material curves, sky, sun vector, placed assets) rather than saving giant raster duplicates in Git.

## Color Calibration & Segmentation Invariants
- **Sunlit Face Only:** Never average an entire multi-planar material mask. Detect and sample exclusively on unobstructed, direct sun-facing planes, using morphological erosion to exclude cast shadows from roof eaves, overhangs, and window sills.
- **Multi-Material Reference Cropping:** Never globally average multi-material catalog photos (e.g., doors with frosted glass sidelights); isolate the target material region first.
- **Highlight Anchoring on Dark Organic Materials:** When adjusting dark wood via Curves, anchor upper splines linearly (`[90, 90]` / `[128, 128]`) so Blue does not bow upward into specular highlights.
- **Clean Mask Edges:** Assign anti-aliased boundary pixels to nearest material and apply color decontamination (anti-halo defringe) on `SkyMask` edges.

## Cross-Machine Continuity & Communication Style
- **Step-by-Step Guidance:** Guide the user clearly step by step rather than jumping ahead unannounced.
- **Model Recommendation Footer (Mandatory):** At the end of **every** response, include a short recommendation on which **Gemini model / reasoning tier** is best suited for the next step (e.g., *Gemini Pro (High)* for complex WebGL2 shaders, computer-vision workers, and architecture; *Gemini Pro (Medium) / Flash* for UI tweaks, styling, or routine DevOps tasks).
- **Deployment Target:** Production runs via Docker (`nginx:alpine`) on the user's Unraid server (`/mnt/user/MyApp/archviz-studio`, SMB `\\mattlab\MyApp\archviz-studio`) exposed through **Cloudflare Tunnel** to their private domain, with `/studio-assets` bind-mounted for live SMB asset updates.
- Before ending a session or switching machines (office PC <-> personal PC), update `PROGRESS.md` (and `docs/CONTEXT_HANDOFF.md` if major architectural decisions changed) and remind the user to `git push`.
