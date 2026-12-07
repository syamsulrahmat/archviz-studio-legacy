# ArchViz Studio

Browser-native, GPU-accelerated (WebGL2) post-production studio for 8K architectural visualization renders (D5 Render → Browser → Final 8K Export).

## Highlights
- **100% Browser-Native (Zero Backend):** Loads 8K renders directly into local GPU VRAM with zero upload latency.
- **60 FPS WebGL2 Viewport:** Smooth pan/zoom, Before/After split view, and identical GLSL math between live preview and 8K export.
- **Built-in Studio Rules:** Sunlit-face-only sampling, highlight-anchored Curves for dark wood, anti-halo sky replacement, window reflections, and drag-and-drop plantation assets with automatic directional cast shadow fall-off.

## Quick Start
```powershell
git clone https://github.com/syamsulrahmat/archviz-studio.git
cd archviz-studio
npm install
npm run dev
```

To test on your office LAN from another computer:
```powershell
npm run dev -- --host
```

## Project Documentation
- [AGENTS.md](./AGENTS.md) — Workspace rules & architectural guardrails
- [PROGRESS.md](./PROGRESS.md) — Current progress & roadmap
- [docs/BLUEPRINT.md](./docs/BLUEPRINT.md) — Technical architecture
- [docs/CONTEXT_HANDOFF.md](./docs/CONTEXT_HANDOFF.md) — Cross-machine context handoff
