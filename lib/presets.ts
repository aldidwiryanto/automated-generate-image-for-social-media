export const DAILY_IMAGE_LIMIT = 10;

export interface PosterMeta {
  label_atas?: string;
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
  label_atas: 'PROGRAM PELATIHAN & WORKSHOP',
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
  'Pendaftaran pelatihan digital marketing batch terbaru di Mataram resmi dibuka.\n\nSelama sesi ini, kamu akan belajar menyusun strategi promosi online dari nol, memilih konten yang sesuai target audiens, hingga membaca hasil iklan sederhana. Materi dibawakan secara praktis dengan studi kasus usaha lokal agar langsung bisa diterapkan setelah kelas selesai.\n\nKuota peserta dibatasi supaya sesi diskusi tetap fokus. Daftar sekarang lewat tautan di bio atau hubungi narahubung pada poster.\n\n#Pelatihan #Workshop #DigitalMarketing #Mataram',
  'Mau mulai belajar promosi online dari nol di Denpasar tapi bingung harus mulai dari mana?\n\nKelas ini dirancang khusus untuk pemula, mahasiswa, dan pelaku UMKM yang ingin merapikan tampilan media sosial bisnisnya. Kamu akan mendapatkan panduan langkah demi langkah mulai dari riset konten, penulisan caption, sampai jadwal posting yang konsisten.\n\nAmankan kursimu hari ini melalui formulir pendaftaran di bio sebelum kuota terpenuhi.\n\n#Pelatihan #UMKM #BelajarDigital #Denpasar',
  'Waktunya upgrade skill di Surabaya dengan materi yang langsung praktik dan mudah dipahami.\n\nTidak hanya teori, setiap peserta akan diajak mencoba latihan langsung bersama pemateri sehingga hasilnya bisa langsung dipakai untuk kebutuhan kerja, portofolio, maupun promosi usaha sendiri. Cocok bagi kamu yang ingin lebih siap bersaing di dunia kerja digital.\n\nInfo jadwal lengkap dan pendaftaran tersedia di tautan bio kami.\n\n#Workshop #PelatihanKerja #KarierDigital #Surabaya',
  'Bingung cara bikin konten promosi yang rapi, menarik, dan tetap konsisten setiap minggu?\n\nIkuti sesi pelatihan bareng praktisi minggu ini di Makassar. Kita akan membahas cara menentukan pilar konten, membuat desain poster promosi yang enak dilihat, serta menyusun alur komunikasi agar audiens mau bertanya dan membeli.\n\nAjak rekan tim atau teman belajarmu. Pendaftaran dibuka lewat DM atau tautan di bio.\n\n#KontenKreatif #KelasOnline #PromosiDigital #Makassar',
  'Kesempatan belajar strategi media sosial, branding, dan optimasi penjualan dalam satu sesi terarah untuk peserta di Mamuju.\n\nDi kelas ini, kamu akan memahami bagaimana membangun citra usaha yang dipercaya pelanggan, membedakan konten edukasi dengan konten jualan, serta mengelola interaksi komentar secara lebih efektif.\n\nSegera amankan tempatmu lewat formulir pendaftaran di bio atau kontak admin pada poster.\n\n#SeminarDigital #Workshop #InfoPelatihan #Mamuju',
  'Biar usahamu makin mudah ditemukan pelanggan secara online, yuk ikuti kelas praktis ini bersama pelaku UMKM Yogyakarta.\n\nPembahasan mencakup optimasi profil bisnis, cara menulis deskripsi produk yang jelas, hingga strategi menjaga konsistensi konten tanpa menghabiskan banyak waktu setiap hari. Semua peserta juga mendapatkan e-sertifikat resmi dan materi rangkuman.\n\nDaftar lebih awal lewat tautan di bio agar tidak kehabisan kuota.\n\n#BisnisOnline #UMKMNaikKelas #Pelatihan #Yogyakarta',
  'Dari riset konten sampai eksekusi promosi, semua dibahas dengan bahasa sederhana dan studi kasus nyata untuk kamu di Bandung.\n\nKelas ini membantu kamu berhenti menebak-nebak konten apa yang perlu diunggah besok. Kamu akan pulang membawa kerangka kerja praktis, daftar ide konten, dan contoh evaluasi performa mingguan.\n\nCek syarat dan detail pendaftaran selengkapnya di bio kami.\n\n#BelajarDigital #KelasPraktis #Workshop #Bandung',
  'Tertarik meningkatkan kemampuan presentasi dan komunikasi bisnis agar lebih percaya diri saat bicara di depan klien?\n\nSesi pelatihan ini terbuka untuk umum di Semarang. Materi meliputi cara menyusun alur presentasi yang ringkas, teknik membuka pembicaraan, mengolah intonasi suara, dan menjawab pertanyaan sulit dengan tenang.\n\nHubungi admin melalui kontak pada poster atau klik tautan di bio untuk mendaftar.\n\n#PublicSpeaking #PengembanganDiri #Pelatihan #Semarang',
  'Satu sesi padat untuk membantu tim di Malang menyusun strategi konten media sosial yang rapi dan terukur.\n\nCocok untuk admin media sosial, pemilik usaha kecil, maupun komunitas yang ingin meningkatkan jangkauan akun secara organik. Kita juga akan membedah contoh konten yang efektif mendorong audiens melakukan pendaftaran atau pembelian.\n\nKuota terbatas agar sesi tanya jawab berjalan lancar. Daftar sekarang lewat bio.\n\n#SocialMediaMarketing #KelasKreatif #Workshop #Malang',
  'Jangan tunggu nanti untuk mulai mengasah skill yang dibutuhkan dunia kerja saat ini.\n\nPendaftaran kelas intensif terbaru di Medan sudah dibuka untuk mahasiswa, fresh graduate, dan pekerja yang ingin menambah kompetensi digital. Tersedia materi praktik, template kerja siap pakai, serta ruang diskusi langsung bersama pemateri.\n\nSimak jadwal lengkap dan lakukan pendaftaran lewat tautan di bio.\n\n#Bootcamp #SkillBaru #InfoSeminar #Medan',
  'Belajar teknik copywriting iklan yang jelas, jujur, dan persuasif untuk meningkatkan penjualan toko online di Mataram.\n\nKamu akan berlatih menulis headline yang langsung menangkap perhatian, menyusun keunggulan produk tanpa terdengar berlebihan, serta menutup caption dengan ajakan bertindak yang mudah diikuti pembaca.\n\nDaftar sekarang melalui formulir di bio sebelum pendaftaran ditutup.\n\n#Copywriting #IklanOnline #BisnisLokal #Mataram',
  'Pelatihan desain grafis dan pembuatan poster promosi khusus pemula di Denpasar.\n\nTidak perlu latar belakang desain sebelumnya. Kamu akan mempelajari aturan dasar tipografi, pemilihan warna yang nyaman dibaca, pengaturan jarak antar elemen, dan cara menata informasi acara supaya rapi dan mudah dipahami.\n\nPeserta langsung membawa pulang template siap pakai. Cek tautan di bio untuk daftar.\n\n#DesainGrafis #PosterPromosi #Workshop #Denpasar',
  'Kupas tuntas cara mengelola toko online di marketplace agar tampil lebih rapi dan dipercaya calon pembeli di Surabaya.\n\nMateri meliputi penulisan judul produk yang mudah dicari, penataan foto katalog, cara mengatur promo bundling yang sehat, serta tips membalas ulasan dan pertanyaan pelanggan secara cepat.\n\nAmankan kursimu hari ini lewat link pendaftaran di bio kami.\n\n#Marketplace #TokoOnline #UMKM #Surabaya',
  'Kelas editing video pendek untuk kebutuhan Reels dan TikTok bisnis segera dimulai di Makassar.\n\nKamu akan belajar cara menyusun hook tiga detik pertama, memotong klip agar ritme video enak ditonton, menambahkan teks yang terbaca jelas di layar HP, dan mengekspor video dengan kualitas tajam.\n\nPendaftaran masih dibuka. Hubungi narahubung pada poster atau daftar via bio.\n\n#VideoMarketing #Reels #KontenPromosi #Makassar',
  'Yuk pahami dasar SEO dan optimasi website supaya bisnis lokal di Mamuju makin sering muncul di hasil pencarian Google.\n\nKita akan membahas cara memilih kata kunci yang benar-benar dicari pelanggan, menata judul halaman, memperbaiki kecepatan akses dari HP, dan memantau pengunjung secara rutin.\n\nJangan lewatkan kesempatan ini. Daftar melalui tautan di bio sekarang.\n\n#SEO #WebsiteBisnis #DigitalMarketing #Mamuju',
  'Sesi fotografi produk cukup pakai smartphone dengan pencahayaan sederhana hadir kembali di Yogyakarta.\n\nPelatihan ini cocok untuk pemilik usaha kuliner, fashion, maupun kriya yang ingin foto katalognya terlihat bersih dan meyakinkan tanpa harus menyewa studio mahal. Peserta juga akan mempraktikkan sudut pengambilan gambar terbaik.\n\nKuota praktik terbatas. Daftar segera lewat formulir di bio.\n\n#FotoProduk #UMKM #KelasPraktis #Yogyakarta',
  'Pelatihan Meta Ads untuk membantu brand lokal di Bandung menjangkau target audiens yang tepat tanpa membuang anggaran.\n\nMulai dari pengaturan audiens berbasis lokasi dan minat, struktur kampanye yang rapi, membaca metrik dasar di Ads Manager, sampai kapan waktu terbaik mengganti materi iklan yang mulai jenuh.\n\nAmankan tempatmu sekarang lewat tautan pendaftaran di bio.\n\n#MetaAds #IklanBerbayar #BisnisOnline #Bandung',
  'Belajar mengelola keuangan usaha kecil dengan rapi memakai spreadsheet sederhana bersama peserta di Semarang.\n\nKamu akan mempraktikkan pencatatan arus kas harian, pemisahan uang usaha dan pribadi, perhitungan harga pokok penjualan, serta membaca laporan laba rugi bulanan tanpa istilah yang rumit.\n\nDaftar sekarang melalui link di bio atau kontak admin pada poster.\n\n#KeuanganUMKM #Spreadsheet #Pelatihan #Semarang',
  'Persiapkan diri menghadapi dunia kerja lewat workshop optimasi CV dan portofolio digital bersama mentor di Malang.\n\nKita akan membedah cara menyusun deskripsi pengalaman kerja agar menonjol, memilih proyek terbaik untuk portofolio, serta menghindari kesalahan umum yang sering membuat lamaran dilewati rekruter.\n\nTerbuka untuk pelajar tingkat akhir, mahasiswa, dan pencari kerja. Cek bio untuk daftar.\n\n#Karier #OptimasiCV #InfoWorkshop #Malang',
  'Pelatihan personal branding di Instagram dan LinkedIn agar profilmu lebih kredibel di mata klien maupun perusahaan di Medan.\n\nMateri mencakup penyusunan bio yang jelas, penentuan topik bahasan sesuai keahlian, cara menulis unggahan yang menunjukkan hasil kerja nyata, dan membangun jejaring profesional secara konsisten.\n\nPendaftaran tersedia di tautan bio. Kuota peserta terbatas.\n\n#PersonalBranding #LinkedIn #Instagram #Medan',
  'Rencanakan konten sebulan penuh lebih tenang dengan workshop content calendar untuk admin media sosial di Mataram.\n\nKamu tidak perlu lagi pusing memikirkan ide mendadak setiap pagi. Peserta akan belajar membagi tema mingguan, menjadwalkan konten kampanye, dan menyesuaikan caption untuk tiap platform.\n\nYuk ikut bersama rekan timmu. Info lengkap tersedia di bio kami.\n\n#ContentCalendar #MediaSosial #Workshop #Mataram',
  'Tingkatkan closing penjualan lewat teknik komunikasi WhatsApp Bisnis yang ramah dan terstruktur bagi tim di Denpasar.\n\nMulai dari cara menyambut chat pertama, menggali kebutuhan calon pembeli, menangani pertanyaan soal harga, hingga melakukan follow up yang sopan tanpa terasa memaksa.\n\nDaftar sekarang lewat tautan di bio atau hubungi admin.\n\n#WhatsAppBisnis #Closing #Penjualan #Denpasar',
  'Kelas UI/UX dasar untuk pemula di Surabaya yang ingin memahami alur desain aplikasi dan website secara runtut.\n\nKita akan mempelajari dasar riset pengguna, pembuatan wireframe sederhana, prinsip hierarki visual, dan cara menguji rancangan agar nyaman dipakai oleh pengunjung di layar HP maupun desktop.\n\nCocok untuk pemula maupun mahasiswa. Info pendaftaran ada di bio.\n\n#UIUXDesign #DesainAplikasi #Bootcamp #Surabaya',
  'Workshop branding dan identitas visual agar produk usaha lokal di Makassar tampil lebih profesional dan mudah diingat.\n\nMateri membahas cara menentukan karakter brand, merapikan palet warna dan font, memilih gaya foto produk, hingga memastikan seluruh materi promosi terlihat satu kesatuan.\n\nAmankan kursimu hari ini melalui formulir di bio kami.\n\n#Branding #IdentitasVisual #UMKM #Makassar',
  'Pemanfaatan AI untuk membantu pekerjaan administrasi, riset, dan penulisan konten harian hadir untuk peserta di Mamuju.\n\nKamu akan mempelajari cara menulis instruksi yang tepat agar hasil AI tetap relevan, akurat, dan tidak terdengar kaku, sekaligus menghemat waktu dalam menyusun laporan maupun draf komunikasi bisnis.\n\nDaftar segera lewat tautan di bio sebelum kuota kelas penuh.\n\n#Produktivitas #AI #Workshop #Mamuju',
  'Pelatihan Microsoft Excel dan administrasi perkantoran siap kerja di Yogyakarta lengkap dengan latihan studi kasus nyata.\n\nMulai dari rumus pengolahan data yang paling sering dipakai di kantor, pembuatan tabel rekap otomatis, filter data cepat, hingga cara menyajikan grafik laporan yang mudah dibaca pimpinan.\n\nTerbuka untuk umum dan dilengkapi e-sertifikat. Daftar lewat bio.\n\n#MicrosoftExcel #Administrasi #Pelatihan #Yogyakarta',
  'Bangun loyalitas pelanggan lewat strategi email marketing yang relevan dan tidak terasa mengganggu untuk brand di Bandung.\n\nPeserta akan belajar menyusun daftar pelanggan yang tertata, menulis subjek email yang mendorong pembaca membuka pesan, dan membuat alur sapaan otomatis untuk pelanggan baru maupun lama.\n\nInfo jadwal dan syarat pendaftaran bisa dicek melalui tautan di bio.\n\n#EmailMarketing #RetensiPelanggan #Bisnis #Bandung',
  'Seminar kewirausahaan muda dan strategi membangun usaha berkelanjutan hadir minggu ini di Semarang.\n\nSesi ini cocok untuk kamu yang sedang merintis usaha pertama maupun ingin mengembangkan bisnis yang sudah berjalan. Pembahasannya mencakup validasi produk, pengelolaan modal awal, dan mencari pelanggan pertama.\n\nKuota kursi terbatas. Segera daftarkan dirimu lewat tautan di bio.\n\n#Kewirausahaan #Startup #Seminar #Semarang',
  'Pelatihan keamanan siber dasar untuk pekerja kantor dan pengelola akun bisnis di Malang supaya data usaha tetap aman.\n\nKita akan membahas cara mengenali tautan penipuan, mengamankan akun media sosial dan email kerja dengan autentikasi ganda, serta kebiasaan aman saat berbagi file dan kata sandi dalam tim.\n\nAmankan tempatmu sekarang lewat tautan pendaftaran di bio.\n\n#KeamananSiber #LiterasiDigital #Workshop #Malang',
  'Belajar teknik negosiasi bisnis yang tenang, jelas, dan menguntungkan kedua pihak bersama praktisi di Medan.\n\nMateri mencakup persiapan sebelum bernegosiasi, cara menyampaikan penawaran harga dengan percaya diri, membaca keberatan klien, dan menyepakati kerja sama tertulis tanpa menimbulkan salah paham.\n\nInfo lengkap dan formulir pendaftaran tersedia di bio kami.\n\n#Negosiasi #Bisnis #Pelatihan #Medan',
  'Promo early bird kelas akhir pekan bersertifikat resmi di Mataram segera berakhir minggu ini.\n\nKalau kamu sibuk di hari kerja, jadwal akhir pekan ini dirancang agar kamu tetap bisa belajar secara santai dan fokus. Materi praktis, sesi tanya jawab terbuka, serta akses rekaman kelas sudah termasuk.\n\nJangan lewatkan harga khususnya. Daftar lewat tautan di bio sekarang.\n\n#EarlyBird #KelasAkhirPekan #Sertifikat #Mataram',
  'Optimasi Google Business Profile agar alamat, jam buka, dan ulasan usahamu di Denpasar makin mudah ditemukan pelanggan baru.\n\nBanyak calon pembeli mencari produk dan jasa langsung dari Google Maps. Di kelas ini kamu akan mempraktikkan pengisian kategori usaha, penataan foto lokasi, serta cara mengelola ulasan pelanggan dengan tepat.\n\nDaftar sekarang lewat tautan di bio atau kontak admin.\n\n#GoogleBusiness #SEOLokal #UMKM #Denpasar',
  'Workshop analisis data bisnis memakai spreadsheet untuk membantu pemilik usaha di Surabaya mengambil keputusan lebih tepat.\n\nPelajari cara merangkum data penjualan bulanan, mengenali produk paling diminati, melihat jam ramai pelanggan, dan menyusun laporan sederhana yang bisa langsung dipakai oleh tim.\n\nPendaftaran dibuka melalui formulir di bio kami.\n\n#AnalisisData #BisnisDigital #Workshop #Surabaya',
  'Pelatihan storytelling untuk kampanye promosi brand agar pesan iklan terasa lebih dekat dengan audiens di Makassar.\n\nDaripada sekadar menampilkan daftar harga, peserta diajak merangkai cerita di balik produk, manfaat nyata bagi pembeli, dan alasan mengapa audiens perlu mengambil keputusan hari ini.\n\nYuk ikut bersama rekan timmu. Cek link pendaftaran di bio.\n\n#Storytelling #KampanyeBrand #Marketing #Makassar',
  'Kelas dasar pembuatan website tanpa coding khusus pemilik usaha, freelancer, dan pelajar di Mamuju.\n\nKamu akan belajar menyiapkan halaman profil bisnis, menyusun bagian layanan dan testimoni, menambahkan tombol hubungi WhatsApp, serta memastikan tampilan web tetap nyaman dibuka lewat layar HP.\n\nCukup bawa laptop masing-masing. Daftar lewat tautan di bio.\n\n#Website #NoCode #Pelatihan #Mamuju',
  'Tingkatkan kualitas layanan pelanggan dengan teknik komunikasi yang solutif untuk tim CS dan frontliner di Yogyakarta.\n\nMateri membahas cara merespons keluhan dengan tenang, menyampaikan solusi yang jelas tanpa defensif, serta membangun standar pelayanan yang membuat pelanggan nyaman untuk kembali bertransaksi.\n\nAmankan kursi untuk dirimu atau timmu lewat tautan di bio.\n\n#CustomerService #Komunikasi #Workshop #Yogyakarta',
  'Workshop riset pasar dan analisis kompetitor agar produk barumu di Bandung lebih siap bersaing sejak hari pertama.\n\nKamu akan mempraktikkan cara memetakan kebutuhan calon pembeli, meninjau kekuatan dan celah penawaran kompetitor, lalu merumuskan nilai pembeda yang jelas untuk materi promosi.\n\nKuota peserta dibatasi. Info pendaftaran tersedia di bio.\n\n#RisetPasar #StrategiBisnis #Workshop #Bandung',
  'Pelatihan kepemimpinan dan manajemen tim efektif bagi supervisor, ketua komunitas, dan manajer muda di Semarang.\n\nKita akan membahas cara membagi tugas secara jelas, memberi umpan balik yang membangun, menjaga ritme rapat mingguan tetap singkat, dan menyelesaikan konflik kerja tanpa mengganggu target tim.\n\nHubungi admin pada poster atau daftar langsung lewat bio.\n\n#Leadership #ManajemenTim #Pelatihan #Semarang',
  'Belajar dasar videografi dan pengaturan pencahayaan konten untuk kebutuhan promosi harian pelaku usaha di Malang.\n\nDengan alat sederhana yang sudah kamu miliki, peserta akan mempraktikkan posisi lampu yang tepat, pengambilan gambar stabil, rekaman suara jernih, dan alur shooting cepat untuk kebutuhan konten mingguan.\n\nDaftar sekarang lewat tautan di bio sebelum kuota penuh.\n\n#Videografi #Lighting #KontenDigital #Malang',
  'Seminar transformasi digital untuk lembaga, sekolah, dan perusahaan di Medan agar alur kerja tim makin tertata.\n\nPembahasan mencakup pemanfaatan penyimpanan dokumen terpusat, penjadwalan pekerjaan bersama, evaluasi proses administrasi manual, dan langkah realistis memulai digitalisasi tanpa mengganggu aktivitas harian.\n\nSimak syarat dan jadwal lengkapnya di tautan bio kami.\n\n#TransformasiDigital #Seminar #Organisasi #Medan',
  'Kelas kolaborasi influencer lokal untuk membantu promosi produk dan acara di Mataram menjangkau audiens baru.\n\nPelajari cara memilih kreator yang audiensnya sesuai dengan produkmu, menyusun brief konten yang jelas, menegosiasikan skema kerja sama yang wajar, dan mengukur hasil kampanye setelah tayang.\n\nAmankan tempatmu sekarang lewat link pendaftaran di bio.\n\n#InfluencerMarketing #PromosiLokal #Workshop #Mataram',
  'Workshop pengembangan produk UMKM siap ekspor bersama mentor bisnis di Denpasar.\n\nMateri mencakup penyesuaian kualitas dan kemasan produk, kelengkapan informasi label, riset awal pasar tujuan, serta persiapan katalog digital untuk menarik minat calon mitra dagang luar negeri.\n\nInfo lengkap dan syarat pendaftaran bisa diakses di bio.\n\n#UMKMEkspor #PengembanganProduk #Pelatihan #Denpasar',
  'Pelatihan manajemen waktu dan produktivitas kerja untuk pekerja remote, freelancer, maupun mahasiswa aktif di Surabaya.\n\nKamu akan belajar memisahkan tugas mendesak dengan tugas penting, mengurangi gangguan notifikasi saat jam kerja fokus, dan menyusun daftar prioritas harian yang realistis.\n\nAjak teman belajarmu. Pendaftaran tersedia di tautan bio.\n\n#Produktivitas #ManajemenWaktu #Seminar #Surabaya',
  'Kelas intensif ilustrasi digital dan komposisi poster promosi untuk kreator muda dan desainer pemula di Makassar.\n\nPeserta diajak memahami keseimbangan ruang kosong, penempatan objek utama, pemilihan elemen pendukung yang seperlunya, serta cara mengekspor hasil desain agar tetap tajam saat diunggah ke Instagram.\n\nDaftar segera lewat tautan di bio atau hubungi admin.\n\n#IlustrasiDigital #DesainPoster #KelasKreatif #Makassar',
  'Bangun komunitas pelanggan yang aktif dan loyal lewat diskusi dan program rutin bersama pelaku brand di Mamuju.\n\nPelajari cara merawat komunikasi dua arah di grup maupun media sosial, membuat kegiatan berkala yang relevan bagi anggota, serta mengubah pelanggan puas menjadi penggerak rekomendasi alami.\n\nCek jadwal dan detail pendaftaran selengkapnya di bio.\n\n#Komunitas #BrandLokal #StrategiMarketing #Mamuju',
  'Workshop strategi peluncuran produk baru dari tahap persiapan hingga promosi hari pertama untuk tim bisnis di Yogyakarta.\n\nKita akan menyusun timeline pra-peluncuran, menyiapkan materi visual dan caption pendukung, merancang penawaran pembuka, dan memantau respons pelanggan selama minggu pertama.\n\nKuota kelas terbatas. Segera daftar lewat tautan di bio.\n\n#ProductLaunch #StrategiPromosi #Workshop #Yogyakarta',
  'Pelatihan otomatisasi tugas kantor harian memakai tools digital gratis bagi admin dan staf operasional di Bandung.\n\nKamu akan belajar mengurangi pekerjaan berulang seperti menyalin data antar formulir, mengirim pengingat jadwal otomatis, dan merapikan arsip file agar tim bisa fokus ke pekerjaan yang lebih bernilai.\n\nInfo pendaftaran lengkap tersedia di tautan bio kami.\n\n#Otomatisasi #ToolsDigital #Pelatihan #Bandung',
  'Seminar peluang karier di industri kreatif digital untuk pelajar, mahasiswa, dan pencari kerja di Semarang.\n\nKenali ragam peran yang paling banyak dicari mulai dari desainer konten, spesialis media sosial, copywriter, hingga analis kampanye, lengkap dengan peta belajar mandiri untuk memulainya.\n\nDaftar gratis atau early bird melalui tautan di bio sekarang.\n\n#KarierKreatif #IndustriDigital #Seminar #Semarang',
  'Paket pelatihan khusus tim perusahaan dan instansi di Malang dengan materi yang disesuaikan kebutuhan kerja internal.\n\nSeluruh sesi bisa dijalankan secara tatap muka maupun daring, lengkap dengan studi kasus sesuai bidang usaha organisasi, pendampingan praktik, dan sertifikat keikutsertaan resmi.\n\nHubungi narahubung pada poster atau cek tautan di bio untuk jadwal diskusi.\n\n#InHouseTraining #CorporateTraining #Pelatihan #Malang',
  'Pendaftaran kelas promosi digital dan pengelolaan konten bisnis di Medan masih dibuka untuk batch bulan ini.\n\nCocok untuk kamu yang ingin merapikan strategi promosi dari nol, meningkatkan kualitas tampilan feed Instagram, serta membangun alur pemasaran yang konsisten dan mudah dijalankan setiap minggu.\n\nHubungi narahubung pada poster atau daftar langsung lewat tautan di bio.\n\n#PromosiDigital #KelasBisnis #InfoPelatihan #Medan',
];

export function pickDifferent(list: string[], current: string): string {
  const options = list.filter((item) => item !== current);
  const pool = options.length > 0 ? options : list;
  return pool[Math.floor(Math.random() * pool.length)];
}

export function pickRandom(list: string[]): string {
  return list[Math.floor(Math.random() * list.length)];
}
