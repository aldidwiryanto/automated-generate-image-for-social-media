import { NextResponse } from 'next/server';
import { generateCaption, generateImage } from '@/lib/gemini';
import { getSupabaseAdmin, getUserFromRequest } from '@/lib/supabase';

function getTodayDateWIB(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

export async function POST(request: Request) {
  try {
    const user = await getUserFromRequest(request);
    const body = await request.json();
    const apiKey = String(body.gemini_api_key || '').trim();
    const topic = String(body.content_topic || 'Tips bisnis digital dan pemasaran online').trim();
    const style = String(body.image_style || 'Modern minimalist editorial illustration, clean lighting').trim();
    const citiesRaw = String(body.cities || 'Mataram, Mamuju, Denpasar, Makassar, Surabaya').trim();

    if (!apiKey) {
      return NextResponse.json(
        { error: 'Google Gemini API Key wajib diisi untuk preview.' },
        { status: 400 }
      );
    }

    const supabase = getSupabaseAdmin();
    const { data: cfg } = await supabase
      .from('user_configs')
      .select('city_index')
      .eq('user_id', user.id)
      .maybeSingle();

    const cityList = citiesRaw
      .split(',')
      .map((c) => c.trim())
      .filter(Boolean);
    const activeCities = cityList.length > 0 ? cityList : ['Jakarta'];
    const currentIndex = (cfg?.city_index ?? 0) % activeCities.length;
    const city = activeCities[currentIndex];
    const nextIndex = (currentIndex + 1) % activeCities.length;

    const [caption, generated] = await Promise.all([
      generateCaption({ apiKey, topic, city }),
      generateImage({ apiKey, topic, style, city }),
    ]);

    const today = getTodayDateWIB();
    const ext = generated.mimeType.includes('jpeg') ? 'jpg' : 'png';
    const filePath = `${user.id}/preview-${today}-${Date.now()}.${ext}`;
    let imageUrl: string | null = null;

    const { error: uploadError } = await supabase.storage
      .from('social-images')
      .upload(filePath, generated.buffer, {
        contentType: generated.mimeType,
        upsert: true,
      });

    if (!uploadError) {
      const { data: publicData } = supabase.storage.from('social-images').getPublicUrl(filePath);
      imageUrl = publicData.publicUrl;
    }

    await supabase.from('post_logs').insert({
      user_id: user.id,
      post_date: today,
      city,
      caption,
      image_prompt: generated.prompt,
      image_url: imageUrl,
      status: 'draft',
    });

    if (cfg) {
      await supabase
        .from('user_configs')
        .update({ city_index: nextIndex, updated_at: new Date().toISOString() })
        .eq('user_id', user.id);
    }

    const imageDataUrl = `data:${generated.mimeType};base64,${generated.buffer.toString('base64')}`;

    return NextResponse.json({
      city,
      caption,
      imageUrl,
      imageDataUrl,
      imagePrompt: generated.prompt,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Gagal membuat preview.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
