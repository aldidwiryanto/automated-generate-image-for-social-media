export const DAILY_IMAGE_LIMIT = 10;

export interface PosterMeta {
  judul_acara: string;
  subjudul: string;
  narasumber_1: string;
  narasumber_2?: string;
  foto_narasumber?: string;
  tanggal: string;
  jam: string;
  lokasi: string;
  benefit: string;
  syarat: string;
  kontak: string;
  penyelenggara: string;
}

export const LEGACY_DEFAULT_SPEAKER_1 = 'Nabila Dwi Aprilia | Digital Strategist';

export const DEFAULT_POSTER_META: PosterMeta = {
  judul_acara: 'CREATIVE COURSE',
  subjudul: 'Pelatihan Digital Marketing & Konten Promosi',
  narasumber_1: 'Aldi Dwi Ryanto | Pemateri Pelatihan',
  foto_narasumber: '',
  tanggal: '15 Januari 2027',
  jam: '09.00 WIB - Selesai',
  lokasi: 'Auditorium & Live Zoom',
  benefit: 'E-Sertifikat Resmi, Materi Praktis, Template Siap Pakai, Relasi & Konsultasi',
  syarat: 'Terbuka untuk Mahasiswa & UMKM, Mengisi Formulir Pendaftaran, Follow Akun Resmi Kami',
  kontak: '0812-3456-7890 (Admin)',
  penyelenggara: 'AutoPost Studio · Informasi Pelatihan & Workshop',
};

export const TOPIC_PRESETS = [
  'Poster pelatihan digital marketing untuk pemula dan UMKM',
  'Poster workshop strategi promosi media sosial Instagram dan TikTok',
  'Poster seminar bisnis online dan peningkatan omzet penjualan',
  'Poster kelas intensif desain grafis dan konten kreatif',
  'Poster pelatihan SEO dan optimasi website agar tampil di Google',
  'Poster bootcamp pemrograman web modern untuk karir digital',
  'Poster webinar pemanfaatan AI untuk produktivitas kerja',
  'Poster pelatihan fotografi produk dengan smartphone',
  'Poster kursus copywriting persuasif untuk iklan online',
  'Poster workshop branding dan identitas visual usaha lokal',
  'Poster pelatihan manajemen toko online di marketplace',
  'Poster seminar kewirausahaan muda dan strategi startup',
  'Poster kelas editing video pendek untuk konten promosi',
  'Poster pelatihan analisis data bisnis dengan spreadsheet',
  'Poster workshop layanan pelanggan dan komunikasi penjualan',
  'Poster promo pendaftaran kelas pelatihan batch terbaru',
  'Poster pelatihan public speaking dan presentasi profesional',
  'Poster seminar persiapan karir dan optimasi CV modern',
  'Poster kursus pembuatan konten reels dan short video',
  'Poster pelatihan iklan berbayar Meta Ads untuk bisnis lokal',
  'Poster workshop pengembangan produk UMKM siap ekspor',
  'Poster pelatihan keuangan sederhana bagi pemilik usaha kecil',
  'Poster seminar transformasi digital bagi lembaga dan perusahaan',
  'Poster kelas UI/UX design dasar untuk pemula',
  'Poster promo diskon spesial pendaftaran kursus bulan ini',
  'Poster pelatihan Microsoft Excel dan administrasi perkantoran',
  'Poster workshop strategi closing penjualan lewat WhatsApp Bisnis',
  'Poster seminar inovasi pemasaran kreatif di era digital',
  'Poster kelas dasar pembuatan website tanpa coding',
  'Poster pelatihan kepemimpinan dan manajemen tim efektif',
  'Poster promo bootcamp intensif bersertifikat resmi',
  'Poster workshop content calendar dan perencanaan media sosial',
  'Poster pelatihan email marketing untuk mempertahankan pelanggan',
  'Poster seminar personal branding di LinkedIn dan Instagram',
  'Poster kelas ilustrasi digital dan desain poster promosi',
  'Poster pelatihan keamanan siber dasar untuk pekerja kantor',
  'Poster promo early bird pendaftaran pelatihan minggu ini',
  'Poster workshop riset pasar dan analisis kompetitor',
  'Poster pelatihan teknik negosiasi bisnis yang efektif',
  'Poster seminar peluang karir di industri kreatif digital',
  'Poster kelas otomatisasi tugas kantor dengan tools digital',
  'Poster pelatihan storytelling untuk kampanye promosi brand',
  'Poster promo paket pelatihan tim perusahaan dan instansi',
  'Poster workshop optimasi Google Business Profile untuk UMKM',
  'Poster pelatihan dasar videografi dan pencahayaan konten',
  'Poster seminar membangun komunitas pelanggan yang loyal',
  'Poster kelas strategi peluncuran produk baru yang efektif',
  'Poster pelatihan produktivitas kerja dan manajemen waktu',
  'Poster promo kelas akhir pekan siap kerja bersertifikat',
  'Poster workshop kolaborasi influencer untuk promosi lokal',
];

export const STYLE_PRESETS = [
  'Official campus training poster aesthetic, light blue and white soft wavy texture, curved line accents, subtle yellow highlight, clean studio lighting',
  'Modern corporate training poster aesthetic, clean geometric layout, bold blue and white palette',
  'Minimalist seminar flyer visual, crisp grid composition, subtle gradient background, studio lighting',
  'Vibrant promotional campaign poster style, dynamic shapes, energetic teal and navy accents',
  'Clean educational workshop poster design, flat vector illustration, generous negative space',
  'Sleek tech bootcamp poster aesthetic, modern dark navy backdrop, glowing cyan subtle accents',
  'Editorial event poster composition, balanced typography space, warm amber and charcoal tones',
  'Professional business conference visual, sharp architectural shapes, high contrast clean lighting',
  'Fresh startup webinar poster aesthetic, soft pastel blue and white, modern 3D floating icons',
  'Bold marketing promo banner style, diagonal dynamic split layout, crisp royal blue accent',
  'Minimalist Swiss poster design, strong visual hierarchy, clean off-white canvas with navy focal point',
  'Modern digital agency flyer aesthetic, glassmorphism panels, clean abstract shapes, soft light',
  'Clean isometric 3D workshop illustration poster, soft studio shadows, friendly blue and emerald tones',
  'Contemporary career seminar poster style, confident sleek composition, muted slate and cobalt palette',
  'High-impact promotional sale poster aesthetic, clean geometric badge shapes, crisp modern lighting',
  'Refined executive training poster design, deep midnight blue background, subtle gold accent lines',
  'Bright creative class poster visual, playful modern vector elements, airy white background',
  'Minimalist webinar announcement graphic, clean spotlight focal object, crisp neutral backdrop',
  'Modern abstract gradient poster art, smooth sapphire and indigo blend, clean minimalist frame',
  'Professional course launch poster style, structured modular cards feel, balanced cool tones',
  'Clean Indonesian UMKM workshop poster vibe, warm inviting colors, modern flat editorial illustration',
  'Sleek SaaS product promo poster aesthetic, crisp hairline borders, subtle radial glow, dark mode',
  'Vibrant youth seminar poster visual, bold color blocking, dynamic modern graphic composition',
  'Minimalist photography-led promotional poster, clean workspace hero object, soft morning shadows',
  'Modern infographic-style training poster, neat geometric accents, sky blue and slate palette',
  'Contemporary design workshop poster, bold Bauhaus geometric shapes, crisp matte texture',
  'Clean corporate announcement flyer, pure white canvas, refined royal blue accent bars',
  'Stylish digital marketing promo poster, sleek 3D megaphone and growth arrow motif, soft shadows',
  'Minimalist certification course poster aesthetic, clean emblem focal point, calm navy and ice blue',
  'Modern online class promotional graphic, laptop and creative tools hero visual, soft studio light',
  'Crisp event poster with subtle halftone dot texture, bold emerald and charcoal color scheme',
  'Clean Scandinavian editorial poster style, calm neutral beige and navy tones, airy margin',
  'Dynamic promotional launch visual, layered paper-cut geometric waves, bright modern lighting',
  'Sophisticated leadership seminar poster, dramatic architectural shadow, deep slate monochrome',
  'Fresh social media workshop poster, crisp rounded frame composition, vibrant azure and white',
  'Modern AI and automation training poster, clean glowing node lines, deep charcoal studio feel',
  'Minimalist branding course poster, refined typographic grid backdrop, warm sand and black accents',
  'Bold flash-promo course poster, energetic orange-amber highlight on clean dark navy background',
  'Clean academic bootcamp flyer aesthetic, structured clean geometry, crisp cobalt and silver',
  'Modern photography course poster visual, sleek camera lens focal point, minimal studio backdrop',
  'Airy creative workshop poster, soft botanical accent leaves, clean cream editorial background',
  'High-key minimalist event poster, pure soft gray backdrop, crisp sculptural hero object',
  'Sleek modern fintech and business seminar visual, upward geometric bars, teal and navy palette',
  'Contemporary risograph-inspired workshop poster, clean two-tone blue and coral ink look',
  'Minimalist weekend class promotional poster, calm sunrise gradient, clean silhouette focus',
  'Professional team training banner aesthetic, harmonious geometric network motif, royal blue',
  'Clean video editing course poster, minimalist clapperboard and timeline motif, dark studio glow',
  'Modern copywriting workshop visual, clean pen nib and paper geometric art, crisp high contrast',
  'Vibrant digital skills expo poster, bright cobalt and mint accents, clean modern balance',
  'Refined luxury business masterclass poster, matte charcoal backdrop, subtle champagne line art',
  'Elevated clean promotional poster, crisp modular layout, balanced negative space, studio clarity',
];

export const CAPTION_PRESETS = [
  'Pendaftaran pelatihan batch terbaru sudah dibuka. Materi disusun praktis biar langsung bisa dipakai untuk kebutuhan kerja dan bisnis. Cek tautan di bio untuk daftar. #Pelatihan #Workshop #SkillDigital',
  'Mau mulai belajar promosi digital dari nol? Kelas ini cocok untuk pemula, mahasiswa, maupun pelaku UMKM. Amankan kursimu lewat tautan di bio. #DigitalMarketing #BelajarBareng #UMKM',
  'Waktunya upgrade skill dengan materi yang langsung praktik. Kuota peserta terbatas supaya sesi diskusi tetap efektif. Info lengkap dan pendaftaran ada di bio. #WorkshopOnline #PelatihanKerja #KarierDigital',
  'Bingung cara bikin konten promosi yang rapi dan konsisten? Ikuti sesi pelatihan bareng pemateri praktisi minggu ini. Daftar sekarang lewat DM atau tautan di bio. #KontenKreatif #KelasOnline #PromosiDigital',
  'Kesempatan belajar langsung strategi media sosial, branding, dan optimasi penjualan dalam satu sesi terarah. Cek jadwal dan syarat pendaftaran di bio kami. #SeminarDigital #Workshop #InfoPelatihan',
  'Biar usahamu makin mudah ditemukan pelanggan secara online, yuk ikuti kelas praktis ini bersama peserta dari berbagai kota. Klik tautan di bio untuk info lebih lanjut. #BisnisOnline #UMKMNaikKelas #Pelatihan',
  'Dari riset konten sampai eksekusi promosi, semua dibahas dengan bahasa sederhana dan studi kasus nyata. Daftar lebih awal sebelum kuota penuh lewat tautan di bio. #BelajarDigital #KelasPraktis #Workshop',
  'Tertarik meningkatkan kemampuan presentasi, komunikasi bisnis, dan pemasaran online? Sesi ini terbuka untuk umum dan dilengkapi e-sertifikat. Hubungi admin di kontak poster. #InfoWorkshop #PengembanganDiri #Pelatihan',
  'Satu sesi padat untuk membantu kamu menyusun strategi konten yang lebih rapi dan terukur. Ajak teman atau rekan tim untuk ikut bareng. Pendaftaran tersedia di bio. #SocialMediaMarketing #KelasKreatif #Webinar',
  'Jangan tunggu nanti untuk mulai mengasah skill yang dibutuhkan dunia kerja saat ini. Daftar pelatihan terbaru kami lewat formulir di bio. #Bootcamp #SkillBaru #InfoSeminar',
];

export function pickDifferent(list: string[], current: string): string {
  const options = list.filter((item) => item !== current);
  const pool = options.length > 0 ? options : list;
  return pool[Math.floor(Math.random() * pool.length)];
}

export function pickRandom(list: string[]): string {
  return list[Math.floor(Math.random() * list.length)];
}
