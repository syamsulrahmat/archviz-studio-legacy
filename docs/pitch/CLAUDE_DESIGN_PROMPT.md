# Prompt untuk Claude Design: Investor UI Preview

Tempel seluruh blok di bawah ke Claude Design. Salinan copy-nya ditulis dalam bahasa Inggris karena itu standar umum untuk investor. Kalau investor Anda lokal, tambahkan baris: *"Write all copy in Bahasa Indonesia."*

Ganti setiap `[PLACEHOLDER]` dengan angka asli sebelum presentasi. Jangan biarkan Claude Design mengarang angka pasar, jumlah pengguna, atau pendapatan.

---

```text
Design an investor-ready UI preview for "ArchViz Studio", a browser-based, GPU-accelerated post-production studio for 8K architectural renders. The audience is seed investors who are not architects. They should grasp in 30 seconds what the product does, why it matters, and that it is real.

## Product in one line
ArchViz Studio replaces hours of manual Photoshop grading on D5 Render exterior renders (7680×5760) with a WebGL2 studio that runs entirely on the artist's GPU in Chrome/Edge. It automatically matches every facade material to the client's catalog swatch and exports a pixel-identical 8K file. No pixels are ever uploaded to a server.

## Core workflow (show it visually)
1. Drop D5 render passes: Beauty, MaterialID, AO, SkyMask, Transparent/Glass, optional Normal and Z-Depth. Passes are auto-sorted by filename suffix.
2. Detect sunlit faces: each material is segmented from the MaterialID pass, and only planes in direct sun are sampled. Shadows from eaves and window sills are removed by morphological erosion.
3. Match the swatch: monotone RGB curves (with a highlight anchor for dark wood) plus HSL vibrance/lightness bring each material to the client swatch. Accuracy is reported as ΔE2000.
4. Export 8K: the same GLSL shader that drives the live viewport renders the final file, so the export is identical to the preview.
Later milestones: sky replacement with anti-halo edges, window reflection studio, global sun dial with cast shadows, drag-and-drop trees/people/cars with automatic contact shadows, and reusable ".avz" grading recipes applied across views A/B/C.

## Real data you may use (do not invent other numbers)
Calibration benchmark on project "Joyhome A-A3" (7680×5760), sunlit-face method vs finished studio master:
- Main facade siding: MaterialID #FF9999, swatch RGB 233/231/230, ΔE2000 0.55
- Balcony accent stone: #FF66CC, 145/143/130, ΔE 0.83
- Timber wall return: #663300, 156/120/86, ΔE 0.13
- Ceiling eaves soffit: #FF9933, 161/108/77, tuned in HSL (H 22.4°, S 47.2%)
- Porch entrance stairs: #66CC33, 220/215/203, ΔE 2.00
- Entrance door wood: #CC33FF, 58/41/38, ΔE 2.03 (highlight-anchored curves)
Product targets (label them as targets, not results): grading ≤ 15 min per view; ΔE2000 ≤ 2.0 per material; 60 fps 8K viewport; 8K export ≤ 3 s; viewport/export difference ≤ 1/255.
Status: 8K viewport with multi-pass loader, 1:1 loupe and before/after split is built. Auto color match, 8K export and recipes are next.
Use clearly marked placeholders for anything else: [MARKET SIZE], [PRICING], [ROUND SIZE], [USE OF FUNDS %], [TEAM], [CONTACT].

## Screens to design (one artboard each)
1. "Studio — Color Match workspace" (desktop app, 1440 wide). Top bar: logo, project "Joyhome A-A3 · 7680×5760", GPU status chip, zoom %, Before/After toggle, primary "Export 8K" button. Left panel: tabs Passes / Materials / Assets; a list of detected materials, each showing its MaterialID color chip, client swatch, name and a ΔE badge (green ≤ 2.0, amber above). Center: a large 8K viewport of a modern two-storey Japanese house facade, with a draggable before/after split (left raw D5 look, right matched), a circular 1:1 pixel loupe, a "sunlit face" overlay chip, and a floating Fit / 1:1 / Loupe toolbar. Right inspector: Color Match card (client swatch vs matched render side by side, with RGB values), RGB curves graph, Tier-2 HSL sliders, and a circular Global Sun Dial (azimuth/elevation). Make it interactive: clicking a material updates the inspector, and the Before/After toggle works.
2. "Passes loaded" state: the drop zone and 7 pass slots with status icons (loaded, size mismatch, exceeds GPU limit), solo-view eye button, and an error toast.
3. "Investor overview" (scrolling page, 1440 wide): hero headline, 4 fact tiles, The problem (3 cards), How it works (4 steps with icons), Proof (the benchmark table above with color swatches), Why we win (studio know-how in code, one shader for preview and export, private by design, recipes not rasters), Roadmap (Done / In progress / Next / Planned), The ask (placeholders for amount and use of funds, and a "Book a live demo" button).
4. Optional: one hero slide (1920×1080) that combines the before/after viewport with the headline, for the opening of the pitch.

## Visual direction
- Premium pro-tool aesthetic, comparable to high-end color-grading and 3D software: dark charcoal UI (#0B0B0D background, #141417 panels, #26262B hairline borders), one warm amber accent (#F5A524) for primary actions and highlights. Green #4ADE80 and amber #FBBF4C for ΔE pass/review, blue #60A5FA only in the curves graph.
- Type: Space Grotesk for headings, Inter for UI text, JetBrains Mono for numbers, RGB values and resolutions.
- Icons: one consistent custom stroke icon set (1.8–2 px stroke, rounded joins, 24 px grid), in the style of Lucide. Needed icons: layers (passes), palette (materials), tree (assets), sun / sunlit face, split view, loupe/magnifier, fit-to-screen, export/download, GPU chip, eye (solo pass), warning triangle, curves graph, compass/sun dial, recipe/file, cloud-off (no upload), shield (privacy). No emoji.
- The house illustration should feel architectural and photographic in palette: off-white siding, warm timber cladding, dark wood door, charcoal roof, glass with sky reflection, soft grounding shadow.
- Avoid generic AI-startup tropes: no purple gradients, no glowing blobs, no stock 3D shapes. Use real UI density like a professional tool.
- Accessibility: text contrast ≥ 4.5:1, touch targets ≥ 44 px, real buttons and labels, pages reflow at narrow widths.
```
