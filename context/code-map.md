# Code Map

## Repository tree (excluding `node_modules/`, `dist/`)
```
archviz-studio/
├── CLAUDE.md                     # Rules for Claude (auto-loaded)
├── PROGRESS.md                   # Status & next steps
├── README.md
├── .claude/skills/archviz-color-match/SKILL.md   # Color SOP + Joyhome A-A3 benchmark
├── docs/
│   ├── ROADMAP.md                # Product goals, milestones M0–M8, DoD, risks
│   └── DEPLOY_UNRAID_CLOUDFLARE.md
├── context/                      # Deep technical reference (this folder)
├── Dockerfile / docker-compose.yml / nginx.conf / .dockerignore
├── index.html / package.json / tsconfig.json / vite.config.ts
├── public/studio-assets/manifest.json   # Asset catalog (dev)
├── studio-assets/                       # Live SMB library, git-ignored, bind-mounted in prod
└── src/
    ├── main.tsx                  # React entry (StrictMode)
    ├── App.tsx                   # Header, 3-panel layout, error toast, inspector
    ├── index.css
    ├── components/
    │   ├── PassesPanel.tsx       # "Passes" tab: batch drop + 7 pass slots
    │   └── WebGLViewport.tsx     # WebGL2 canvas, textures, interaction
    ├── engine/
    │   ├── passes.ts             # Pass types, suffix detection, raw decode, guards
    │   ├── math/curves.ts        # Monotone cubic Curves LUT + color-match curves
    │   └── webgl/shaders.ts      # Composite GLSL + compile/link
    ├── store/useStudioStore.ts   # Zustand store
    └── tests/                    # Vitest: curves.test.ts, passes.test.ts
```

## `src/App.tsx`
- Header: project name + resolution, pass count, `WebGL2 Max`, pixel scale, Before/After, Export 8K (disabled until M3).
- Left tabs: `Passes` → `<PassesPanel/>`; `Materials` & `Assets` placeholders (M1/M7).
- Right inspector: Sun Dial (state only, not wired to shader yet — M6), AO Multiply + Cool Sky Tint, Grounding/Sun Wash, Split Divider.
- Error toast bound to `loadErrors`.

## `src/components/PassesPanel.tsx`
Batch drop zone and per-slot load/replace/solo/unload. Slot drop forces the pass type. Flags resolution mismatch and GPU texture-limit overflow.

## `src/components/WebGLViewport.tsx`
- **GPU resources** (`gpuRef`): context, program, cached uniform locations. Rebuilt when `glEpoch` changes (context restored).
- **Texture cache** keyed by `PassType`, validated by `LoadedPass.id`. Only `beauty`, `ao`, and the active pass stay resident. Upload straight from `ImageBitmap`; passes over `MAX_TEXTURE_SIZE` are skipped and a warning is shown.
- **Rendering:** `drawFrame()` reads `frameStateRef` (refreshed every React render) and is scheduled via `requestRender()` (rAF-coalesced). It also keeps `pixelScale` in the store up to date.
- **Interaction:** native non-passive wheel listener (cursor-centered zoom), drag pan (ref), draggable split line, loupe, file drop anywhere.
- **View commands:** `viewCommand {type, seq}` from the store triggers Fit / 1:1.

## `src/engine/passes.ts`
- `PassType`, `PASS_ORDER`, `PASS_DEFINITIONS`.
- `LoadedPass { id, type, name, bitmap, width, height }` — the store owns `bitmap` and closes it on replace/remove.
- `RAW_BITMAP_OPTIONS` = `{ colorSpaceConversion: 'none', premultiplyAlpha: 'none' }`.
- `detectPassType()` / `deriveProjectName()` — suffix regexes anchored at the end of the stem (no false matches on `Transportation_Hub`, `Normal_House_Front`).
- `decodePassFiles()` → `{ passes, errors }`; `hasDimensionMismatch()`, `exceedsTextureLimit()`, `isSupportedImageFile()`.

## `src/engine/math/curves.ts`
- `buildCurveLUT(points)` — 256-entry LUT, Fritsch–Carlson monotone cubic; identity segments forced linear (supports highlight anchors).
- `buildColorMatchCurves(sampled, target, {darkOrganicAnchor})` — auto-anchors when all sampled channels < 90. Not wired to UI yet (M2).

## `src/store/useStudioStore.ts`
State: view (zoom, pixelScale, split, loupe, previewMode, viewCommand), GPU info, image dimensions, `passes`, `loadErrors`, `sun`, `shadows`.
Actions: `loadFiles` (decode + upsert + errors), `upsertPasses` (auto-solo until Beauty arrives, auto-Fit), `removePass`, `pushLoadErrors` / `dismissLoadErrors`, setters.

## Tests
`curves.test.ts` (Joyhome facade, balcony, dark-wood anchor) and `passes.test.ts` (suffix detection, names, mismatch, file validation, texture limit). 10 tests.
