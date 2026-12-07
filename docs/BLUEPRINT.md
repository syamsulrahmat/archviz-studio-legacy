# Blueprint Aplikasi Web: ArchViz Studio (100% Browser-Native)

**Repository:** `https://github.com/syamsulrahmat/archviz-studio`  
**Stack:** React + TypeScript + Vite + Tailwind CSS + WebGL2 (GLSL) + Web Workers + Zustand + Vitest

---

## 1. Arsitektur 100% Browser-Native

- **Zero Upload Delay:** File render 8K (`7680×5760`) dan passes D5 (`MaterialID`, `SkyMask`, `AO`, `Transparent`, opsional `Normal` & `Z-Depth`) dibuka langsung oleh browser ke VRAM GPU lokal (`WebGL2`).
- **Single Source of Truth (GLSL):** Viewport interaktif 60 FPS dan export penuh 8K memakai pipeline shader GLSL yang identik.
- **Web Workers:** Parsing `MaterialID`, deteksi bidang terang (*sunlit face*), morphological erosion, dan sampling swatch berjalan di background thread (`< 150 ms`).
- **Office LAN Ready:** Dikembangkan lokal (`npm run dev`), dan hasil `npm run build` berupa web statis yang dapat langsung diakses seluruh tim kantor lewat Chrome/Edge.

---

## 2. Roadmap Bertahap

| Fase | Fokus | Deliverable Utama |
| :--- | :--- | :--- |
| **Fase 0: Fondasi Repo** | Repo setup, GitHub, `AGENTS.md`, `.agents/skills/`, `PROGRESS.md`, Vite + React + TS + Tailwind + WebGL2 skeleton | Lingkungan kerja siap & sinkron lintas PC via GitHub |
| **Fase 1: 8K WebGL2 Viewport + Color Match** | Load render 8K + passes, pan/zoom 60 FPS, Before/After split, MaterialID & Face Detection Worker, Auto Color Match Curves + Highlight Anchor + Hue/Sat, Export 8K | Pengganti kalibrasi warna manual dengan akurasi benchmark Joyhome A-A3 |
| **Fase 2: Sky, Glass & Shadow Engine** | Sky replacement + anti-halo defringe, Window reflection studio (Fresnel + sky reflection), Global Sun Dial, AO, Grounding & Directional Cast Shadow | Look studio lengkap langsung di browser |
| **Fase 3: Asset Placer + Auto Shadow Fall-Off** | Panel Studio Library (Plantation/Entourage), drag-and-drop, proyeksi cast shadow mengikuti Global Sun Dial + contact shadow + progressive penumbra blur + Match Lighting | Pengganti penuh workflow compositing manual |
| **Fase 4: Preset & Office LAN Sharing** | Simpan/load resep `.avz` JSON, batch apply lintas view (A/B/C), build produksi kantor | Siap dipakai produksi oleh seluruh tim |
