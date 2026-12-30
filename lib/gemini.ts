const GEMINI_API_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';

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
  const imagePrompt = `Abstract vertical 4:5 official training poster background texture, ${locationHint}${style}, airy ice blue and crisp white studio backdrop with subtle layered fluid geometric waves, soft architectural light beams, subtle warm gold accent line, clean bright open center and top space, pure abstract graphic backdrop only, strictly NO people, NO person, NO human, NO face, NO portrait, NO silhouette, NO characters, NO text, NO letters, NO words, NO numbers, NO QR code, NO logos, NO watermark`;
  const seed = Math.floor(Math.random() * 1_000_000);
  const url = `https://image.pollinations.ai/prompt/${encodeURIComponent(imagePrompt)}?width=1080&height=1350&nologo=true&seed=${seed}`;

  let lastStatus = 0;
  for (let attempt = 1; attempt <= 3; attempt++) {
    const res = await fetch(url);
    if (res.ok) {
      const contentType = res.headers.get('content-type') || 'image/jpeg';
      const arrayBuffer = await res.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      if (buffer.length > 0) {
        return { buffer, mimeType: contentType, prompt: imagePrompt };
      }
      throw new Error('Provider gambar mengembalikan file kosong.');
    }

    lastStatus = res.status;
    const retryable = [429, 502, 503, 504].includes(res.status);
    if (!retryable || attempt === 3) break;
    await new Promise((resolve) => setTimeout(resolve, attempt * 1500));
  }

  throw new Error(
    `Server gambar (Pollinations.ai) sedang sibuk (${lastStatus}). Silakan coba klik Generate lagi beberapa saat lagi.`
  );
}
