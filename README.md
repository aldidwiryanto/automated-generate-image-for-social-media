# Auto-Generate Image Studio

Aplikasi web **Auto-Generate Poster & Auto-Post Instagram Bisnis** berbasis **Next.js + Supabase + Vercel**. Sistem dapat menghasilkan poster bertema **pelatihan & promosi** secara otomatis (gratis via Pollinations.ai dengan auto-retry), membuat caption otomatis (Google Gemini API gratis dengan fallback template Indonesia), dan memposting langsung ke **Instagram Bisnis** **1x sehari** sesuai jam **WIB** pilihan pengguna.

**Live App:** https://autopost.aldiryanto.my.id

## Fitur Utama
- **Autentikasi Lengkap (Light & Dark Mode):** login/daftar menggunakan **Email & Kata Sandi** atau **Google OAuth** (Supabase Auth) lengkap dengan transisi tab halus, reset kata sandi, toggle lihat sandi, dan switch tema Light/Dark ala Linear/Vercel.
- **1. Koneksi Instagram Bisnis:** input Meta Developers Access Token, deteksi otomatis **Instagram Business Account ID** (`Ambil Otomatis`), uji koneksi (`Test Koneksi Meta`), dan caption default.
- **2. Pengaturan Visual Gambar & Jadwal:**
  - **50 topik & 50 gaya visual** khusus **poster pelatihan, workshop, seminar, bootcamp, webinar, dan promosi** (tombol `Acak Topik` & `Acak Gaya`).
  - Input opsional **Google Gemini API Key** untuk caption AI otomatis (jika kosong, otomatis memakai template caption pelatihan Indonesia yang bervariasi).
  - Toggle **Auto-Post Instagram Otomatis (1x sehari)** dengan pilihan **Jam (WIB)** `00:00` – `23:00 WIB` (disimpan di kolom `schedule_hour`).
  - Tombol **Generate Gambar Sekarang** untuk membuat poster + caption manual kapan saja.
- **3. Galeri & Riwayat Gambar:** grid 3 kolom berisi seluruh poster yang telah dibuat, dilengkapi badge `Terpost`, tombol **Post ke Instagram**, **Copy URL**, **Buka**, dan **Hapus** (menghapus data database sekaligus file di Supabase Storage).

## Penjadwalan Otomatis (GitHub Actions)
Workflow berada di `.github/workflows/auto-generate-images.yml` dan mengecek setiap jam (`0 * * * *`). Endpoint `/api/cron/daily-post` hanya memposting **1x sehari** tepat pada jam WIB (`schedule_hour`) yang dipilih pengguna di dashboard.
- Tambahkan repository secret `CRON_SECRET` di **Settings → Secrets and variables → Actions** dengan nilai yang sama seperti di Vercel.

## Endpoint Integrasi Gambar Terbaru
Sistem eksternal (mis. auto-post lain) juga dapat mengambil URL HTTPS gambar terbaru kapan saja melalui:

```http
GET https://autopost.aldiryanto.my.id/api/latest-image
```

### Contoh Penggunaan (Node.js / JavaScript)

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
- `CRON_SECRET`

## Menjalankan Secara Lokal

```bash
npm install
npm run dev
```

Buka `http://localhost:3000`.

## Credits
Built with assistance from **Antigravity** (Google DeepMind).
