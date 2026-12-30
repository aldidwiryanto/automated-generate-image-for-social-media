# Auto-Generate Image Studio

Aplikasi web **Auto-Generate Poster & Auto-Post Instagram Bisnis** berbasis **Next.js 16 + Supabase + Vercel**. Sistem menghasilkan poster **4:5 (`1080 × 1350` px, JPEG)** bertema **pelatihan & promosi** dengan tipografi tajam **Plus Jakarta Sans**, memotong background foto narasumber otomatis dengan AI gratis di browser, membuat caption otomatis, dan memposting langsung ke **Instagram Bisnis** **1x sehari** sesuai jam **WIB** pilihan pengguna.

**Live App:** https://autopost.aldiryanto.my.id

## Fitur Utama
- **Autentikasi Lengkap (Light & Dark Mode):** login/daftar dengan **Email & Kata Sandi** atau **Google OAuth** (Supabase Auth) lengkap dengan transisi tab halus, reset kata sandi, toggle lihat sandi, pembersihan `/#` sisa redirect OAuth, loading guard (tanpa kedip nilai bawaan saat refresh), dan switch tema Light/Dark.
- **1. Koneksi Instagram Bisnis:**
  - Mendukung **Meta System User Access Token permanen** (tidak kedaluwarsa), deteksi otomatis **Instagram Business Account ID** (`Ambil Otomatis`), uji koneksi (`Test Koneksi Meta`), dan tombol `Simpan`.
  - **Caption Default (Mode Manual vs Acak):** **50 variasi caption padat** lengkap dengan nama kota & hashtag di baris bawah plus tombol `Acak Caption`. Jika diubah manual, isi caption dikunci (**Mode Manual**) dan hanya hashtag kota yang ikut berotasi; klik `Acak Caption` untuk kembali ke **Mode Acak**.
- **2. Pengaturan Visual Gambar, Poster & Jadwal:**
  - **50 topik & 50 gaya visual** khusus poster pelatihan, workshop, seminar, bootcamp, webinar, dan promosi (tombol `Acak Topik` & `Acak Gaya`, otomatis berganti tiap refresh dan setelah auto-post).
  - **Input opsional Google Gemini API Key** untuk caption AI otomatis (jika kosong, otomatis memakai template caption Indonesia).
  - **Auto-Save otomatis:** seluruh perubahan pengaturan (termasuk foto & mode background) langsung tersimpan ke database tanpa perlu klik tombol simpan berulang kali.
  - **Detail Poster & Narasumber (terbuka otomatis):** edit `Label Atas` (kosongkan untuk menyembunyikan), `Judul Acara`, `Subjudul` (tersimpan permanen, tidak tertimpa saat refresh/acak topik), `Narasumber Tunggal (Nama | Jabatan)`, `Tanggal`, `Waktu/Jam`, `Lokasi`, `Benefit`, `Syarat/Info`, `Contact Person`, dan `Footer Penyelenggara`.
  - **Hapus Background AI Gratis (Web Worker):** upload foto biasa (JPG/PNG/WebP), dipotong otomatis di browser memakai `@imgly/background-removal` (`isnet_fp16`) tanpa API key/token/kuota dan tanpa membuat UI macet. Server (`sharp`) membersihkan tepi halo, rembesan warna, bercak sudut, serta memotong foto full-body menjadi framing pinggang ke atas. Tersedia juga tombol **`Hapus Foto`** untuk mengosongkan foto narasumber.
  - **2 Mode Background Poster:**
    - **Background AI:** latar abstrak full-bleed dari Pollinations.ai dipadukan **8 variasi aksen grafis terbuka** (`waves`, `ribbons`, `dotgrid`, `contours`, `lightbeams`, `editorial`, `curves`, `diagonals`) yang berganti acak tanpa kotak/lingkaran di belakang foto.
    - **Foto Asli (Bokeh):** foto latar asli diperbesar `1080 × 1350` dengan **Multi-Scale Pyramid Inpainting** untuk menghapus siluet orang asli agar tidak ada bayangan dobel, lalu diberi satu pass bokeh halus (`blur(6.5)`).
  - **Jadwal Auto-Post 1x Sehari:** centang aktif/nonaktif dengan pilihan **Jam (WIB)** `00:00` – `23:00 WIB` (`schedule_hour`) dan tombol **Generate Gambar Sekarang**.
- **3. Galeri & Riwayat Gambar:** grid 3 kolom poster 4:5 lengkap dengan badge `Terpost`, tombol **Post ke Instagram**, **Copy URL**, **Buka**, dan **Hapus** (menghapus baris database sekaligus file di Supabase Storage).

## Penjadwalan Otomatis (24/7 Cloud)
Auto-post berjalan penuh di cloud tanpa perlu laptop menyala:
- **Rekomendasi utama (`cron-job.org`):** panggil `GET https://autopost.aldiryanto.my.id/api/cron/daily-post` setiap jam di menit `00` (`Timezone: Asia/Jakarta`), atau tepat pada jam pilihanmu. Jika `CRON_SECRET` di-set di Vercel, sertakan header `Authorization: Bearer <CRON_SECRET>`.
- **Alternatif (`.github/workflows/auto-generate-images.yml`):** pengecekan per jam (`0 * * * *`).
- Endpoint `/api/cron/daily-post` hanya memposting **1x sehari** tepat saat `currentHourWIB === schedule_hour` (tambahkan `?force=1` sementara jika ingin menguji ulang di hari yang sama), mencatat log terstruktur (`Start`, `Skipped`, `Completed`, `Error`) di Vercel Runtime Logs, dan mengembalikan HTTP `500` jika terjadi kegagalan.

## Endpoint API Utama
- `GET /api/latest-image` — mengambil URL HTTPS gambar terbaru untuk integrasi eksternal.
- `GET /api/cron/daily-post` — memicu auto-post harian terjadwal (`?force=1` untuk uji paksa).
- `POST /api/generate-image` — generate poster 4:5 + caption manual dari dashboard.
- `POST /api/upload-speaker` — merapikan cutout narasumber & membuat latar bersih bebas bayangan orang (inpainting).
- `POST /api/publish-image` — memposting poster ke Instagram Bisnis via Meta Graph API.
- `GET|POST /api/config` — membaca & menyimpan konfigurasi pengguna.
- `GET /api/logs` & `DELETE /api/logs/[id]` — mengambil & menghapus riwayat poster.
- `POST /api/detect-ig` & `POST /api/test-connection` — deteksi ID Instagram Bisnis & tes token Meta.

### Contoh Pengambilan Gambar Terbaru (Node.js / JavaScript)

```js
const res = await fetch("https://autopost.aldiryanto.my.id/api/latest-image");
const data = await res.json();
const imageUrl = data.imageUrl;
```

## Environment Variables
Salin `.env.example` ke `.env.local` (dan isi di Vercel **Settings → Environment Variables**):
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `CRON_SECRET` *(opsional tapi disarankan untuk mengunci endpoint `/api/cron/daily-post`)*

## Menjalankan Secara Lokal

```bash
npm install
npm run dev
```

Buka `http://localhost:3000`.

## Credits
Built with assistance from **Antigravity** (Google DeepMind).
