# Auto-Generate Image Studio

Layanan pembuat gambar otomatis berbasis AI (gratis via Pollinations.ai) dengan jadwal **5x sehari** (`08.00`, `11.00`, `14.00`, `17.00`, `20.00 WIB`) via GitHub Actions dan batas maksimal **10 gambar/hari**. Setiap gambar otomatis tersimpan di **Supabase Storage** untuk diintegrasikan ke sistem auto-post media sosial (caption, rotasi kota, dan publish Instagram).

**Live App:** https://automated-generate-image-for-social.vercel.app

## Integrasi Otomatis ke Sistem Auto-Post

Sistem auto-post cukup memanggil endpoint berikut untuk mengambil URL HTTPS gambar terbaru:

```http
GET https://automated-generate-image-for-social.vercel.app/api/latest-image
```

### Contoh Response

```json
{
  "ok": true,
  "id": "...",
  "date": "2026-12-29",
  "imageUrl": "https://<project>.supabase.co/storage/v1/object/public/social-images/...",
  "prompt": "...",
  "createdAt": "..."
}
```

### Contoh Penggunaan (Node.js / JavaScript)

```js
const res = await fetch("https://automated-generate-image-for-social.vercel.app/api/latest-image");
const data = await res.json();
const imageUrl = data.imageUrl;
```

Nilai `imageUrl` bisa langsung dikirim ke Meta Graph API (`image_url`) tanpa upload/inject gambar manual ke Git.

## Fitur Dashboard
- **Desain Minimalis (Light & Dark Mode):** tampilan bersih ala Linear/Vercel dengan tombol switch tema di header (tersimpan di `localStorage`) serta indikator kuota harian (`Hari ini: X / 10`).
- **Pengaturan Visual Gambar:** atur topik/objek gambar, gaya visual (style prompt), dan toggle jadwal auto-generate otomatis.
- **Acak Topik & Gaya:** tombol `Acak Topik` dan `Acak Gaya` dari preset siap pakai agar hasil visual lebih bervariasi.
- **Generate Manual:** tombol `Generate Gambar Sekarang` untuk membuat gambar baru kapan saja, dilengkapi preview hasil terbaru (`Copy URL Gambar` & `Download Gambar`).
- **Galeri & Riwayat Gambar:** grid 3 kolom berisi seluruh gambar yang telah dibuat, lengkap dengan tombol `Copy URL`, `Buka`, dan `Hapus` (menghapus data di database sekaligus file di Supabase Storage).

## Penjadwalan Otomatis (GitHub Actions)
Workflow berada di `.github/workflows/auto-generate-images.yml` dan berjalan otomatis setiap hari pada pukul **08.00, 11.00, 14.00, 17.00, dan 20.00 WIB**.
- Tambahkan repository secret `CRON_SECRET` di **Settings → Secrets and variables → Actions** dengan nilai yang sama seperti di Vercel.
- Setiap proses otomatis memilih topik & gaya acak dan berhenti setelah mencapai batas harian **10 gambar/hari** (`lib/presets.ts`).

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
