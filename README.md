# ArchViz Studio

Browser-native, GPU-accelerated (WebGL2) post-production studio for 8K architectural visualization renders (D5 Render → Browser → Final 8K Export).

## Highlights
- **100% browser-native (zero backend):** 8K renders load straight into local GPU VRAM — nothing is uploaded.
- **WebGL2 viewport:** smooth pan/zoom, 1:1 loupe, Before/After split, one GLSL pipeline shared by preview and 8K export.
- **Studio color rules built in:** sunlit-face-only sampling, highlight-anchored Curves for dark wood, anti-halo sky replacement, window reflections, and asset placement with automatic cast-shadow fall-off (see roadmap).

## Quick Start
```bash
git clone https://github.com/syamsulrahmat/archviz-studio.git
cd archviz-studio
npm install
npm run dev            # add `-- --host` to open it from other PCs on the LAN
```

## Documentation
- [CLAUDE.md](./CLAUDE.md) — development rules & architecture guardrails
- [docs/ROADMAP.md](./docs/ROADMAP.md) — product goals, milestones, Definition of Done
- [PROGRESS.md](./PROGRESS.md) — current status & next steps
- [docs/DEPLOY_UNRAID_CLOUDFLARE.md](./docs/DEPLOY_UNRAID_CLOUDFLARE.md) — production deployment
- [context/](./context/) — architecture, code map, shader pipeline, tech debt, glossary
