# ArchViz Studio — Roadmap Pengembangan

Diperbarui 7 Desember 2026. Status harian ada di [`PROGRESS.md`](../PROGRESS.md).

---

## 1. Tujuan produk

ArchViz Studio menggantikan proses *post-production* manual di Photoshop untuk render eksterior D5 8K. Studionya dibuka langsung di browser kantor: tidak perlu instalasi, dan file render tidak pernah keluar dari PC pembuatnya.

### Target terukur (definisi "berhasil")

| Metrik | Target | Cara ukur |
| :--- | :--- | :--- |
| Waktu grading 1 view (warna 6–8 material, AO, langit, kaca) | **≤ 15 menit** (saat ini beberapa jam di Photoshop) | Uji pada proyek nyata, dicatat per view |
| Akurasi warna material (sunlit face vs output tervalidasi) | **ΔE2000 ≤ 2.0** (≤ 3.0 untuk material Tier-2) | Test otomatis terhadap benchmark Joyhome A-A3 |
| Paritas viewport vs export | Selisih maks **≤ 1/255** per channel | Golden-image test |
| Viewport interaktif 8K | **≥ 60 FPS** pan/zoom di GPU kantor | Panel performa (frame time) |
| Export 8K PNG | **≤ 3 detik** | Diukur di aplikasi |
| Analisa MaterialID + sunlit (Worker) | **≤ 1 detik** untuk 8K, UI tidak membeku | Diukur di Worker |
| Penerapan ulang resep ke view lain | **≤ 1 menit** | Uji alur A → B/C |

### Batasan teknis tetap
Semua berjalan di browser (WebGL2 + Workers) dengan satu shader untuk viewport dan export. Data pixel tidak dikonversi warna, edit disimpan sebagai resep, dan file klien tidak di-upload. Detail lengkap ada di [`CLAUDE.md`](../CLAUDE.md).

### Baseline perangkat
- Chrome atau Edge versi terbaru (desktop).
- GPU dengan `MAX_TEXTURE_SIZE ≥ 8192` (direkomendasikan 16384) dan VRAM **≥ 4 GB**.
- Aplikasi memperingatkan pengguna bila GPU tidak memenuhi syarat (sudah ada sejak M0).

---

## 2. Perubahan dari roadmap lama, dan alasannya

1. **Resep `.avz` dimajukan ke M4**, dulu di fase terakhir. Tanpa simpan/load, tim tidak bisa memakai aplikasi untuk pekerjaan nyata, dan setiap fitur baru (langit, aset) butuh skema data yang sama sejak awal.
2. **Fondasi kualitas (M0) diperlakukan sebagai milestone tersendiri.** Isinya CI, golden-image test, dan fixture benchmark, supaya akurasi warna dan paritas export bisa dibuktikan, bukan hanya dikira-kira.
3. **Data segmentasi memakai *material index map***, yaitu 1 byte per pixel berisi indeks material, disimpan sebagai tekstur `R8UI`. Grading per material jadi cukup satu lookup di shader, berapa pun jumlah materialnya.
4. **Undo/redo dan perbandingan ΔE** masuk ke M2. Tool profesional tidak bisa dipakai produksi tanpa keduanya.

---

## 3. Milestone

Setiap milestone selesai lewat 1 PR ke `main` (bisa dipecah menjadi beberapa PR kecil). Semua tugas mengikuti *Definition of Done* di bagian 4.

### M0 — Hardening & fondasi kualitas  ·  *sedang berjalan*
**Selesai (7 Des 2026):**
- [x] Decode sekali via `createImageBitmap` tanpa konversi ICC (fondasi akurasi warna).
- [x] Render dikoalesensi lewat `requestAnimationFrame`, lokasi uniform di-cache, store memakai selector `useShallow`.
- [x] Wheel zoom non-passive; penanganan *WebGL context loss/restore*.
- [x] Validasi `MAX_TEXTURE_SIZE`, toast untuk error load, radius loupe benar di layar HiDPI.
- [x] Migrasi dokumentasi agent ke `CLAUDE.md` dan `.claude/skills/`.

**Sisa:**
- [ ] ESLint (`typescript-eslint`, `react-hooks`) + Prettier, plus script `npm run lint`.
- [ ] GitHub Actions: typecheck, lint, test, dan build di setiap PR.
- [ ] Fixture uji: gambar sintetis kecil (MaterialID, AO, beauty) di `src/tests/fixtures/`. Fixture benchmark Joyhome berupa crop yang diperkecil disimpan **di luar Git** (folder privat Unraid), dan path-nya diatur lewat env.
- [ ] Panel performa ringan (frame time, VRAM terpakai) untuk mengukur target 60 FPS.
- [ ] Commit pekerjaan Phase 1A + M0 ke branch `feature/phase1-color-match`, lalu buka PR ke `main`.

### M1 — Segmentasi material & deteksi sunlit face (Phase 1B)
**Tujuan:** aplikasi otomatis mengenali setiap material dan bidang mana yang kena matahari langsung.
- [ ] **Infrastruktur Worker:** `src/workers/analysis.worker.ts` dengan protokol pesan bertipe. Bitmap di-*clone* lalu di-*transfer* agar tidak disalin ulang, dan pixel dibaca lewat `OffscreenCanvas`.
- [ ] **Ekstraksi palet MaterialID:** histogram warna, lalu warna kanonik dipilih berdasarkan ambang luas area.
- [ ] **Snapping tepi anti-alias:** setiap pixel diisi warna kanonik terdekat, hasilnya *index map* `Uint8Array` dengan maksimal 255 material.
- [ ] **Upload index map** sebagai tekstur `R8UI`, plus mode solo "Material Index" dengan warna acak per indeks.
- [ ] **Deteksi sunlit per material:**
  - Pisahkan *connected components* dari mask material.
  - Clustering luminance (k-means k = 2–3), atau clustering vektor normal bila pass Normal tersedia.
  - Pilih cluster paling terang yang luasnya cukup.
  - Lakukan erosi morfologis dengan radius ≈ 0,1 % lebar gambar.
- [ ] **Statistik robust:** median / *trimmed mean*, ditambah jumlah pixel dan skor keyakinan.
- [ ] **Material picker:** klik di kanvas untuk memilih material. Tab Materials menampilkan daftar material (swatch warna ID, luas, sampel sunlit), dan overlay mask sunlit tampil di viewport.
- [ ] **Test:** gambar sintetis (dua bidang dengan luminance berbeda, garis bayangan lisplang, tepi anti-alias).

**Kriteria selesai:** pada render Joyhome, sampel sunlit untuk 6 material berada dalam ±3 RGB dari angka di skill; analisa 8K selesai ≤ 1 detik.

### M2 — Color Match engine (Phase 1C)
**Tujuan:** memilih swatch, lalu warna material langsung cocok, dengan hasil yang bisa diukur.
- [ ] **Swatch:** drop gambar swatch ke material, cropper untuk foto katalog multi-material (`swatchRegion`), lalu hitung trimmed mean.
- [ ] **Curves:** `buildColorMatchCurves()` (sudah ada) diterapkan, termasuk aturan siding high-key dari SOP.
- [ ] **LUT di GPU:** tekstur `256 × N` RGBA8. Shader membaca index map, lalu menerapkan LUT material itu.
- [ ] **Tier-2:** Vibrance/Saturation dan Lightness per material di shader (HSL).
- [ ] **Editor Curves manual** untuk menyesuaikan titik kurva (override otomatis).
- [ ] **Panel akurasi:** ΔE2000 sebelum/sesudah per material, dengan indikator hijau/kuning/merah.
- [ ] **Undo/redo:** *command stack* di store, ditambah shortcut keyboard.
- [ ] **Test benchmark** untuk 6 material Joyhome dengan ΔE ≤ target.

**Kriteria selesai:** grading warna 6 material Joyhome bisa selesai ≤ 5 menit dan semua lolos target ΔE.

### M3 — Export 8K (Phase 1D)
- [ ] Render ke framebuffer seukuran gambar dengan `u_viewMode = 1`. Bila melebihi `MAX_RENDERBUFFER_SIZE` atau `MAX_VIEWPORT_DIMS`, render per tile.
- [ ] Encode PNG/JPG (`OffscreenCanvas.convertToBlob`) di Worker, dengan progress bar.
- [ ] Nama file otomatis `<project>_graded_<tanggal>.png`, disimpan lewat File System Access API dengan fallback download.
- [ ] **Golden-image test (paritas):** Playwright + Chromium dengan SwiftShader membandingkan export dengan referensi, toleransi ≤ 1/255.

### M4 — Resep `.avz` & alur kerja produksi
- [ ] Skema JSON berversi divalidasi dengan `zod`. Isinya: daftar pass (nama file + hash), material → swatch / curves / tier-2, shadow, sun, serta field untuk langit dan aset di masa depan.
- [ ] Save/Load (File System Access API), autosave ke IndexedDB, dan peringatan bila ada perubahan yang belum disimpan.
- [ ] **Apply ke view lain:** material dicocokkan berdasarkan warna MaterialID; material yang tidak ditemukan ditampilkan dalam laporan.
- [ ] Migrasi skema antar versi, dengan test.

### M5 — Langit & kaca (Phase 2a)
- [ ] Sky replacement dari Studio Asset Library (`manifest.json`). Pengaturan: posisi, skala, eksposur, dan *horizon match*.
- [ ] Anti-halo defringe di tepi SkyMask (dekontaminasi warna dan *edge erode/feather* terkontrol).
- [ ] Window Reflection Studio: refleksi langit di area Transparent dengan Fresnel falloff, ditambah kontrol tint dan visibilitas interior.

### M6 — Cahaya & bayangan (Phase 2b)
- [ ] Global Sun Dial yang benar-benar menggerakkan shading (memakai pass Normal/Depth bila tersedia).
- [ ] Grounding shadow dan sun wash berbasis Depth/geometri, menggantikan gradien layar sementara.
- [ ] Cast shadow kustom / gobo.

### M7 — Studio Asset Placer (Phase 3)
- [ ] Library tanaman dan entourage dari `studio-assets/manifest.json` (thumbnail, kategori, pencarian).
- [ ] Penempatan aset sebagai *layer* (posisi, skala, flip, urutan) yang tersimpan di resep.
- [ ] Bayangan otomatis mengikuti Sun Dial: contact shadow di titik kontak, bayangan makin kabur seiring jarak (penumbra fall-off), ditambah *Match Scene Lighting*.
- [ ] Oklusi per kedalaman bila pass Depth tersedia.

### M8 — Rilis tim & operasional
- [ ] Image Docker dibuild di CI dan diberi tag versi (`vX.Y.Z`), lalu deploy di Unraid dengan `docker compose pull`.
- [ ] Cloudflare Access aktif, dengan halaman "About" berisi versi dan changelog.
- [ ] Panduan pengguna singkat untuk tim studio (Bahasa Indonesia) dan sesi uji coba dengan 2–3 editor.

---

## 4. Definition of Done (setiap tugas)
1. `npm run typecheck`, `npm run lint`, `npm run test`, dan `npm run build` lulus.
2. Ada unit test untuk setiap logika murni (matematika warna, segmentasi, skema resep).
3. Grading baru hanya ditambahkan di `evaluatePixel()` (tidak ada jalur export terpisah).
4. Tidak ada regresi performa: frame time viewport 8K tetap ≤ 16,7 ms.
5. `PROGRESS.md` diperbarui; keputusan arsitektur penting dicatat di `context/architecture.md`.

## 5. Risiko utama & mitigasi

| Risiko | Dampak | Mitigasi |
| :--- | :--- | :--- |
| VRAM GPU kantor kecil | Crash atau context loss pada 8K | Hanya simpan tekstur yang dipakai, sediakan opsi tanpa mipmap untuk pass bantu, tampilkan VRAM di panel performa, dan pulihkan otomatis saat context loss |
| Banding 8-bit saat grading berlapis | Gradasi langit/dinding pecah | Semua grading dihitung dalam satu pass shader (tanpa hasil antara 8-bit), lalu evaluasi kebutuhan float untuk Phase 2 |
| Konversi profil warna oleh browser atau monitor | Warna di layar berbeda dari export | Decode raw tanpa konversi (sudah); dokumentasikan agar monitor kerja di-set ke sRGB |
| MaterialID D5 tidak konsisten antar view | Resep gagal diterapkan ke view lain | Cocokkan berdasarkan warna dengan toleransi; material yang tidak cocok dilaporkan dan dipetakan manual |
| Kerahasiaan data klien | Kebocoran render | File diproses lokal tanpa upload, Cloudflare Access aktif, dan raster tidak di-commit |
| Decode 8K memakan waktu | Jeda saat load | Decode paralel via `createImageBitmap`, indikator progres, dan pindahkan ke Worker bila perlu |

## 6. Urutan kerja berikutnya
1. **Sekarang:** selesaikan sisa M0: commit, ESLint, dan CI.
2. Lanjut ke M1, dimulai dari infrastruktur Worker dan ekstraksi palet MaterialID.
3. Setelah setiap milestone, lakukan review bersama di render nyata sebelum lanjut ke milestone berikutnya.
