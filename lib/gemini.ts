const GEMINI_API_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';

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
    `Buat 1 caption media sosial (Instagram) berbahasa Indonesia yang menarik, natural, dan ringkas (maksimal 120 kata).`,
    `Topik utama: ${topic}`,
    `Kota target hari ini: ${city}`,
    `Sertakan nama kota "${city}" secara natural di dalam kalimat, akhiri dengan ajakan bertindak (CTA) singkat dan 3-5 hashtag relevan.`,
    `Jangan gunakan markdown bold/italic atau tanda kutip pembungkus.`,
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
    city && city.toLowerCase() !== 'indonesia' ? `subtle local inspiration from ${city} Indonesia, ` : '';
  const imagePrompt = `Square social media visual about ${topic}, ${locationHint}${style}, clean composition, no text`;
  const seed = Math.floor(Math.random() * 1_000_000);
  const url = `https://image.pollinations.ai/prompt/${encodeURIComponent(imagePrompt)}?width=1024&height=1024&nologo=true&seed=${seed}`;

  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Pollinations image error (${res.status})`);
  }

  const contentType = res.headers.get('content-type') || 'image/jpeg';
  const arrayBuffer = await res.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);
  if (buffer.length === 0) {
    throw new Error('Provider gambar mengembalikan file kosong.');
  }

  return { buffer, mimeType: contentType, prompt: imagePrompt };
}
