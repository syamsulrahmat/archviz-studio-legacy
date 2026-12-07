# Panduan Deploy: Unraid (`\\mattlab\MyApp`) + Cloudflare Tunnel

Dokumen ini memandu cara mendeploy **ArchViz Studio** ke server Unraid Anda dan menghubungkannya ke domain pribadi melalui **Cloudflare Tunnel**.

---

## Langkah 1: Siapkan Folder di Unraid (Sekali Saja)

Masuk ke terminal/SSH Unraid (`ssh root@mattlab`) dan jalankan:

```bash
cd /mnt/user/MyApp
git clone https://github.com/syamsulrahmat/archviz-studio.git
cd archviz-studio

# Buat folder Studio Asset Library (bisa diakses tim dari Windows lewat \\mattlab\MyApp\archviz-studio\studio-assets)
mkdir -p studio-assets/skies studio-assets/plantation studio-assets/entourage
cp -n public/studio-assets/manifest.json studio-assets/manifest.json
```

---

## Langkah 2: Jalankan Container Docker di Unraid

Masih di `/mnt/user/MyApp/archviz-studio`:

```bash
docker compose up -d --build
```

Tes dulu di jaringan lokal kantor: buka **`http://mattlab:8088`** (atau `http://<IP-UNRAID>:8088`) di browser.

---

## Langkah 3: Hubungkan ke Domain Pribadi di Cloudflare Tunnel

1. Buka dashboard **Cloudflare Zero Trust** → **Networks** → **Tunnels**.
2. Pilih tunnel Unraid Anda → klik **Configure** → tab **Public Hostname** → **Add a public hostname**:
   - **Subdomain:** misal `archviz` (menjadi `https://archviz.domainanda.com`)
   - **Domain:** pilih domain pribadi Anda
   - **Service Type:** `HTTP`
   - **URL:** `<IP-LAN-UNRAID>:8088` *(atau `archviz-studio:80` jika container `cloudflared` berada di Docker network yang sama)*
3. Klik **Save hostname** — dalam hitungan detik aplikasi sudah live dengan HTTPS otomatis!

---

## Langkah 4: (Sangat Disarankan) Kunci Akses Hanya untuk Tim Kantor

Masih di **Cloudflare Zero Trust**:
1. Buka **Access** → **Applications** → **Add an application** → **Self-hosted**.
2. Masukkan domain `archviz.domainanda.com`.
3. Buat Policy **Allow** → pilih **Emails** atau **Emails ending in `@domainkantor.com`** (login OTP gratis via email tanpa perlu coding autentikasi!).

---

## Cara Update Saat Ada Fitur Baru dari GitHub

Setiap kali selesai push fitur baru dari PC kantor atau PC pribadi, cukup jalankan 1 baris ini di SSH Unraid:

```bash
cd /mnt/user/MyApp/archviz-studio && git pull && docker compose up -d --build
```
