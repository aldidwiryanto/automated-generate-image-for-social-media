import sharp from 'sharp';

const GEMINI_API_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';

const FALLBACK_PALETTES = [
  { top: '#f4f8ff', mid: '#dbeafe', bottom: '#bfdbfe', glow: '#ffffff', wave: '#93c5fd', accent: '#fde047' },
  { top: '#f5f9ff', mid: '#e0f2fe', bottom: '#bae6fd', glow: '#ffffff', wave: '#7dd3fc', accent: '#facc15' },
  { top: '#f8fafc', mid: '#dbeafe', bottom: '#c7d2fe', glow: '#ffffff', wave: '#a5b4fc', accent: '#fde047' },
  { top: '#f0f7ff', mid: '#e0e7ff', bottom: '#bfdbfe', glow: '#f8fafc', wave: '#93c5fd', accent: '#fcd34d' },
];

async function buildStudioFallbackBackground(): Promise<Buffer> {
  const palette = FALLBACK_PALETTES[Math.floor(Math.random() * FALLBACK_PALETTES.length)];
  const shift = Math.floor(Math.random() * 140) - 70;
  const svg = `
<svg width="1080" height="1350" viewBox="0 0 1080 1350" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="fbBase" x1="0" y1="0" x2="0.85" y2="1">
      <stop offset="0%" stop-color="${palette.top}" />
      <stop offset="52%" stop-color="${palette.mid}" />
      <stop offset="100%" stop-color="${palette.bottom}" />
    </linearGradient>
    <radialGradient id="fbGlow" cx="50%" cy="40%" r="48%">
      <stop offset="0%" stop-color="${palette.glow}" stop-opacity="0.9" />
      <stop offset="100%" stop-color="${palette.mid}" stop-opacity="0" />
    </radialGradient>
    <radialGradient id="fbAccent" cx="${72 + Math.round(shift / 10)}%" cy="22%" r="36%">
      <stop offset="0%" stop-color="${palette.accent}" stop-opacity="0.18" />
      <stop offset="100%" stop-color="${palette.accent}" stop-opacity="0" />
    </radialGradient>
  </defs>
  <rect width="1080" height="1350" fill="url(#fbBase)" />
  <rect width="1080" height="1350" fill="url(#fbGlow)" />
  <rect width="1080" height="1350" fill="url(#fbAccent)" />
  <path d="M -80 ${520 + shift} C 260 ${380 - shift}, 680 ${640 + shift}, 1160 ${440 - shift} L 1160 1350 L -80 1350 Z" fill="${palette.wave}" fill-opacity="0.22" />
  <path d="M -80 ${720 - shift} C 320 ${580 + shift}, 740 ${820 - shift}, 1160 ${650 + shift} L 1160 1350 L -80 1350 Z" fill="${palette.wave}" fill-opacity="0.16" />
</svg>`;
  return sharp(Buffer.from(svg)).jpeg({ quality: 92, mozjpeg: true }).toBuffer();
}

export function buildSmartCaption({ topic, city }: { topic: string; city?: string }): string {
  const cleanTopic = topic.replace(/^poster\s+/i, '').trim() || 'pelatihan dan pengembangan skill digital';
  const loc = city && city !== '-' ? ` di ${city}` : '';
  const intros = [
    `Saatnya tingkatkan skill Anda lewat ${cleanTopic}${loc}!`,
    `Jangan lewatkan kesempatan mengikuti ${cleanTopic}${loc}.`,
    `Ingin makin siap bersaing di era digital? Yuk ikuti ${cleanTopic}${loc}!`,
    `Waktunya upgrade kompetensi Anda bersama ${cleanTopic}${loc}.`,
  ];
  const ctas = [
    'Kuota terbatas. Amankan kursi Anda sekarang lewat DM atau tautan di bio.',
    'Daftar sekarang sebelum kuota penuh. Info lengkap tersedia di bio.',
    'Ajak rekan atau tim Anda untuk ikut belajar bareng. Klik tautan di bio untuk pendaftaran.',
  ];
  const intro = intros[Math.floor(Math.random() * intros.length)];
  const cta = ctas[Math.floor(Math.random() * ctas.length)];
  const locTag = city && city !== '-' ? ` #${city.replace(/\s+/g, '')}` : '';
  return `${intro}\n\nMateri praktis, mudah dipahami, dan langsung bisa diterapkan untuk mendukung karir maupun bisnis Anda.\n\n${cta}\n\n#Pelatihan #Workshop #Seminar #SkillDigital #InfoPelatihan${locTag}`;
}

export async function generateCaption({
  apiKey,
  topic,
  city,
}: {
  apiKey: string;
  topic: string;
  city: string;
}): Promise<string> {
  const prompt = [
    `Tulis 1 caption Instagram berbahasa Indonesia yang lugas, natural, dan terasa ditulis langsung oleh admin penyelenggara acara (maksimal 100 kata).`,
    `Topik acara: ${topic}`,
    `Kota target: ${city}`,
    `Sebut nama kota "${city}" secara wajar di dalam kalimat, tutup dengan ajakan daftar yang spesifik dan 3-5 hashtag relevan.`,
    `Aturan ketat: jangan pakai tanda pisah panjang (em dash), jangan pakai emoji, jangan pakai markdown bold/italic, jangan pakai kalimat klise AI, dan jangan bungkus dengan tanda kutip.`,
  ].join('\n');

  const res = await fetch(
    `${GEMINI_API_BASE}/gemini-3.5-flash-lite:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.7 },
      }),
    }
  );

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error?.message || `Gemini caption error (${res.status})`);
  }

  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
  if (!text) throw new Error('Gemini tidak mengembalikan teks caption.');
  return text;
}

export async function generateImage({
  topic,
  style,
  city,
}: {
  apiKey?: string;
  topic: string;
  style: string;
  city: string;
}): Promise<{ buffer: Buffer; mimeType: string; prompt: string }> {
  const locationHint =
    city && city.toLowerCase() !== 'indonesia' ? `inspired by modern architecture in ${city} Indonesia, ` : '';
  const imagePrompt = `Full-bleed edge-to-edge abstract background wallpaper texture, ${locationHint}${style}, airy ice blue and crisp white flowing silk waves, soft atmospheric studio light beams, subtle warm gold light streak, seamless edge-to-edge gradient, strictly NO border, NO frame, NO white margin, NO paper mockup, NO people, NO person, NO human, NO face, NO portrait, NO silhouette, NO characters, NO text, NO letters, NO words, NO numbers, NO QR code, NO logos, NO watermark`;
  const seed = Math.floor(Math.random() * 1_000_000);
  const url = `https://image.pollinations.ai/prompt/${encodeURIComponent(imagePrompt)}?width=1080&height=1350&nologo=true&seed=${seed}`;

  let lastStatus = 0;
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const res = await fetch(url);
      if (res.ok) {
        const contentType = res.headers.get('content-type') || 'image/jpeg';
        const arrayBuffer = await res.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);
        if (buffer.length > 0) {
          return { buffer, mimeType: contentType, prompt: imagePrompt };
        }
      } else {
        lastStatus = res.status;
        const retryable = [429, 502, 503, 504].includes(res.status);
        if (!retryable || attempt === 2) break;
        await new Promise((resolve) => setTimeout(resolve, attempt * 1200));
      }
    } catch {
      lastStatus = 0;
      if (attempt === 2) break;
    }
  }

  console.warn(`[generateImage] Pollinations unavailable (${lastStatus || 'network'}), using studio fallback background.`);
  const fallbackBuffer = await buildStudioFallbackBackground();
  return {
    buffer: fallbackBuffer,
    mimeType: 'image/jpeg',
    prompt: `${imagePrompt} [studio-fallback]`,
  };
}
