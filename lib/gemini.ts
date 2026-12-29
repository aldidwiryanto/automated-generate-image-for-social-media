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
  apiKey,
  topic,
  style,
  city,
}: {
  apiKey: string;
  topic: string;
  style: string;
  city: string;
}): Promise<{ buffer: Buffer; mimeType: string; prompt: string }> {
  const imagePrompt = `Create a square (1:1) social media visual about "${topic}" with subtle local inspiration from ${city}, Indonesia. Visual style: ${style}. Clean composition, no cluttered text.`;

  const res = await fetch(
    `${GEMINI_API_BASE}/gemini-3.1-flash-image:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: imagePrompt }] }],
        generationConfig: { responseModalities: ['IMAGE'] },
      }),
    }
  );

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error?.message || `Gemini image error (${res.status})`);
  }

  const parts = data?.candidates?.[0]?.content?.parts || [];
  const imagePart = parts.find((p: { inlineData?: { data?: string; mimeType?: string } }) => p.inlineData?.data);
  if (!imagePart?.inlineData?.data) {
    throw new Error('Gemini tidak mengembalikan data gambar.');
  }

  const buffer = Buffer.from(imagePart.inlineData.data, 'base64');
  const mimeType = imagePart.inlineData.mimeType || 'image/png';
  return { buffer, mimeType, prompt: imagePrompt };
}
