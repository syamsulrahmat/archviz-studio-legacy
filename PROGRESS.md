# ArchViz Studio — Progress Tracker

**Current Phase:** Phase 0 (Repository, Rules, Skills & Web App Foundation)  
**GitHub Remote:** `https://github.com/syamsulrahmat/archviz-studio`

---

## Completed Milestones
- [x] Validated studio color calibration methodology on Joyhome A-A3 (`7680×5760`) across all 6 exterior materials (see `.agents/skills/archviz-color-match/SKILL.md`).
- [x] Finalized 100% Browser-Native WebGL2 architecture (`docs/BLUEPRINT.md`, `docs/CONTEXT_HANDOFF.md`).
- [x] Established cross-machine continuity via GitHub + `AGENTS.md` + `.agents/skills/`.
- [x] Phase 0: Repository initialized, Node.js LTS installed, Vite + React + TypeScript + Tailwind + WebGL2 skeleton verified and pushed.
- [x] Phase 0+: Added Unraid Docker + Nginx + Cloudflare Tunnel deployment package (`Dockerfile`, `docker-compose.yml`, `nginx.conf`, `docs/DEPLOY_UNRAID_CLOUDFLARE.md`) and updated `AGENTS.md`.

## Next Up — Phase 1: 8K WebGL2 Viewport + Auto Color Match
- [ ] Drag-and-drop D5 Render pass loader (`Beauty`, `MaterialID`, `SkyMask`, `AO`, `Transparent`, optional `Normal`/`Depth`).
- [ ] Real-time 60 FPS WebGL2 canvas with smooth pan/zoom, 1:1 loupe, and Before/After split slider.
- [ ] Web Worker: `MaterialID` color extractor + Sunlit Face Detector (luminance clustering + morphological erosion).
- [ ] Interactive Color Match panel: swatch drop + multi-material swatch cropper + 3-channel Curves with automatic Highlight Anchor + Tier-2 Vibrance/Lightness.
- [ ] Full-resolution 8K GPU PNG/JPG export matching viewport output.

## Upcoming Phases
- [ ] **Phase 2:** Sky Replacement + Anti-Halo Defringe, Window Reflection Studio, Global Sun Dial, AO & Grounding/Cast Shadow Engine.
- [ ] **Phase 3:** Studio Asset Placer (Plantation, People, Cars) with automatic Contact Shadow + Progressive Penumbra Cast Shadow Fall-Off.
- [ ] **Phase 4:** Non-destructive `.avz` recipe save/load, cross-view batch apply, and office LAN production build.
