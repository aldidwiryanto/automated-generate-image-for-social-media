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
  'Pendaftaran pelatihan digital marketing batch terbaru di Mataram sudah dibuka. Materi disusun praktis biar langsung bisa dipakai untuk kebutuhan kerja dan bisnis.\n\n#Pelatihan #Workshop #DigitalMarketing #Mataram',
  'Mau mulai belajar promosi online dari nol di Denpasar? Kelas ini cocok untuk pemula, mahasiswa, maupun pelaku UMKM. Daftar lewat tautan di bio.\n\n#Pelatihan #UMKM #BelajarDigital #Denpasar',
  'Waktunya upgrade skill di Surabaya dengan materi yang langsung praktik. Kuota peserta terbatas supaya sesi diskusi tetap efektif.\n\n#Workshop #PelatihanKerja #KarierDigital #Surabaya',
  'Bingung cara bikin konten promosi yang rapi dan konsisten? Ikuti sesi pelatihan bareng praktisi minggu ini di Makassar.\n\n#KontenKreatif #KelasOnline #PromosiDigital #Makassar',
  'Kesempatan belajar strategi media sosial, branding, dan optimasi penjualan dalam satu sesi terarah untuk peserta di Mamuju.\n\n#SeminarDigital #Workshop #InfoPelatihan #Mamuju',
  'Biar usahamu makin mudah ditemukan pelanggan secara online, yuk ikuti kelas praktis ini bersama pelaku UMKM Yogyakarta.\n\n#BisnisOnline #UMKMNaikKelas #Pelatihan #Yogyakarta',
  'Dari riset konten sampai eksekusi promosi, semua dibahas dengan bahasa sederhana dan studi kasus nyata untuk kamu di Bandung.\n\n#BelajarDigital #KelasPraktis #Workshop #Bandung',
  'Tertarik meningkatkan kemampuan presentasi dan komunikasi bisnis? Sesi pelatihan ini terbuka untuk umum di Semarang.\n\n#PublicSpeaking #PengembanganDiri #Pelatihan #Semarang',
  'Satu sesi padat untuk membantu tim di Malang menyusun strategi konten yang rapi dan terukur. Info pendaftaran ada di bio.\n\n#SocialMediaMarketing #KelasKreatif #Workshop #Malang',
  'Jangan tunggu nanti untuk mulai mengasah skill yang dibutuhkan dunia kerja saat ini. Pendaftaran kelas terbaru di Medan sudah dibuka.\n\n#Bootcamp #SkillBaru #InfoSeminar #Medan',
  'Belajar teknik copywriting iklan yang jelas dan menarik untuk meningkatkan penjualan toko online di Lombok dan Mataram.\n\n#Copywriting #IklanOnline #BisnisLokal #Mataram',
  'Pelatihan desain grafis dan poster promosi khusus pemula di Bali. Peserta langsung membawa pulang template siap pakai.\n\n#DesainGrafis #PosterPromosi #Workshop #Denpasar',
  'Kupas tuntas cara mengelola toko online di marketplace agar tampil lebih rapi dan dipercaya pembeli di Surabaya.\n\n#Marketplace #TokoOnline #UMKM #Surabaya',
  'Kelas editing video pendek untuk kebutuhan Reels dan TikTok bisnis segera dimulai di Makassar. Amankan kursimu sekarang.\n\n#VideoMarketing #Reels #KontenPromosi #Makassar',
  'Yuk pahami dasar SEO dan optimasi website supaya bisnis lokal di Mamuju makin sering muncul di hasil pencarian Google.\n\n#SEO #WebsiteBisnis #DigitalMarketing #Mamuju',
  'Sesi fotografi produk cukup pakai smartphone dengan pencahayaan sederhana, cocok untuk pemilik usaha kuliner dan kriya di Yogyakarta.\n\n#FotoProduk #UMKM #KelasPraktis #Yogyakarta',
  'Pelatihan Meta Ads untuk membantu brand lokal di Bandung menjangkau target audiens yang tepat tanpa buang anggaran.\n\n#MetaAds #IklanBerbayar #BisnisOnline #Bandung',
  'Belajar mengelola keuangan usaha kecil dengan rapi memakai spreadsheet sederhana. Sesi terbuka untuk pelaku usaha di Semarang.\n\n#KeuanganUMKM #Spreadsheet #Pelatihan #Semarang',
  'Persiapkan diri menghadapi dunia kerja lewat workshop optimasi CV dan portofolio digital bersama mentor di Malang.\n\n#Karier #OptimasiCV #InfoWorkshop #Malang',
  'Pelatihan personal branding di Instagram dan LinkedIn agar profilmu lebih kredibel untuk klien dan perusahaan di Medan.\n\n#PersonalBranding #LinkedIn #Instagram #Medan',
  'Rencanakan konten sebulan penuh lebih tenang dengan workshop content calendar untuk admin media sosial di Mataram.\n\n#ContentCalendar #MediaSosial #Workshop #Mataram',
  'Tingkatkan closing penjualan lewat teknik komunikasi WhatsApp Bisnis yang ramah dan terstruktur bagi tim penjualan di Denpasar.\n\n#WhatsAppBisnis #Closing #Penjualan #Denpasar',
  'Kelas UI/UX dasar untuk pemula di Surabaya yang ingin memahami alur desain aplikasi dan website secara runtut.\n\n#UIUXDesign #DesainAplikasi #Bootcamp #Surabaya',
  'Workshop branding dan identitas visual agar produk usaha lokal di Makassar tampil lebih profesional dan mudah diingat.\n\n#Branding #IdentitasVisual #UMKM #Makassar',
  'Pemanfaatan AI untuk membantu pekerjaan administrasi, riset, dan penulisan konten harian. Ikuti sesinya bersama peserta dari Mamuju.\n\n#Produktivitas #AI #Workshop #Mamuju',
  'Pelatihan Microsoft Excel dan administrasi perkantoran siap kerja di Yogyakarta lengkap dengan latihan studi kasus nyata.\n\n#MicrosoftExcel #Administrasi #Pelatihan #Yogyakarta',
  'Bangun loyalitas pelanggan lewat strategi email marketing yang relevan dan tidak terasa mengganggu untuk brand di Bandung.\n\n#EmailMarketing #RetensiPelanggan #Bisnis #Bandung',
  'Seminar kewirausahaan muda dan strategi membangun usaha berkelanjutan hadir minggu ini di Semarang. Kuota kursi terbatas.\n\n#Kewirausahaan #Startup #Seminar #Semarang',
  'Pelatihan keamanan siber dasar untuk pekerja kantor dan pengelola akun bisnis di Malang supaya data usaha tetap aman.\n\n#KeamananSiber #LiterasiDigital #Workshop #Malang',
  'Belajar teknik negosiasi bisnis yang tenang, jelas, dan menguntungkan kedua pihak bersama praktisi di Medan.\n\n#Negosiasi #Bisnis #Pelatihan #Medan',
  'Promo early bird kelas akhir pekan bersertifikat resmi di Mataram segera berakhir. Daftar sekarang lewat tautan di bio.\n\n#EarlyBird #KelasAkhirPekan #Sertifikat #Mataram',
  'Optimasi Google Business Profile agar alamat, jam buka, dan ulasan usahamu di Denpasar makin mudah ditemukan pelanggan baru.\n\n#GoogleBusiness #SEOLokal #UMKM #Denpasar',
  'Workshop analisis data bisnis memakai spreadsheet untuk membantu pemilik usaha di Surabaya mengambil keputusan lebih tepat.\n\n#AnalisisData #BisnisDigital #Workshop #Surabaya',
  'Pelatihan storytelling untuk kampanye promosi brand agar pesan iklan terasa lebih dekat dengan audiens di Makassar.\n\n#Storytelling #KampanyeBrand #Marketing #Makassar',
  'Kelas dasar pembuatan website tanpa coding khusus pemilik usaha dan pelajar di Mamuju. Cukup bawa laptop masing-masing.\n\n#Website #NoCode #Pelatihan #Mamuju',
  'Tingkatkan kualitas layanan pelanggan dengan teknik komunikasi yang solutif untuk tim CS dan frontliner di Yogyakarta.\n\n#CustomerService #Komunikasi #Workshop #Yogyakarta',
  'Workshop riset pasar dan analisis kompetitor agar produk barumu di Bandung lebih siap bersaing sejak hari pertama.\n\n#RisetPasar #StrategiBisnis #Workshop #Bandung',
  'Pelatihan kepemimpinan dan manajemen tim efektif bagi supervisor, ketua komunitas, dan manajer muda di Semarang.\n\n#Leadership #ManajemenTim #Pelatihan #Semarang',
  'Belajar dasar videografi dan pengaturan pencahayaan konten untuk kebutuhan promosi harian pelaku usaha di Malang.\n\n#Videografi #Lighting #KontenDigital #Malang',
  'Seminar transformasi digital untuk lembaga, sekolah, dan perusahaan di Medan agar alur kerja tim makin tertata.\n\n#TransformasiDigital #Seminar #Organisasi #Medan',
  'Kelas kolaborasi influencer lokal untuk membantu promosi produk dan acara di Mataram menjangkau audiens baru.\n\n#InfluencerMarketing #PromosiLokal #Workshop #Mataram',
  'Workshop pengembangan produk UMKM siap ekspor bersama mentor bisnis di Denpasar. Simak syarat pendaftaran di bio.\n\n#UMKMEkspor #PengembanganProduk #Pelatihan #Denpasar',
  'Pelatihan manajemen waktu dan produktivitas kerja untuk pekerja remote maupun mahasiswa aktif di Surabaya.\n\n#Produktivitas #ManajemenWaktu #Seminar #Surabaya',
  'Kelas intensif ilustrasi digital dan komposisi poster promosi untuk kreator muda dan desainer pemula di Makassar.\n\n#IlustrasiDigital #DesainPoster #KelasKreatif #Makassar',
  'Bangun komunitas pelanggan yang aktif dan loyal lewat diskusi dan program rutin bersama pelaku brand di Mamuju.\n\n#Komunitas #BrandLokal #StrategiMarketing #Mamuju',
  'Workshop strategi peluncuran produk baru dari tahap persiapan hingga promosi hari pertama untuk tim bisnis di Yogyakarta.\n\n#ProductLaunch #StrategiPromosi #Workshop #Yogyakarta',
  'Pelatihan otomatisasi tugas kantor harian memakai tools digital gratis bagi admin dan staf operasional di Bandung.\n\n#Otomatisasi #ToolsDigital #Pelatihan #Bandung',
  'Seminar peluang karier di industri kreatif digital untuk pelajar, mahasiswa, dan pencari kerja di Semarang.\n\n#KarierKreatif #IndustriDigital #Seminar #Semarang',
  'Paket pelatihan khusus tim perusahaan dan instansi di Malang dengan materi yang disesuaikan kebutuhan kerja internal.\n\n#InHouseTraining #CorporateTraining #Pelatihan #Malang',
  'Pendaftaran kelas promosi digital dan pengelolaan konten bisnis di Medan masih dibuka. Hubungi narahubung pada poster untuk informasi lengkap.\n\n#PromosiDigital #KelasBisnis #InfoPelatihan #Medan',
];

export function pickDifferent(list: string[], current: string): string {
  const options = list.filter((item) => item !== current);
  const pool = options.length > 0 ? options : list;
  return pool[Math.floor(Math.random() * pool.length)];
}

export function pickRandom(list: string[]): string {
  return list[Math.floor(Math.random() * list.length)];
}
