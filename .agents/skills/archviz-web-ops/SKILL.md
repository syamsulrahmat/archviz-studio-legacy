---
name: archviz-web-ops
description: >-
  Development, testing, build, and office LAN hosting runbook for the ArchViz Studio browser-native WebGL2 app.
  Use when installing dependencies, running the local dev server, running unit/math tests, or building for office LAN deployment.
---

# ArchViz Studio Web App Operations

## 1. Fresh Machine Setup (Office PC or Personal PC)
Prerequisites: **Git** and **Node.js LTS** (`node -v`, `npm -v`).

```powershell
git clone https://github.com/syamsulrahmat/archviz-studio.git
cd archviz-studio
npm install
```

## 2. Local Development & Office LAN Preview
- **Local only:**
  ```powershell
  npm run dev
  ```
- **Share across Office LAN (accessible from other PCs on the same network):**
  ```powershell
  npm run dev -- --host
  ```

## 3. Verification & Automated Tests
Always run typecheck, unit tests, and production build before committing:
```powershell
npm run typecheck
npm run test
npm run build
```

## 4. Studio Asset Library Structure
Static studio assets served directly by Vite / office static server live under `public/studio-assets/`:
- `public/studio-assets/skies/` — Studio sky backdrops
- `public/studio-assets/plantation/` — Cutout trees & bushes (PNG/WebP with alpha)
- `public/studio-assets/entourage/` — People & vehicles (PNG/WebP with alpha)
- `public/studio-assets/manifest.json` — Asset catalog metadata
