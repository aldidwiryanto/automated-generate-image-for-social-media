export const DAILY_IMAGE_LIMIT = 10;

export const POSTER_TEMPLATES = ['classic', 'minimal', 'diagonal'] as const;
export type BuiltinPosterTemplate = (typeof POSTER_TEMPLATES)[number];
export type ConcretePosterTemplate = BuiltinPosterTemplate | `custom:${string}`;
export type PosterTemplateId = ConcretePosterTemplate | 'random';

export type TemplateSlotKind =
  | 'label_atas'
  | 'judul_acara'
  | 'subjudul'
  | 'narasumber_1'
  | 'narasumber_2'
  | 'tanggal'
  | 'jam'
  | 'lokasi'
  | 'benefit'
  | 'syarat'
  | 'kontak'
  | 'penyelenggara';

export interface TemplateTextSlot {
  field: TemplateSlotKind;
  /** Normalized [ymin, xmin, ymax, xmax] in 0..1000 space */
  box: [number, number, number, number];
  color: string;
  align: 'left' | 'center' | 'right';
  style: 'display' | 'script' | 'bold' | 'body' | 'list' | 'badge';
  uppercase?: boolean;
  pill_bg?: string;
}

export interface TemplateBlueprint {
  /** Normalized [ymin, xmin, ymax, xmax] in 0..1000 space */
  portrait_box: [number, number, number, number];
  slots: TemplateTextSlot[];
  extra_erase_boxes?: Array<[number, number, number, number]>;
}

export interface CustomPosterTemplate {
  id: string;
  name: string;
  image_url: string;
  original_image_url?: string;
  preview_url: string;
  fit_mode: 'exact' | 'contain';
  original_size?: string;
  person_removed?: boolean;
  top_is_dark?: boolean;
  bottom_is_dark?: boolean;
  top_bg_hex?: string;
  bottom_bg_hex?: string;
  top_has_content?: boolean;
  bottom_has_content?: boolean;
  brand_hex?: string;
  brand_dark_hex?: string;
  accent_hex?: string;
  bottom_style?: 'cards' | 'clean';
  blueprint?: TemplateBlueprint;
  created_at: string;
}

export const POSTER_RANDOM_FIELDS = [
  'label_atas',
  'judul_acara',
  'subjudul',
  'tanggal',
  'jam',
  'lokasi',
  'kontak',
  'benefit',
  'syarat',
  'penyelenggara',
] as const;

export type PosterRandomField = (typeof POSTER_RANDOM_FIELDS)[number];

export interface PosterMeta {
  label_atas?: string;
  judul_acara: string;
  subjudul: string;
  jumlah_narasumber?: 1 | 2;
  narasumber_1: string;
  narasumber_2?: string;
  foto_narasumber?: string;
  foto_narasumber_2?: string;
  foto_background_asli?: string;
  background_mode?: 'ai' | 'photo';
  template_id?: PosterTemplateId;
  last_template_id?: ConcretePosterTemplate;
  custom_templates?: CustomPosterTemplate[];
  default_caption?: string;
  caption_mode?: 'random' | 'manual';
  random_fields?: Partial<Record<PosterRandomField, boolean>>;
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
  label_atas: 'PROGRAM PELATIHAN & WORKSHOP',
  judul_acara: 'CREATIVE COURSE',
  subjudul: 'Pelatihan Digital Marketing & Konten Promosi',
  jumlah_narasumber: 1,
  narasumber_1: '',
  narasumber_2: '',
  foto_narasumber: 'none',
  foto_narasumber_2: 'none',
  foto_background_asli: '',
  background_mode: 'ai',
  template_id: 'classic',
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
  "Pendaftaran pelatihan digital marketing batch terbaru di Mataram resmi dibuka untuk umum. Selama sesi ini, kamu akan belajar menyusun strategi promosi online dari nol, mengenali karakter target audiens, memilih format konten yang tepat, hingga membaca hasil iklan sederhana tanpa istilah yang membingungkan. Setiap materi dibawakan secara bertahap dengan studi kasus usaha lokal agar langsung bisa diterapkan begitu kelas selesai. Tidak hanya mendengarkan pemaparan, peserta juga diajak berdiskusi langsung mengenai kendala promosi yang sedang dihadapi dan mendapatkan template perencanaan konten siap pakai serta e-sertifikat resmi. Kuota peserta dibatasi supaya suasana kelas tetap kondusif. Daftar sekarang lewat tautan di bio atau hubungi narahubung yang tertera pada poster sebelum pendaftaran ditutup.\n\n#Pelatihan #Workshop #DigitalMarketing #Mataram",
  "Mau mulai belajar promosi online dari nol di Denpasar tapi masih bingung harus memulainya dari langkah yang mana? Kelas ini dirancang khusus untuk pemula, mahasiswa, maupun pelaku UMKM yang ingin merapikan tampilan media sosial bisnisnya agar terlihat lebih profesional dan mudah dipercaya calon pembeli. Kamu akan dipandu langkah demi langkah mulai dari riset ide konten, penulisan caption yang jelas, pemilihan jadwal unggahan yang konsisten, sampai cara merespons komentar dan pesan masuk secara efektif. Di akhir sesi, setiap peserta sudah membawa pulang kerangka konten mingguan yang bisa langsung dijalankan untuk akun bisnis atau portofolio pribadi. Tersedia juga ruang tanya jawab terbuka bersama pemateri dan materi rangkuman lengkap. Amankan kursimu hari ini melalui formulir pendaftaran di bio sebelum kuota terpenuhi.\n\n#Pelatihan #UMKM #BelajarDigital #Denpasar",
  "Waktunya upgrade skill di Surabaya dengan materi yang langsung praktik dan mudah dipahami siapa saja. Tidak hanya berisi teori panjang, setiap peserta akan diajak mencoba latihan langsung bersama pemateri sehingga hasil kerjanya bisa langsung dipakai untuk kebutuhan kantor, portofolio karier, maupun promosi usaha sendiri. Pendekatan seperti ini sangat cocok bagi kamu yang ingin cepat menguasai keterampilan digital yang memang sedang dibutuhkan di dunia kerja. Selama kelas berlangsung, peserta akan memperoleh panduan tertulis, contoh studi kasus nyata, kesempatan berjejaring dengan sesama peserta dari berbagai latar belakang, serta e-sertifikat keikutsertaan resmi. Info jadwal lengkap, syarat peserta, dan formulir pendaftaran tersedia di tautan bio kami.\n\n#Workshop #PelatihanKerja #KarierDigital #Surabaya",
  "Bingung cara bikin konten promosi yang rapi, menarik perhatian, dan tetap konsisten setiap minggu? Ikuti sesi pelatihan bareng praktisi minggu ini di Makassar. Kita akan membahas cara menentukan pilar konten agar akun tidak kehabisan ide, menyusun komposisi visual poster promosi yang enak dibaca di layar HP, serta membangun alur komunikasi yang membuat audiens nyaman bertanya hingga akhirnya melakukan pendaftaran atau pembelian. Peserta juga akan mendapatkan contoh kalender konten bulanan, daftar tools gratis yang mempermudah pekerjaan harian, serta sesi evaluasi singkat agar hasil belajar lebih terasa. Sangat pas untuk admin media sosial, kreator pemula, maupun pemilik bisnis. Ajak rekan tim atau teman belajarmu. Pendaftaran dibuka lewat DM atau tautan di bio.\n\n#KontenKreatif #KelasOnline #PromosiDigital #Makassar",
  "Kesempatan belajar strategi media sosial, branding, dan optimasi penjualan dalam satu sesi terarah untuk peserta di Mamuju. Di kelas ini, kamu akan memahami bagaimana membangun citra usaha yang konsisten dan mudah diingat pelanggan, membedakan fungsi konten edukasi dengan konten penawaran langsung, serta menata profil akun agar pengunjung baru langsung paham produk atau jasa yang kamu tawarkan. Materi disusun dengan bahasa sehari-hari yang ringan, dilengkapi contoh kasus dari brand lokal, sesi diskusi interaktif, dan materi PDF yang bisa dibuka kembali kapan saja setelah acara berakhir. Segera amankan tempatmu lewat formulir pendaftaran di bio atau hubungi kontak admin pada poster.\n\n#SeminarDigital #Workshop #InfoPelatihan #Mamuju",
  "Biar usahamu makin mudah ditemukan pelanggan secara online, yuk ikuti kelas praktis ini bersama pelaku UMKM Yogyakarta. Pembahasan mencakup optimasi profil bisnis agar informasinya lengkap dan meyakinkan, cara menulis deskripsi produk yang menjawab kebutuhan pembeli, tips memilih foto katalog yang bersih, hingga strategi menjaga konsistensi konten tanpa harus menghabiskan berjam-jam di depan layar HP setiap hari. Setiap peserta akan mendapat e-sertifikat resmi, rangkuman materi praktis, dan kesempatan bertanya langsung seputar tantangan penjualan online di bidang usaha masing-masing. Daftar lebih awal lewat tautan di bio agar tidak kehabisan kuota peserta.\n\n#BisnisOnline #UMKMNaikKelas #Pelatihan #Yogyakarta",
  "Dari riset konten sampai eksekusi promosi, semua dibahas dengan bahasa sederhana dan studi kasus nyata untuk kamu di Bandung. Kelas ini membantu kamu berhenti menebak-nebak konten apa yang harus diunggah besok. Kamu akan belajar membaca kebutuhan audiens, mengelompokkan topik mingguan, menyusun jadwal produksi yang realistis, dan mengevaluasi unggahan mana yang paling banyak mendatangkan interaksi atau pesan masuk. Di akhir sesi, kamu akan membawa pulang kerangka kerja siap pakai, daftar ide konten satu bulan penuh, serta contoh lembar evaluasi performa mingguan untuk dipakai bersama tim. Cek syarat dan detail pendaftaran selengkapnya di bio kami hari ini.\n\n#BelajarDigital #KelasPraktis #Workshop #Bandung",
  "Tertarik meningkatkan kemampuan presentasi dan komunikasi bisnis agar lebih percaya diri saat berbicara di depan klien maupun tim kerja? Sesi pelatihan ini terbuka untuk umum di Semarang. Materi meliputi cara menyusun alur presentasi yang ringkas dan mudah diikuti, teknik membuka pembicaraan agar audiens langsung fokus, pengaturan intonasi suara dan bahasa tubuh, hingga cara menjawab pertanyaan sulit dengan tenang dan terstruktur. Peserta juga diberi kesempatan melakukan latihan singkat dan menerima masukan langsung dari pemateri agar perubahan cara bicara bisa segera terasa. Cocok untuk mahasiswa, staf pemasaran, manajer muda, dan pemilik usaha. Hubungi admin melalui kontak pada poster atau klik tautan di bio untuk mendaftar.\n\n#PublicSpeaking #PengembanganDiri #Pelatihan #Semarang",
  "Satu sesi padat untuk membantu tim di Malang menyusun strategi konten media sosial yang rapi, konsisten, dan terukur. Pelatihan ini cocok untuk admin media sosial, pemilik usaha kecil, maupun pengurus komunitas yang ingin meningkatkan jangkauan akun secara organik. Kita akan membedah anatomi unggahan yang mudah dipahami, cara memilih hashtag yang relevan, serta bagaimana menyusun ajakan bertindak yang mendorong audiens segera mendaftar atau menghubungi admin. Selain pemaparan materi, peserta mendapat akses template perencanaan konten, contoh laporan performa bulanan, dan ruang diskusi langsung untuk mengulas kondisi akun masing-masing. Kuota terbatas agar sesi tanya jawab berjalan lancar. Daftar sekarang lewat tautan di bio.\n\n#SocialMediaMarketing #KelasKreatif #Workshop #Malang",
  "Jangan tunggu nanti untuk mulai mengasah skill yang paling banyak dibutuhkan di dunia kerja digital saat ini. Pendaftaran kelas intensif terbaru di Medan sudah dibuka untuk mahasiswa, fresh graduate, dan pekerja yang ingin menambah kompetensi baru. Seluruh materi dirancang runtut dari dasar hingga praktik, sehingga kamu bisa mengikuti dengan nyaman meskipun belum memiliki pengalaman di bidang terkait sebelumnya. Tersedia panduan praktik langkah demi langkah, template kerja siap pakai, sesi diskusi terbuka bersama pemateri, serta e-sertifikat resmi yang dapat melengkapi CV dan profil LinkedIn kamu. Simak jadwal lengkap dan lakukan pendaftaran lewat tautan di bio sekarang.\n\n#Bootcamp #SkillBaru #InfoSeminar #Medan",
  "Belajar teknik copywriting iklan yang jelas, jujur, dan persuasif untuk meningkatkan penjualan toko online di Mataram. Kamu akan berlatih menulis headline yang langsung menangkap perhatian pembaca, menyusun penjelasan keunggulan produk tanpa terdengar berlebihan, mengatasi keraguan calon pembeli lewat kalimat yang tepat, serta menutup caption dengan ajakan bertindak yang sederhana dan mudah diikuti. Seluruh contoh latihan diambil dari iklan media sosial sehari-hari sehingga langsung relevan untuk kebutuhan promosi bisnis kuliner, jasa, maupun kelas pelatihan. Daftar sekarang melalui formulir di bio sebelum pendaftaran resmi ditutup.\n\n#Copywriting #IklanOnline #BisnisLokal #Mataram",
  "Pelatihan desain grafis dan pembuatan poster promosi khusus pemula kembali hadir di Denpasar. Tidak perlu latar belakang desain sebelumnya untuk mengikuti kelas ini. Kamu akan mempelajari aturan dasar tipografi agar teks mudah terbaca dari layar kecil, pemilihan kombinasi warna yang nyaman di mata, pengaturan jarak antar elemen supaya tidak terasa sesak, dan cara menata informasi jadwal agar langsung dipahami sekali lihat. Setiap peserta akan mempraktikkan pembuatan satu poster lengkap dan langsung membawa pulang template siap pakai untuk kebutuhan acara atau promosi bisnis. Cek tautan di bio untuk informasi jadwal dan pendaftaran.\n\n#DesainGrafis #PosterPromosi #Workshop #Denpasar",
  "Kupas tuntas cara mengelola toko online di marketplace agar tampil lebih rapi, menarik, dan dipercaya calon pembeli di Surabaya. Materi meliputi penulisan judul produk yang mudah ditemukan lewat kolom pencarian, penataan foto katalog yang bersih dan konsisten, cara menyusun promo bundling yang tetap menjaga margin usaha, serta tips membalas ulasan dan pertanyaan pelanggan secara cepat dan ramah. Di akhir kelas, peserta sudah memiliki daftar perbaikan praktis yang bisa langsung diterapkan ke halaman toko masing-masing pada hari yang sama. Amankan kursimu hari ini lewat link pendaftaran di bio kami.\n\n#Marketplace #TokoOnline #UMKM #Surabaya",
  "Kelas editing video pendek untuk kebutuhan Reels dan TikTok bisnis segera dimulai di Makassar. Kamu akan belajar cara menyusun kalimat pembuka pada tiga detik pertama agar penonton tidak langsung melewati video, memotong klip supaya ritme tontonan tetap enak diikuti, menambahkan teks yang terbaca jelas di layar HP, dan mengekspor video dengan kualitas tajam tanpa ukuran file berlebihan. Peserta cukup membawa smartphone masing-masing dan akan langsung mempraktikkan alur editing sederhana dari bahan mentah sampai siap tayang ke akun media sosial. Pendaftaran masih dibuka. Hubungi narahubung pada poster atau daftar via tautan di bio.\n\n#VideoMarketing #Reels #KontenPromosi #Makassar",
  "Yuk pahami dasar SEO dan optimasi website supaya bisnis lokal di Mamuju makin sering muncul di halaman awal pencarian Google. Kita akan membahas cara menemukan kata kunci yang benar-benar diketik calon pelanggan, menata judul dan subjudul halaman agar mudah dipahami mesin pencari, memperbaiki kecepatan akses website dari HP, serta cara memantau jumlah kunjungan dan halaman terpopuler secara rutin. Materi dibawakan tanpa istilah teknis yang rumit sehingga mudah diikuti oleh pemilik usaha, staf admin, maupun pelajar yang baru mulai mengelola website. Jangan lewatkan kesempatan ini. Daftar melalui tautan di bio sekarang.\n\n#SEO #WebsiteBisnis #DigitalMarketing #Mamuju",
  "Sesi fotografi produk cukup pakai smartphone dengan pencahayaan sederhana hadir kembali untuk peserta di Yogyakarta. Pelatihan ini cocok untuk pemilik usaha kuliner, fashion, maupun kriya yang ingin foto katalognya terlihat bersih, tajam, dan meyakinkan tanpa harus menyewa studio mahal. Peserta akan mempelajari pemanfaatan cahaya alami di dekat jendela, pemilihan latar yang tidak mengalihkan fokus, sudut pengambilan gambar terbaik, serta penyuntingan warna ringan. Karena ada sesi praktik langsung, jumlah peserta dibatasi agar setiap orang bisa mendapatkan arahan dari pemateri. Daftar segera lewat formulir di bio sebelum kuota praktik penuh.\n\n#FotoProduk #UMKM #KelasPraktis #Yogyakarta",
  "Pelatihan Meta Ads untuk membantu brand lokal di Bandung menjangkau target audiens yang tepat tanpa membuang anggaran iklan. Materi disusun mulai dari pengaturan audiens berbasis lokasi, usia, dan minat, struktur kampanye yang rapi dan mudah dievaluasi, cara membaca metrik dasar di Ads Manager seperti jangkauan dan biaya per pesan, sampai kapan waktu terbaik mengganti materi iklan yang mulai jenuh. Sesi ini sangat membantu pemilik bisnis dan staf pemasaran yang ingin iklan Facebook dan Instagram bekerja lebih terarah. Amankan tempatmu sekarang lewat tautan pendaftaran di bio.\n\n#MetaAds #IklanBerbayar #BisnisOnline #Bandung",
  "Belajar mengelola keuangan usaha kecil dengan rapi memakai spreadsheet sederhana bersama peserta di Semarang. Kamu akan mempraktikkan pencatatan arus kas masuk dan keluar setiap hari, pemisahan rekening usaha dari kebutuhan pribadi, perhitungan harga pokok penjualan yang tepat, hingga cara membaca laporan laba rugi bulanan dengan jelas tanpa perlu menguasai software akuntansi yang mahal. Setiap peserta akan menerima file template pencatatan otomatis yang langsung bisa disalin dan digunakan untuk pembukuan bisnis sehari-hari. Daftar sekarang melalui link di bio atau hubungi kontak admin pada poster.\n\n#KeuanganUMKM #Spreadsheet #Pelatihan #Semarang",
  "Persiapkan diri menghadapi dunia kerja lewat workshop optimasi CV dan portofolio digital bersama mentor di Malang. Kita akan membedah cara menyusun deskripsi pengalaman kerja dan proyek agar lebih mudah dipahami rekruter, memilih karya terbaik untuk dimasukkan ke portofolio online, merapikan tata letak dokumen lamaran, serta menghindari kesalahan umum yang sering membuat CV terlewat pada tahap seleksi awal. Sesi ini terbuka untuk pelajar tingkat akhir, mahasiswa, fresh graduate, dan pencari kerja yang ingin tampil lebih siap. Cek tautan di bio untuk jadwal lengkap dan pendaftaran.\n\n#Karier #OptimasiCV #InfoWorkshop #Malang",
  "Pelatihan personal branding di Instagram dan LinkedIn agar profilmu lebih kredibel di mata klien maupun perusahaan di Medan. Materi mencakup penyusunan bio yang jelas menyampaikan keahlianmu, penentuan topik bahasan yang relevan dengan target audiens, cara menulis unggahan yang memperlihatkan proses dan hasil kerja nyata, serta kebiasaan membangun jejaring profesional secara sopan dan konsisten. Peserta juga akan mendapat panduan penulisan ulang profil dan ide unggahan untuk empat minggu pertama. Pendaftaran tersedia di tautan bio. Kuota peserta terbatas.\n\n#PersonalBranding #LinkedIn #Instagram #Medan",
  "Rencanakan konten sebulan penuh dengan lebih tenang lewat workshop content calendar untuk admin media sosial di Mataram. Kamu tidak perlu lagi pusing memikirkan ide unggahan mendadak setiap pagi. Peserta akan belajar membagi tema mingguan, menyelaraskan jadwal promosi dengan tanggal penting atau peluncuran produk, menyiapkan bank ide konten cadangan, dan menyesuaikan gaya caption untuk tiap platform. Tersedia template kalender konten siap pakai yang bisa langsung digunakan bersama rekan tim begitu kelas berakhir. Yuk ikut bersama timmu. Informasi lengkap tersedia di bio kami.\n\n#ContentCalendar #MediaSosial #Workshop #Mataram",
  "Tingkatkan closing penjualan lewat teknik komunikasi WhatsApp Bisnis yang ramah dan terstruktur bagi tim di Denpasar. Mulai dari cara menyambut pesan pertama dengan hangat, menggali kebutuhan calon pembeli lewat pertanyaan yang tepat, menangani pertanyaan soal harga dan perbandingan produk, hingga melakukan follow up yang sopan tanpa membuat pelanggan merasa dipaksa. Peserta juga akan membawa pulang kumpulan contoh balasan cepat yang bisa disesuaikan langsung dengan produk atau layanan masing-masing. Daftar sekarang lewat tautan di bio atau hubungi admin pada poster.\n\n#WhatsAppBisnis #Closing #Penjualan #Denpasar",
  "Kelas UI/UX dasar untuk pemula di Surabaya yang ingin memahami alur desain aplikasi dan website secara runtut. Kita akan mempelajari dasar riset kebutuhan pengguna, pembuatan alur halaman dan wireframe sederhana, prinsip hierarki visual agar tombol serta informasi penting mudah ditemukan, sampai cara menguji rancangan supaya nyaman dipakai di layar HP maupun desktop. Cocok untuk mahasiswa, desainer pemula, maupun pemilik produk digital yang ingin berkomunikasi lebih lancar dengan tim pengembang. Info pendaftaran lengkap tersedia di tautan bio kami.\n\n#UIUXDesign #DesainAplikasi #Bootcamp #Surabaya",
  "Workshop branding dan identitas visual agar produk usaha lokal di Makassar tampil lebih profesional dan mudah diingat. Materi membahas cara menentukan karakter brand yang sesuai dengan pelanggan, merapikan palet warna dan jenis huruf agar selalu selaras, memilih gaya foto produk yang mendukung citra merek, hingga memastikan seluruh materi promosi online dan cetak terlihat satu kesatuan. Peserta diajak mengevaluasi tampilan mereknya saat ini dan menyusun panduan visual ringkas yang mudah diikuti tim. Amankan kursimu hari ini melalui formulir di bio kami.\n\n#Branding #IdentitasVisual #UMKM #Makassar",
  "Pemanfaatan AI untuk membantu pekerjaan administrasi, riset, dan penulisan konten harian hadir untuk peserta di Mamuju. Kamu akan mempelajari cara menyusun instruksi yang jelas dan spesifik agar hasil bantuan AI tetap akurat, relevan, dan terdengar natural seperti ditulis manusia, sekaligus memangkas waktu saat merangkum laporan, membuat ide konten, atau menyiapkan draf komunikasi bisnis. Sesi dilengkapi contoh penggunaan langsung yang aman dan praktis untuk pekerjaan kantor maupun usaha mandiri. Daftar segera lewat tautan di bio sebelum kuota kelas penuh.\n\n#Produktivitas #AI #Workshop #Mamuju",
  "Pelatihan Microsoft Excel dan administrasi perkantoran siap kerja di Yogyakarta lengkap dengan latihan studi kasus nyata. Mulai dari rumus pengolahan data yang paling sering digunakan di lingkungan kerja, pembuatan tabel rekap otomatis, filter dan validasi data cepat, hingga cara menyajikan grafik laporan yang ringkas dan mudah dibaca pimpinan. Setiap peserta memperoleh file latihan lengkap untuk dicoba ulang di rumah serta e-sertifikat resmi setelah sesi selesai. Terbuka untuk umum. Segera daftar lewat tautan di bio.\n\n#MicrosoftExcel #Administrasi #Pelatihan #Yogyakarta",
  "Bangun loyalitas pelanggan lewat strategi email marketing yang relevan dan nyaman dibaca untuk brand di Bandung. Peserta akan belajar cara mengumpulkan dan merapikan daftar kontak pelanggan secara etis, menulis subjek email yang mendorong penerima membuka pesan, menyusun isi promo yang ringkas, dan mengatur rangkaian sapaan otomatis bagi pelanggan baru maupun pelanggan lama. Pendekatan ini membantu bisnismu menjaga hubungan jangka panjang tanpa bergantung sepenuhnya pada algoritma media sosial. Info jadwal dan syarat pendaftaran bisa dicek melalui tautan di bio.\n\n#EmailMarketing #RetensiPelanggan #Bisnis #Bandung",
  "Seminar kewirausahaan muda dan strategi membangun usaha berkelanjutan hadir minggu ini di Semarang. Sesi ini cocok untuk kamu yang sedang merintis usaha pertama maupun ingin mengembangkan bisnis yang sudah berjalan. Pembahasannya mencakup validasi kebutuhan pasar sebelum produksi besar, pengelolaan modal awal yang hati-hati, cara mendapatkan pelanggan pertama, serta membangun kerja sama dengan mitra lokal. Dapatkan pula kesempatan bertukar pengalaman dengan sesama peserta dan narasumber praktisi. Kuota kursi terbatas. Segera daftarkan dirimu lewat tautan di bio.\n\n#Kewirausahaan #Startup #Seminar #Semarang",
  "Pelatihan keamanan siber dasar untuk pekerja kantor dan pengelola akun bisnis di Malang supaya data usaha tetap aman. Kita akan membahas cara mengenali ciri tautan dan pesan penipuan yang sering menyerang admin media sosial, mengamankan email kerja dengan autentikasi ganda, mengatur hak akses tim secara aman, serta kebiasaan mencadangkan file penting agar terhindar dari kehilangan data. Materi disampaikan secara praktis dan mudah dipahami meskipun kamu tidak berasal dari latar belakang IT. Amankan tempatmu sekarang lewat tautan pendaftaran di bio.\n\n#KeamananSiber #LiterasiDigital #Workshop #Malang",
  "Belajar teknik negosiasi bisnis yang tenang, jelas, dan menguntungkan kedua pihak bersama praktisi di Medan. Materi mencakup persiapan data sebelum pertemuan, cara menyampaikan penawaran harga dengan percaya diri, mengenali dan menjawab keberatan klien secara profesional, hingga menyepakati ruang lingkup kerja sama secara tertulis agar tidak menimbulkan salah paham di kemudian hari. Sangat bermanfaat bagi freelancer, tim penjualan, staf kemitraan, dan pemilik usaha jasa. Info lengkap dan formulir pendaftaran tersedia di bio kami.\n\n#Negosiasi #Bisnis #Pelatihan #Medan",
  "Promo early bird kelas akhir pekan bersertifikat resmi di Mataram segera berakhir minggu ini. Jika kamu memiliki jadwal kerja atau kuliah yang padat di hari biasa, kelas akhir pekan ini dirancang agar kamu tetap bisa belajar secara santai dan fokus. Seluruh materi dibawakan secara praktis, dilengkapi sesi tanya jawab terbuka, file rangkuman, dan e-sertifikat resmi. Jangan lewatkan potongan harga pendaftaran awal sebelum kuota early bird ditutup. Daftar sekarang lewat tautan di bio atau hubungi admin pada poster.\n\n#EarlyBird #KelasAkhirPekan #Sertifikat #Mataram",
  "Optimasi Google Business Profile agar alamat, jam buka, dan ulasan usahamu di Denpasar makin mudah ditemukan pelanggan baru. Banyak calon pembeli mencari produk, tempat makan, atau layanan jasa langsung melalui Google Maps. Di kelas ini kamu akan mempraktikkan pengisian kategori usaha yang tepat, penataan foto lokasi dan produk, cara memposting pembaruan berkala, serta strategi meminta dan membalas ulasan pelanggan dengan sopan. Sangat cocok untuk bisnis toko fisik, kafe, bengkel, klinik, dan usaha jasa lokal. Daftar sekarang lewat tautan di bio atau hubungi kontak admin.\n\n#GoogleBusiness #SEOLokal #UMKM #Denpasar",
  "Workshop analisis data bisnis memakai spreadsheet untuk membantu pemilik usaha di Surabaya mengambil keputusan yang lebih tepat. Pelajari cara merangkum data penjualan bulanan dengan rapi, mengenali produk yang paling diminati pelanggan, memetakan jam dan hari paling ramai, serta menyusun laporan ringkas yang mudah dipahami seluruh anggota tim. Tidak diperlukan alat berbayar karena seluruh praktik dilakukan menggunakan spreadsheet yang umum dipakai sehari-hari. Pendaftaran dibuka melalui formulir di bio kami.\n\n#AnalisisData #BisnisDigital #Workshop #Surabaya",
  "Pelatihan storytelling untuk kampanye promosi brand agar pesan iklan terasa lebih dekat dan manusiawi bagi audiens di Makassar. Daripada sekadar menampilkan potongan harga berulang kali, peserta diajak merangkai cerita di balik proses pembuatan produk, manfaat nyata yang dirasakan pembeli, serta alasan kuat mengapa audiens perlu mengambil keputusan hari ini. Hasilnya bisa langsung dipakai untuk bahan caption Instagram, naskah video pendek, maupun halaman penawaran produk. Yuk ikut bersama rekan timmu. Cek link pendaftaran di bio sekarang.\n\n#Storytelling #KampanyeBrand #Marketing #Makassar",
  "Kelas dasar pembuatan website tanpa coding khusus pemilik usaha, freelancer, dan pelajar di Mamuju. Kamu akan belajar menyiapkan halaman profil bisnis yang rapi, menyusun bagian layanan, galeri karya, dan testimoni pelanggan, menambahkan tombol langsung ke WhatsApp, serta memastikan tampilan website tetap cepat dan nyaman dibuka dari layar HP. Cukup bawa laptop masing-masing dan ikuti panduan langkah demi langkah bersama pemateri dari awal sampai online. Daftar segera lewat tautan di bio sebelum kuota terpenuhi.\n\n#Website #NoCode #Pelatihan #Mamuju",
  "Tingkatkan kualitas layanan pelanggan dengan teknik komunikasi yang solutif untuk tim CS dan frontliner di Yogyakarta. Materi membahas cara menyambut pelanggan baru dengan baik, merespons keluhan secara tenang tanpa nada defensif, menyampaikan solusi dan perkiraan waktu penyelesaian yang jelas, serta membangun standar pelayanan yang membuat pelanggan nyaman untuk kembali bertransaksi. Tersedia simulasi tanya jawab kasus nyata yang paling sering terjadi di layanan chat maupun tatap muka. Amankan kursi untuk dirimu atau timmu lewat tautan di bio.\n\n#CustomerService #Komunikasi #Workshop #Yogyakarta",
  "Workshop riset pasar dan analisis kompetitor agar produk barumu di Bandung lebih siap bersaing sejak hari pertama. Kamu akan mempraktikkan cara memetakan kebutuhan calon pembeli lewat sumber data sederhana, meninjau kekuatan dan celah penawaran kompetitor di kota yang sama, lalu merumuskan nilai pembeda yang jelas untuk dijadikan bahan komunikasi promosi. Sangat tepat untuk calon pendiri usaha maupun tim produk yang sedang menyiapkan peluncuran layanan baru. Kuota peserta dibatasi. Info pendaftaran tersedia di bio.\n\n#RisetPasar #StrategiBisnis #Workshop #Bandung",
  "Pelatihan kepemimpinan dan manajemen tim efektif bagi supervisor, ketua komunitas, dan manajer muda di Semarang. Kita akan membahas cara membagi tugas secara jelas sesuai kapasitas anggota, memberikan umpan balik yang membangun, menjaga rapat mingguan tetap singkat dan menghasilkan keputusan nyata, serta menyelesaikan perbedaan pendapat di dalam tim tanpa mengganggu target pekerjaan. Materi dilengkapi lembar kerja praktis yang dapat langsung diterapkan di rapat tim berikutnya. Hubungi admin pada poster atau daftar langsung lewat tautan di bio.\n\n#Leadership #ManajemenTim #Pelatihan #Semarang",
  "Belajar dasar videografi dan pengaturan pencahayaan konten untuk kebutuhan promosi harian pelaku usaha di Malang. Dengan perlengkapan sederhana yang sudah kamu miliki, peserta akan mempraktikkan posisi lampu yang membuat wajah dan produk terlihat jernih, teknik pengambilan gambar yang stabil, cara menjaga rekaman suara tetap bersih, serta alur shooting cepat untuk memenuhi kebutuhan konten mingguan. Cocok untuk tim kreatif internal, admin media sosial, maupun pemilik bisnis yang membuat konten sendiri. Daftar sekarang lewat tautan di bio sebelum kuota kelas penuh.\n\n#Videografi #Lighting #KontenDigital #Malang",
  "Seminar transformasi digital untuk lembaga, sekolah, dan perusahaan di Medan agar alur kerja tim makin tertata. Pembahasan mencakup pemanfaatan penyimpanan dokumen terpusat agar file tidak tercecer, penjadwalan pekerjaan lintas divisi, evaluasi proses administrasi manual yang memakan waktu, serta langkah realistis memulai digitalisasi secara bertahap tanpa mengganggu aktivitas operasional harian. Dilengkapi sesi diskusi terbuka agar peserta dapat menyesuaikan saran dengan kondisi organisasi masing-masing. Simak syarat dan jadwal lengkapnya di tautan bio kami.\n\n#TransformasiDigital #Seminar #Organisasi #Medan",
  "Kelas kolaborasi influencer lokal untuk membantu promosi produk dan acara di Mataram menjangkau audiens baru. Pelajari cara memilih kreator yang pengikutnya sesuai dengan target pasarmu, menyusun brief konten yang jelas tanpa membatasi gaya khas kreator, menegosiasikan skema kerja sama yang wajar, serta mengukur hasil kampanye setelah konten tayang di media sosial. Peserta juga memperoleh contoh lembar brief dan perjanjian kerja sama sederhana yang siap digunakan. Amankan tempatmu sekarang lewat link pendaftaran di bio.\n\n#InfluencerMarketing #PromosiLokal #Workshop #Mataram",
  "Workshop pengembangan produk UMKM siap ekspor bersama mentor bisnis di Denpasar. Materi mencakup penyesuaian kualitas dan ketahanan kemasan produk untuk pengiriman jarak jauh, kelengkapan informasi label sesuai standar pasar tujuan, riset awal negara potensial, serta persiapan katalog digital yang rapi guna menarik minat calon mitra dagang luar negeri. Acara ini terbuka untuk pelaku UMKM, koperasi, maupun pengelola produk kreatif daerah yang ingin memperluas jangkauan pasar. Info lengkap dan syarat pendaftaran bisa diakses di bio.\n\n#UMKMEkspor #PengembanganProduk #Pelatihan #Denpasar",
  "Pelatihan manajemen waktu dan produktivitas kerja untuk pekerja remote, freelancer, maupun mahasiswa aktif di Surabaya. Kamu akan belajar memisahkan tugas mendesak dengan tugas penting, mengurangi gangguan notifikasi saat jam kerja fokus, mengatur jeda istirahat agar energi tetap terjaga hingga sore, dan menyusun daftar prioritas harian yang realistis tanpa merasa kewalahan. Pulang membawa pola jadwal mingguan yang bisa langsung dicoba sejak keesokan harinya. Ajak teman belajarmu. Pendaftaran tersedia di tautan bio.\n\n#Produktivitas #ManajemenWaktu #Seminar #Surabaya",
  "Kelas intensif ilustrasi digital dan komposisi poster promosi untuk kreator muda dan desainer pemula di Makassar. Peserta diajak memahami keseimbangan ruang kosong, penempatan objek utama agar langsung menjadi pusat perhatian, pemilihan elemen pendukung seperlunya tanpa terlihat ramai, serta pengaturan ekspor file agar hasil desain tetap tajam saat diunggah ke Instagram. Tersedia sesi ulasan karya singkat langsung bersama pemateri di akhir pertemuan. Daftar segera lewat tautan di bio atau hubungi admin pada poster.\n\n#IlustrasiDigital #DesainPoster #KelasKreatif #Makassar",
  "Bangun komunitas pelanggan yang aktif dan loyal lewat diskusi serta program rutin bersama pelaku brand di Mamuju. Pelajari cara merawat komunikasi dua arah di grup maupun kolom komentar media sosial, menyusun agenda kegiatan berkala yang relevan bagi anggota komunitas, serta mengubah pelanggan puas menjadi penggerak rekomendasi alami bagi usahamu. Strategi ini membantu menjaga penjualan tetap stabil tanpa harus bergantung pada promosi diskon terus-menerus. Cek jadwal dan detail pendaftaran selengkapnya di bio.\n\n#Komunitas #BrandLokal #StrategiMarketing #Mamuju",
  "Workshop strategi peluncuran produk baru dari tahap persiapan hingga promosi hari pertama untuk tim bisnis di Yogyakarta. Kita akan menyusun timeline pra-peluncuran yang tertata, menyiapkan materi visual dan rangkaian caption pendukung, merancang penawaran pembuka untuk pelanggan awal, dan memantau respons pasar selama minggu pertama agar tim bisa cepat melakukan penyesuaian. Cocok untuk pemilik bisnis, manajer merek, dan tim pemasaran yang akan merilis produk atau program baru dalam waktu dekat. Kuota kelas terbatas. Segera daftar lewat tautan di bio.\n\n#ProductLaunch #StrategiPromosi #Workshop #Yogyakarta",
  "Pelatihan otomatisasi tugas kantor harian memakai tools digital gratis bagi admin dan staf operasional di Bandung. Kamu akan belajar mengurangi pekerjaan berulang seperti menyalin data antar formulir secara manual, mengirim pengingat jadwal otomatis, merapikan arsip dokumen berdasarkan kategori, dan menghubungkan beberapa aplikasi harian agar alur kerja tim jauh lebih cepat dan minim kesalahan input. Semua praktik dilakukan langkah demi langkah dengan contoh tugas administrasi yang umum ditemui di kantor. Info pendaftaran lengkap tersedia di tautan bio kami.\n\n#Otomatisasi #ToolsDigital #Pelatihan #Bandung",
  "Seminar peluang karier di industri kreatif digital untuk pelajar, mahasiswa, dan pencari kerja di Semarang. Kenali ragam peran yang paling banyak dicari perusahaan mulai dari desainer konten, spesialis media sosial, copywriter, hingga analis kampanye, lengkap dengan gambaran tugas harian, portofolio yang perlu disiapkan, dan peta belajar mandiri untuk memulainya dari sekarang. Peserta juga berkesempatan bertanya langsung kepada narasumber seputar pengalaman kerja nyata di lapangan. Daftar segera melalui tautan di bio sebelum kuota terpenuhi.\n\n#KarierKreatif #IndustriDigital #Seminar #Semarang",
  "Paket pelatihan khusus tim perusahaan dan instansi di Malang dengan materi yang disesuaikan kebutuhan kerja internal. Seluruh sesi bisa dijalankan secara tatap muka maupun daring, lengkap dengan studi kasus sesuai bidang usaha organisasi, pendampingan praktik langsung bersama fasilitator, laporan evaluasi singkat setelah pelatihan, dan sertifikat keikutsertaan resmi bagi seluruh peserta. Sangat cocok untuk peningkatan kompetensi divisi pemasaran, administrasi, maupun layanan pelanggan. Hubungi narahubung pada poster atau cek tautan di bio untuk jadwal diskusi.\n\n#InHouseTraining #CorporateTraining #Pelatihan #Malang",
  "Pendaftaran kelas promosi digital dan pengelolaan konten bisnis di Medan masih dibuka untuk batch bulan ini. Cocok untuk kamu yang ingin merapikan strategi promosi dari nol, meningkatkan kualitas tampilan feed Instagram agar lebih konsisten dan meyakinkan, serta membangun alur pemasaran harian yang mudah dijalankan sendiri maupun bersama tim kecil. Materi dilengkapi contoh nyata, template siap pakai, ruang tanya jawab terbuka, dan e-sertifikat resmi. Hubungi narahubung pada poster atau daftar langsung lewat tautan di bio.\n\n#PromosiDigital #KelasBisnis #InfoPelatihan #Medan",
];

export const DEFAULT_CITIES = [
  'Mataram',
  'Mamuju',
  'Denpasar',
  'Makassar',
  'Surabaya',
  'Yogyakarta',
  'Bandung',
  'Semarang',
  'Malang',
  'Medan',
];

export function applyCityHashtag(caption: string, city: string): string {
  const cleanCity = city.trim();
  if (!cleanCity) return caption;
  const cityTag = `#${cleanCity.replace(/\s+/g, '')}`;
  const cityNamesPattern = DEFAULT_CITIES.map((c) => c.replace(/\s+/g, '')).join('|');
  const cityTagRegex = new RegExp(`#(?:${cityNamesPattern})\\b`, 'gi');

  const trimmed = caption.trim();
  const lines = trimmed.split('\n');
  const lastLine = lines[lines.length - 1] || '';

  if (lastLine.includes('#')) {
    const cleanedLastLine = lastLine
      .replace(cityTagRegex, '')
      .replace(/\s+/g, ' ')
      .trim();
    lines[lines.length - 1] = cleanedLastLine ? `${cleanedLastLine} ${cityTag}` : cityTag;
    return lines.join('\n');
  }

  return `${trimmed}\n\n#Pelatihan #Workshop ${cityTag}`;
}

export function pickDifferent(list: string[], current: string): string {
  const options = list.filter((item) => item !== current);
  const pool = options.length > 0 ? options : list;
  return pool[Math.floor(Math.random() * pool.length)];
}

export const POSTER_FIELD_PRESETS: Record<PosterRandomField, string[]> = {
  label_atas: [
    'PROGRAM PELATIHAN & WORKSHOP',
    'WEBINAR & KELAS PRAKTIS',
    'SEMINAR NASIONAL DIGITAL',
    'BOOTCAMP INTENSIF 2027',
    'KELAS ONLINE BERSERTIFIKAT',
    'WORKSHOP UMKM & KREATOR',
    'EDUKASI KARIER & BISNIS',
    'SHARING SESSION PRAKTISI',
    'PELATIHAN SKILL SIAP KERJA',
    'BATCH TERBARU DIBUKA',
  ],
  judul_acara: [
    'CREATIVE COURSE',
    'DIGITAL MARKETING',
    'KELAS BISNIS ONLINE',
    'WORKSHOP KONTEN',
    'BOOTCAMP DESAIN',
    'MASTERCLASS AI',
    'SEMINAR KARIER',
    'UMKM NAIK KELAS',
    'COPYWRITING LAB',
    'SOCIAL MEDIA CAMP',
  ],
  subjudul: [
    'Pelatihan Digital Marketing & Konten Promosi',
    'Strategi Promosi Instagram & TikTok untuk Pemula',
    'Belajar Desain Poster & Konten Visual Rapi',
    'Optimasi Penjualan Online & WhatsApp Bisnis',
    'Pemanfaatan AI untuk Produktivitas Kerja Harian',
    'Panduan Praktis SEO & Google Business Profile',
    'Workshop Branding & Identitas Visual Usaha Lokal',
    'Teknik Copywriting Persuasif untuk Iklan Digital',
    'Persiapan Karier, Optimasi CV & Portofolio Modern',
    'Kelas Intensif Editing Video Pendek & Reels',
  ],
  tanggal: [
    '15 Januari 2027',
    '22 Januari 2027',
    '29 Januari 2027',
    '5 Februari 2027',
    '12 Februari 2027',
    '19 Februari 2027',
    '26 Februari 2027',
    '5 Maret 2027',
    '12 Maret 2027',
    '19 Maret 2027',
  ],
  jam: [
    '08.30 WIB - Selesai',
    '09.00 WIB - Selesai',
    '09.30 - 12.00 WIB',
    '10.00 - 12.30 WIB',
    '13.00 - 15.30 WIB',
    '13.30 WIB - Selesai',
    '14.00 - 16.30 WIB',
    '15.30 - 17.30 WIB',
    '19.00 - 21.00 WIB',
    '19.30 WIB - Selesai',
  ],
  lokasi: [
    'Auditorium & Live Zoom',
    'Ruang Seminar Lt. 2',
    'Live Online via Zoom',
    'Coworking Space & Zoom',
    'Aula Utama Gedung A',
    'Studio Kreatif & Daring',
    'Ballroom Hotel & Zoom',
    'Kelas Hybrid Offline/Online',
    'Lab Digital & Live Stream',
    'Ruang Pelatihan Terpadu',
  ],
  kontak: [
    '0812-3456-7890 (Admin)',
    '0852-1122-3344 (Panitia)',
    '0878-9900-1122 (CS Kelas)',
    '0821-4455-6677 (Info Daftar)',
    '0813-7788-9900 (Narahubung)',
    '0857-2233-4455 (Sekretariat)',
    '0819-6677-8899 (Tim Admin)',
    '0822-3344-5566 (Registrasi)',
  ],
  benefit: [
    'E-Sertifikat Resmi, Materi Praktis, Template Siap Pakai, Relasi & Konsultasi',
    'Modul PDF Lengkap, Rekaman Kelas, E-Sertifikat, Grup Diskusi Alumni',
    'Praktik Langsung, Review Karya, Template Desain, Sertifikat Resmi',
    'E-Sertifikat, Checklist Promosi, Contoh Studi Kasus, Sesi Tanya Jawab',
    'Materi Terstruktur, Bonus Aset Konten, Networking, E-Sertifikat Resmi',
    'Slide Presentasi, Worksheet Praktik, Pendampingan Grup, Sertifikat',
    'E-Sertifikat, Studi Kasus Lokal, Template Kalender Konten, Konsultasi',
    'Akses Materi Selamanya, Forum Diskusi, Bonus Panduan AI, E-Sertifikat',
  ],
  syarat: [
    'Terbuka untuk Mahasiswa & UMKM, Mengisi Formulir Pendaftaran, Follow Akun Resmi Kami',
    'Terbuka untuk Umum, Daftar Melalui Link di Bio, Siapkan Laptop atau HP',
    'Usia 17-40 Tahun, Konfirmasi Kehadiran ke Admin, Bergabung Grup Peserta',
    'Mengisi Data Diri Lengkap, Repost Poster ke Story, Gabung Tepat Waktu',
    'Pemula maupun Praktisi, Daftar Sebelum Kuota Penuh, Aktif Saat Sesi Diskusi',
    'Mahasiswa, Pekerja & Pemilik Usaha, Registrasi Online, Ikuti Akun Penyelenggara',
  ],
  penyelenggara: [
    'AutoPost Studio · Informasi Pelatihan & Workshop',
    'AutoPost Studio · Program Pengembangan Skill Digital',
    'Divisi Edukasi & Pelatihan · Terbuka untuk Umum',
    'Komunitas Belajar Digital · Jadwal Batch 2027',
    'Ruang Pelatihan Kreatif · Daftar Sekarang',
    'Pusat Workshop & Seminar · Info Resmi',
  ],
};

export function pickRandom(list: string[]): string {
  return list[Math.floor(Math.random() * list.length)];
}
