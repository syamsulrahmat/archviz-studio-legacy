# Glosarium

| Istilah | Arti |
| :--- | :--- |
| **ArchViz** | Architectural Visualization — render gambar bangunan untuk presentasi klien |
| **D5 Render** | Software render real-time yang mengekspor gambar utama + *passes* |
| **Beauty pass** | Render utama berwarna (tanpa suffix di nama file) |
| **MaterialID** | Pass dengan warna flat unik per material (mis. `#ff9999` = siding) untuk segmentasi |
| **AO (Ambient Occlusion)** | Pass bayangan halus di sudut/celah; dipakai dengan blend Multiply |
| **SkyMask** | Mask area langit untuk sky replacement |
| **Transparent / Trans** | Pass area kaca/jendela untuk refleksi |
| **Normal / Z-Depth** | Pass vektor orientasi permukaan / jarak kamera (opsional) |
| **Sunlit face** | Bidang yang terkena sinar matahari langsung — satu-satunya area yang boleh disampel |
| **Erosi morfologis** | Operasi mengecilkan mask agar tepi & bayangan kecil (lisplang, ambang) tidak ikut |
| **Swatch** | Gambar/sampel warna material dari katalog klien |
| **Curves / LUT** | Kurva tonal per channel; disimpan sebagai lookup table 256 nilai |
| **Highlight anchor** | Titik linear di kurva (`[90,90]` B, `[128,128]` R/G) agar highlight kayu gelap tidak berubah |
| **Tier 2** | Koreksi tambahan Vibrance/Saturation & Lightness di ruang HSL |
| **Anti-halo defringe** | Menghilangkan pinggiran warna di tepi mask langit |
| **Grounding shadow (gelap)** | Penggelapan dasar agar bangunan terasa "menapak" |
| **Sun wash (terang)** | Cahaya hangat lembut dari arah matahari |
| **Contact shadow / penumbra fall-off** | Bayangan tajam di titik kontak aset lalu makin kabur seiring jarak |
| **Global Sun Dial** | Kontrol azimuth/elevasi matahari untuk semua efek bayangan |
| **`.avz` recipe** | File JSON resep edit non-destruktif (kurva, langit, matahari, aset) |
| **Single Source of Truth (GLSL)** | Viewport & export memakai shader yang sama → hasil identik |
| **Loupe 1:1** | Kaca pembesar yang menampilkan pixel asli gambar di sekitar kursor |
| **Joyhome A-A3** | Proyek benchmark (`7680×5760`) yang dipakai untuk validasi kalibrasi |
