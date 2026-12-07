# Tech Debt & Temuan

Hasil review kode Phase 1A (7 Des 2026). Item yang sudah ditangani ditandai ✅.

## A. Bug / perilaku
- ✅ `onWheel` React bersifat passive sehingga `preventDefault` tidak berfungsi → sekarang listener native `{ passive: false }`.
- ✅ Statement mati `displayWidth;` dihapus.
- ✅ File gagal decode dibuang tanpa pemberitahuan → sekarang `decodePassFiles` mengembalikan `errors` dan ditampilkan sebagai toast.
- ✅ Tidak ada cek `MAX_TEXTURE_SIZE` → `exceedsTextureLimit()`, pass yang terlalu besar tidak di-upload, dan muncul peringatan di slot serta viewport.
- ✅ WebGL context loss tidak ditangani → `webglcontextlost/restored` dengan rebuild otomatis (`glEpoch`).
- ✅ Radius loupe tidak memperhitungkan DPR → uniform `u_loupeRadius = 110 × devicePixelRatio`.
- ⏳ Ketebalan cincin loupe (2–3 px) masih dalam pixel device; di HiDPI cincinnya terlihat tipis (kosmetik).

## B. Performa & memori
- ✅ Decode dua kali di main thread → satu kali via `createImageBitmap`.
- ✅ Render per `mousemove` → koalesensi rAF (`requestRender`).
- ✅ `getUniformLocation` dipanggil setiap frame → di-cache saat inisialisasi.
- ✅ Store tanpa selector → `useShallow` di App, PassesPanel, dan Viewport.
- ⏳ `ImageBitmap` tetap disimpan di memori CPU selama pass dimuat (≈177 MB per 8K). Ini dibutuhkan untuk re-upload dan analisa Worker (M1). Evaluasi ulang bila memori menjadi masalah.
- ⏳ Mipmap untuk semua pass (+33 % VRAM). Pertimbangkan tanpa mipmap untuk pass bantu (M0 panel performa).
- ⏳ Upload `texImage2D` 8K bersifat sinkron (jeda singkat saat load).

## C. Kebenaran warna
- ✅ Decode tanpa konversi ICC (`RAW_BITMAP_OPTIONS`) + `UNPACK_COLORSPACE_CONVERSION_WEBGL = NONE`.
- ⏳ Analisa MaterialID wajib memakai pixel mentah di Worker, bukan tekstur viewport (M1).
- ⏳ Grounding/Sun Wash masih gradien layar sederhana; diganti di M6.

## D. Kebersihan repo
- ✅ `temp.txt` dihapus; `beautyUrl` redundan dihapus dari store.
- ✅ `.dockerignore` mengecualikan `studio-assets`, `context`, `.claude`.
- ⏳ Belum ada ESLint/Prettier dan CI (M0).
- ⏳ Pekerjaan Phase 1A + M0 belum di-commit.
