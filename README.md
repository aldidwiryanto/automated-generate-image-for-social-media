# Auto-Generate Image Studio

Layanan pembuat gambar otomatis berbasis AI (gratis via Pollinations.ai) dengan jadwal **1 gambar baru per hari** (jam 09:00 WIB) yang tersimpan otomatis di **Supabase Storage** untuk diintegrasikan ke sistem auto-post media sosial (caption, rotasi kota, dan publish Instagram).

**Live App:** https://automated-generate-image-for-social.vercel.app

## Integrasi Otomatis ke Sistem Auto-Post

Sistem auto-post cukup memanggil endpoint berikut untuk mengambil URL HTTPS gambar terbaru setiap hari:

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
- **Pengaturan Visual Gambar:** atur topik/objek gambar, gaya visual (style prompt), dan toggle jadwal auto-generate 1x/hari.
- **Generate Manual:** tombol **Generate Gambar Sekarang** untuk membuat gambar baru kapan saja.
- **Galeri & Riwayat Gambar:** lihat semua gambar yang sudah dibuat beserta tombol **Copy URL** dan **Buka**.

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
