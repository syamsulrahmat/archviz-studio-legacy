---
name: archviz-color-match
description: Validated SOP and numeric benchmarks for isolating facade materials from D5 Render passes (MaterialID, SkyMask, AO, Transparent, Normal, Depth) and calibrating them to client swatches. Use when implementing or changing sunlit-face detection, MaterialID segmentation, swatch sampling/cropping, Curves/LUT color matching, Tier-2 HSL compensation, sky defringe, or when writing tests against the Joyhome A-A3 benchmark.
---

# Facade Isolation & Swatch Color Matching SOP

These rules were validated by hand in Photoshop on Joyhome 八千代町第7期 A-A3 (`7680×5760`) before the web app existed. Code must reproduce them; tests should assert them.

## 1. Sampling rules

1. **Sunlit face only.** Never average a whole multi-planar material mask (front wall + side return + alcove). Shaded returns read `RGB ~100–120` or cool blue `160–175` and drag the midtone down → olive/dark casts or highlight blowout after Curves.
2. **Erode the sunlit mask** (morphological erosion) so cast shadows from eaves, gutters and window sills never enter the sample.
3. **Normal pass available →** cluster planes by normal vector `(Nx, Ny, Nz)` instead of luminance alone.
4. **Multi-material catalog photos** (e.g. door `ジエスタ2 M17`: frosted glass `~117` + dark wood `~58`) must be cropped to the target material (`swatchRegion`) before averaging. Never average a whole catalog photo.
5. **Solid masks.** Material masks are binary (alpha 255), never feathered. Anti-aliased boundary pixels in MaterialID are snapped to the nearest canonical MaterialID color → no 1 px seams/halos.
6. **SkyMask edges** get color decontamination (anti-halo defringe).
7. Sample from **raw decoded pixels** (no mipmaps, no ICC conversion), never from the filtered viewport texture.

## 2. Recoloring math

### Tier 1 — 3-channel monotone Curves
Implemented in `src/engine/math/curves.ts` (`buildCurveLUT`, `buildColorMatchCurves`). Per channel: `[0,0] → (sunlit, swatch) → [255,255]`, Fritsch–Carlson monotone cubic, 256-entry LUT.

- **High-key off-white siding:** when sunlit R > 235 and hotter than the swatch, pull R down (`238→233`), hold G, lift B slightly (`+3`) to remove warm peach glare without clipping.
- **Highlight anchor for dark organic materials** (all sampled channels < 90, e.g. dark wood): insert linear anchors `[128,128]` on R/G and `[90,90]` on B. Without them, lifting dark Blue (`29→34`) bows the spline into the highlights and adds bluish haze to varnish sheen. Anchor is only added when it sits > 12 above the sample point.

### Tier 2 — HSL compensation
For materials that look flat after Curves (e.g. warm wood eaves): clipped Vibrance/Saturation `+15..+20` and Lightness `+4..+8` in HSL, without altering the RGB curves.

## 3. Benchmark — Joyhome A-A3

Read-only reference: `H-1027_八千代町第7期A.psd`. Never modify studio PSD/PSB files.

| Element | MaterialID | Swatch file | Target swatch RGB | Validated output RGB | Notes |
| :--- | :---: | :--- | :---: | :---: | :--- |
| Main facade siding | `#ff9999` | `ELS021PY.jpg` | 233.1, 231.4, 230.1 | 232.6, 231.5, 229.5 | R `238→233`, G hold `231`, B `227→230` |
| Balcony accent stone | `#ff66cc` | `EJM505Y.jpg` | 144.5, 143.2, 130.0 | 144.5, 142.0, 129.5 | Front sunlit face only (`X > 2640`) |
| Ceiling eaves soffit | `#ff9933` | `Beige.jpg` | 160.9, 107.9, 76.9 | H 22.4°, S 47.2 % | Curves + Tier 2 Sat `+19`, L `+6` |
| Timber wall return | `#663300` | `EPC762FKT.jpg` | 156.0, 119.7, 85.9 | 156.0, 119.8, 86.4 | `135→156`, `104→120`, `74→86` |
| Porch entrance stairs | `#66cc33` | `IPF-300_VSP-SA1_TX.jpg` | 219.8, 214.5, 202.6 | 228.9, 221.5, 207.5 | Front sunlit treads only |
| Entrance door wood | `#cc33ff` | `ジエスタ2 M17` (wood crop) | 58.1, 41.0, 37.5 (ref 59, 40, 35) | 61.5, 41.6, 35.1 | Highlight-anchored |
| Door glass sidelight | `#9933ff` | studio reference | ref 106, 116, 132 | sky-reflection gradient | Raw render is flat grey 106, 98, 100 |
| Ambient occlusion | `A-A3✭_1_AO.png` | pass | Multiply @ 10 % | above facade | Optional cool sky shadow tint |

Acceptance target for automated matching: sunlit-face mean within **ΔE2000 ≤ 2.0** of the validated output (≤ 3.0 for Tier-2 materials).
