import { NextResponse } from 'next/server';
import { generateCaption, generateImage } from '@/lib/gemini';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const apiKey = String(body.gemini_api_key || '').trim();
    const topic = String(body.content_topic || 'Tips bisnis digital dan pemasaran online').trim();
    const style = String(body.image_style || 'Modern minimalist editorial illustration, clean lighting').trim();
    const citiesRaw = String(body.cities || 'Mataram, Mamuju, Denpasar').trim();

    if (!apiKey) {
      return NextResponse.json(
        { error: 'Google Gemini API Key wajib diisi untuk preview.' },
        { status: 400 }
      );
    }

    const cityList = citiesRaw
      .split(',')
      .map((c) => c.trim())
      .filter(Boolean);
    const city = cityList[0] || 'Jakarta';

    const [caption, generated] = await Promise.all([
      generateCaption({ apiKey, topic, city }),
      generateImage({ apiKey, topic, style, city }),
    ]);

    const imageDataUrl = `data:${generated.mimeType};base64,${generated.buffer.toString('base64')}`;

    return NextResponse.json({
      city,
      caption,
      imageDataUrl,
      imagePrompt: generated.prompt,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Gagal membuat preview.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
