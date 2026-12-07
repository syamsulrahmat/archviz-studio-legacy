---
name: archviz-color-match
description: >-
  Algorithmic standard operating procedure for isolating architectural facade materials from D5 Render passes
  (MaterialID, SkyMask, AO, Transparent, optional Normal/Depth) and calibrating colors to client swatches
  in ArchViz Studio's WebGL2 + Web Worker pipeline.
---

# ArchViz Facade Isolation & Swatch Color Matching SOP

This skill defines the validated mathematical rules and studio benchmarks for ArchViz Studio's automated color calibration engine.

---

## 1. Golden Rules of Color Sampling

### Rule 1: Pure Sunlit Face Only
- **NEVER** average an entire multi-planar material mask (e.g., front wall + side return + alcove shadow).
- Shaded returns read significantly darker (`RGB ~100–120` or cool blue `160–175`), dragging the sampled midtone down and causing Curves to introduce unnatural olive/dark casts or highlight blowout.
- **Eave & Sill Shadow Exclusion:** Apply morphological erosion to the sunlit cluster mask so cast shadows from roof eaves, gutters, and window sills never contaminate the sample box.
- **3D Upgrade:** When D5 exports a `Normal Pass`, cluster planar orientations directly from surface normal vectors $(N_x, N_y, N_z)$ instead of luminance alone.

### Rule 2: Multi-Material Product Images (Never Globally Average Catalog Photos)
- Client reference files may be multi-material catalog photos (e.g., `ジエスタ2 M17` entrance door containing both bright frosted glass `~117` and dark wood leaf `~58`).
- Always provide an interactive crop region (`swatchRegion`) and never globally average multi-material catalog photos.

### Rule 3: Solid Cutouts & Anti-Aliased Edge Assignment
- Material masks must be 100% solid (`Alpha = 255`, never soft 50% feathered masks).
- Boundary anti-aliased pixels in `MaterialID.png` (blended RGB edges) must be assigned to the nearest canonical MaterialID color so no 1px seams or halos appear.

---

## 2. Two-Tier Recoloring Math (GLSL Shader Specification)

### Tier 1: Chromatic Balance via 3-Channel Monotonic/Cubic Curves
Anchor endpoints at $[0, 0]$ and $[255, 255]$:
- **Red:** $(R_{\text{sunlit}}, R_{\text{swatch}})$
- **Green:** $(G_{\text{sunlit}}, G_{\text{swatch}})$
- **Blue:** $(B_{\text{sunlit}}, B_{\text{swatch}})$
- **High-Key Off-White Siding:** When sunlit raw Red is hotter than the swatch ($R > 235$), gently pull Red down (e.g., $238 \rightarrow 233$) while holding Green and lifting Blue slightly ($+3$) to remove warm peach glare without clipping.
- **Rule 4 — Highlight Anchoring on Dark Organic Materials:** Lifting a dark midtone on Blue (e.g., $29 \rightarrow 34$ on dark wood) bows a standard spline upward into highlights, adding bluish haze to varnish sheen. Automatically insert linear highlight anchors (`[90, 90]` on Blue, `[128, 128]` on Red/Green) for dark wood/organic materials.

### Tier 2: Vibrance & Lightness Compensation (HSL/HSV)
When materials look flat after curve mapping (e.g., warm wood eaves):
- Apply clipped Vibrance/Saturation (`+15` to `+20`) and Lightness (`+4` to `+8`) in HSL space without distorting RGB curves.

---

## 3. Studio Reference Benchmarks (Joyhome 八千代町第7期 A-A3)

Validated against client swatches and finished studio PSD (`H-1027_八千代町第7期A.psd`, read-only):

| Element | MaterialID Hex | Swatch File | Target Swatch RGB | Validated Output RGB | Notes |
| :--- | :---: | :--- | :---: | :---: | :--- |
| **Main Facade Siding** | `#ff9999` | `ELS021PY.jpg` | `[233.1, 231.4, 230.1]` | `[232.6, 231.5, 229.5]` | Pull R `238->233`, hold G `231`, lift B `227->230` |
| **Balcony Accent Stone** | `#ff66cc` | `EJM505Y.jpg` | `[144.5, 143.2, 130.0]` | `[144.5, 142.0, 129.5]` | Sample front sunlit face only (`X > 2640`) |
| **Ceiling Eaves Soffit** | `#ff9933` | `Beige.jpg` | `[160.9, 107.9, 76.9]` | `H 22.4°, S 47.2%` | Curves + Tier 2 Sat `+19`, Lightness `+6` |
| **Timber Wall Return** | `#663300` | `EPC762FKT.jpg` | `[156.0, 119.7, 85.9]` | `[156.0, 119.8, 86.4]` | Clean lift `135->156`, `104->120`, `74->86` |
| **Porch Entrance Stairs** | `#66cc33` | `IPF-300_VSP-SA1_TX.jpg` | `[219.8, 214.5, 202.6]` | `[228.9, 221.5, 207.5]` | Sample front sunlit treads only |
| **Entrance Door Wood** | `#cc33ff` | `ジエスタ2 M17` (wood crop) | `[58.1, 41.0, 37.5]` (Ref: `[59, 40, 35]`) | `[61.5, 41.6, 35.1]` | Highlight-anchored (`[90,90]` B, `[128,128]` R/G) |
| **Door Glass Sidelight** | `#9933ff` | Studio Reference | Ref: `[106, 116, 132]` | Sky reflection gradient | Raw render is flat grey `[106, 98, 100]` |
| **Ambient Occlusion** | `A-A3✭_1_AO.png` | Pass | `Multiply @ 10%` | Pinned above facade | Cool sky shadow tint optional |
