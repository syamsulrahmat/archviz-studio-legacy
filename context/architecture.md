# Arsitektur Teknis

## Stack
| Lapisan | Teknologi |
| :--- | :--- |
| UI | React 19 + TypeScript 5.7 (strict) + Tailwind CSS 4 + `lucide-react` (ikon) |
| State | Zustand 5 (satu store: `useStudioStore`) |
| Rendering | WebGL2 + GLSL ES 3.00 (satu program komposit) |
| Background compute (rencana M1) | Web Workers — belum ada di kode |
| Build / dev | Vite 6 (`@vitejs/plugin-react`, `@tailwindcss/vite`) |
| Test | Vitest 3 (unit test murni, tanpa DOM) |
| Hosting | Static SPA → Docker `nginx:1.27-alpine`, port host `8088` |

## Prinsip arsitektur (guardrail dari `CLAUDE.md`)
1. **100% browser-native** — tidak ada backend Python; semua analisa gambar, rendering, dan export di browser.
2. **Single Source of Truth GLSL** — viewport dan export 8K memakai shader yang sama (`u_viewMode` 0 = viewport, 1 = export).
3. **Non-destruktif** — hasil kerja disimpan sebagai resep `.avz` JSON, bukan raster raksasa di Git.
4. **Aset referensi read-only** — PSD/PSB final studio tidak boleh ditimpa.
5. Repo tidak boleh berada di folder cloud-sync; sinkronisasi lewat GitHub.

## Alur data saat ini (Phase 1A + M0)
```
File lokal (drag-drop / file picker)
   │
   ▼
store :: loadFiles()  →  engine/passes.ts :: decodePassFiles()
   - filter file gambar (MIME / ekstensi); file tak didukung → error
   - createImageBitmap(file, RAW_BITMAP_OPTIONS) → decode SEKALI, tanpa konversi ICC, tanpa upload jaringan
   - detectPassType(nama file) berdasarkan suffix (_MaterialID, _AO, _SkyMask, ...)
   - hasil: { passes, errors } → errors masuk loadErrors (toast)
   │
   ▼
store/useStudioStore.ts :: upsertPasses()
   - simpan LoadedPass {id, bitmap, ...} per PassType; bitmap lama di-close()
   - resolusi referensi = Beauty (atau pass pertama)
   - nama project diturunkan dari nama file
   - otomatis solo-preview bila Beauty belum ada; kirim viewCommand 'fit'
   │
   ▼
components/WebGLViewport.tsx
   - cache tekstur per PassType, divalidasi dengan pass.id (hanya beauty, ao, dan pass aktif)
   - texImage2D langsung dari ImageBitmap + mipmap; lewati pass > MAX_TEXTURE_SIZE (tampilkan peringatan)
   - requestRender() → satu drawFrame() per frame (rAF): set uniform (lokasi di-cache) → drawArrays
   - context loss → resource dibangun ulang otomatis saat restore
   │
   ▼
engine/webgl/shaders.ts :: COMPOSITE_FRAGMENT_SHADER
   - evaluatePixel(): AO multiply + cool tint → grounding gradient → sun wash
   - Before/After split, loupe 1:1, background di luar gambar
```

## Model koordinat viewport
- `zoom` = faktor relatif terhadap "fit" (0.05–64). Default 0.95.
- `computeViewportMetrics()` menghitung skala `sx, sy` dengan koreksi aspek, plus `oneToOneZoom` (zoom yang menghasilkan 1 pixel gambar = 1 pixel device) dan `pixelScale` (persentase tampilan).
- `pan` disimpan di ref (bukan state) dalam satuan UV kanvas, agar drag tidak memicu re-render React.
- Zoom berpusat di kursor: pan dihitung ulang sehingga UV gambar di bawah kursor tetap.

## Arsitektur target (belum dibangun)
- **Web Worker** untuk ekstraksi warna MaterialID, deteksi *sunlit face* (clustering luminance/normal + erosi morfologi), snapping edge anti-alias — target < 150 ms.
- **Offscreen framebuffer 8K** untuk export PNG/JPG dengan `u_viewMode = 1`.
- **LUT Curves** (256 entri/channel dari `engine/math/curves.ts`) dikirim ke shader sebagai tekstur per material.
- Panel Color Match, Sky, Glass, Asset Placer, dan penyimpanan resep `.avz`.
