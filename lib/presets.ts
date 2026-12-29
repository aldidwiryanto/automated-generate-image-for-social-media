export const DAILY_IMAGE_LIMIT = 10;

export const TOPIC_PRESETS = [
  'Tips bisnis digital dan pemasaran online',
  'Strategi promosi UMKM agar makin dikenal',
  'Panduan membangun brand yang dipercaya pelanggan',
  'Optimasi konten media sosial untuk meningkatkan penjualan',
  'Ide layanan kreatif untuk bisnis lokal di era digital',
  'Pentingnya website profesional untuk pertumbuhan usaha',
  'Tips melayani pelanggan online dengan cepat dan ramah',
  'Cara memanfaatkan tren digital untuk menjangkau pasar baru',
];

export const STYLE_PRESETS = [
  'Modern minimalist editorial illustration, clean lighting, high contrast',
  'Isometric 3D clay render, soft studio lighting, sleek pastel palette',
  'Vibrant flat vector illustration, bold geometric shapes, crisp composition',
  'Premium commercial studio photography aesthetic, soft shadows, clean background',
  'Warm modern magazine collage style, subtle grain texture, balanced layout',
  'Sleek futuristic glassmorphism aesthetic, subtle blue and teal glow, minimalist',
  'Clean Scandinavian lifestyle illustration, airy composition, natural tones',
  'Bold minimalist poster art, sharp focal object, negative space',
];

export function pickDifferent(list: string[], current: string): string {
  const options = list.filter((item) => item !== current);
  const pool = options.length > 0 ? options : list;
  return pool[Math.floor(Math.random() * pool.length)];
}

export function pickRandom(list: string[]): string {
  return list[Math.floor(Math.random() * list.length)];
}
