# Pipeline Shader GLSL (Single Source of Truth)

File: `src/engine/webgl/shaders.ts`. Satu program: vertex shader quad fullscreen + fragment shader komposit.

## Vertex shader
Quad 2 segitiga `[-1,1]²`; `v_uv = (x*0.5+0.5, 0.5 - y*0.5)` → UV dengan origin kiri-atas (sesuai orientasi gambar, sehingga `UNPACK_FLIP_Y` tidak diperlukan).

## Uniform
| Uniform | Fungsi |
| :--- | :--- |
| `u_baseTex`, `u_aoTex` | Tekstur Beauty (atau pass solo) & AO |
| `u_viewMode` | 0 = viewport interaktif, 1 = export full-frame (belum dipakai di JS) |
| `u_isSoloPass` | 1 = tampilkan pass mentah tanpa grading |
| `u_scale`, `u_offset` | Transformasi zoom/pan (UV kanvas → UV gambar) |
| `u_canvasSize`, `u_imageSize` | Ukuran dalam pixel device / pixel gambar (untuk loupe) |
| `u_hasAo`, `u_aoOpacity`, `u_shadowTintBlue` | AO multiply + tint dingin |
| `u_grounding`, `u_sunWash` | Gradien gelap bawah / terang hangat atas |
| `u_split`, `u_beforeAfter` | Split Before/After |
| `u_loupeActive`, `u_cursorUv`, `u_loupeRadius` | Loupe 1:1 (radius dalam pixel device = 110 × DPR) |

## `evaluatePixel(uv, applyGrading)`
1. Sampel base. Jika solo atau tanpa grading → kembalikan apa adanya ("Before").
2. **AO Multiply**: `occ = 1 - luma(AO)`; bobot tint `(1+0.18t, 1+0.06t, 1-0.15t)` → `graded *= clamp(1 - occ·opacity·tint)`.
   Efek: area tersumbat lebih gelap, dan dengan tint, channel R/G turun lebih banyak dari B → bayangan kebiruan ("cool sky").
3. **Grounding**: `smoothstep(0.6,1.0,uv.y) · grounding · 0.25` menggelapkan 40 % bagian bawah gambar.
4. **Sun Wash**: `smoothstep(0.5,0.0,uv.y) · sunWash · 0.12` menambahkan warna hangat `(1, .96, .88)` di bagian atas.
5. Clamp 0..1.

> Catatan: grounding & sun wash saat ini **gradien layar sederhana**, belum berbasis geometri/Depth/Sun Dial. Ini placeholder untuk Phase 2.

## `main()`
- `u_viewMode == 1` → langsung `evaluatePixel(v_uv, true)` (jalur export).
- `applyGrading = !(beforeAfter && v_uv.x < split)` → kiri garis = Before (mentah), kanan = After.
- **Loupe**: lingkaran radius `u_loupeRadius` (110 px CSS) di sekitar kursor; isinya menampilkan pixel gambar 1:1 di sekitar titik kursor, dengan cincin oranye/gelap. Berlaku juga untuk sisi Before/After.
- Pixel di luar gambar → abu gelap `(0.06,0.06,0.07)`.

## Hal yang perlu dijaga saat menambah fitur
- Semua grading baru (Curves LUT per material, sky, glass, shadow) harus masuk ke `evaluatePixel()` agar viewport dan export tetap identik.
- Export 8K nanti: render ke framebuffer berukuran gambar dengan `u_viewMode = 1`, lalu `readPixels`/`toBlob`. Perhatikan `MAX_TEXTURE_SIZE`/`MAX_RENDERBUFFER_SIZE` dan mungkin perlu render ber-tile.
- Grading dilakukan di ruang sRGB 8-bit (tekstur `RGBA/UNSIGNED_BYTE`), sama seperti Curves Photoshop — konsisten dengan SOP.
