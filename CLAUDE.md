# ArchViz Studio

Browser-native WebGL2 post-production studio for 8K (`7680×5760`) D5 Render architectural renders. It replaces manual Photoshop grading: multi-pass loading, sunlit-face color matching to client swatches, sky/glass/shadow work, asset placement, and 8K export. All of it runs on the user's local GPU, with no backend.

- Plan and milestones: `docs/ROADMAP.md`. Current state and next task: `PROGRESS.md`.
- Deep reference: `context/architecture.md`, `context/code-map.md`, `context/shader-pipeline.md`, `context/tech-debt.md`, `context/glossary.md`.
- Color-matching SOP and Joyhome A-A3 benchmark numbers: skill `archviz-color-match` (`.claude/skills/`).
- Deployment (Unraid Docker + Cloudflare Tunnel): `docs/DEPLOY_UNRAID_CLOUDFLARE.md`.

## Commands

```bash
npm run dev          # Vite on :5173 (add `-- --host` for LAN)
npm run typecheck    # tsc --noEmit, strict
npm run test         # vitest run
npm run build        # tsc -b && vite build -> dist/
```
Run typecheck, test and build before saying work is done. Node and npm are installed on the Unraid host; Python is not.

## Architecture guardrails

- **Browser only.** TypeScript + WebGL2 (GLSL ES 3.00) + Web Workers. No Python or other backend, and no desktop-only dependencies, unless the user approves it explicitly.
- **One shader pipeline.** Viewport and 8K export use the same fragment shader (`u_viewMode` 0 or 1). All grading goes into `evaluatePixel()` in `src/engine/webgl/shaders.ts`, never into a separate export-only path.
- **Raw pixels.** Decode with `createImageBitmap(file, RAW_BITMAP_OPTIONS)` (no ICC conversion, no premultiply). Pixel analysis reads raw bitmap data in a Worker, never the mipmapped viewport texture.
- **VRAM budget.** One 8K RGBA8 texture is about 177 MB (about 236 MB with mipmaps). Keep only the textures in use. Check `MAX_TEXTURE_SIZE`, and handle context loss.
- **State.** One Zustand store (`src/store/useStudioStore.ts`). Components subscribe through `useShallow` selectors. Per-frame data (pan, cursor) lives in refs. Redraws go through the rAF-coalesced `requestRender()`.
- **Non-destructive.** Edits persist as versioned `.avz` JSON recipes, never as raster duplicates in Git.
- **LAN over plain HTTP** is a deployment target, so do not rely on secure-context-only APIs (`crypto.randomUUID`, etc.) without a fallback.

## Color and segmentation invariants (summary; details in the skill)

- Sample only unobstructed, sun-facing planes. Erode masks to exclude eave and sill shadows. Never average a whole multi-planar mask.
- Crop multi-material catalog swatches to the target material before averaging.
- For dark organic materials, anchor Curves linearly at `[128,128]` on R/G and `[90,90]` on B.
- Masks are solid. Snap anti-aliased MaterialID edge pixels to the nearest canonical color. Defringe SkyMask edges.

## Assets and data

- Never modify finished studio PSD/PSB files (e.g. `04 render/final/*.psd`). They are read-only benchmarks.
- Never commit 8K rasters or client renders. `studio-assets/` (the live SMB library) is git-ignored and bind-mounted into the container.
- Keep the repo out of cloud-synced folders (Nextcloud or OneDrive corrupted it before). Sync through GitHub: `https://github.com/syamsulrahmat/archviz-studio`.

## Working with the user

- Reply in Bahasa Indonesia. Code, comments and commit messages are in English.
- Guide step by step. State what you are about to do before you do it, and don't skip ahead to later milestones.
- Work on `feature/*` branches and merge to `main` through a PR. Use Conventional Commit messages (`feat:`, `fix:`, `chore:`, `docs:`).
- At the end of a session, or before the user switches machines (office PC or personal PC), update `PROGRESS.md` and remind the user to `git push`.
