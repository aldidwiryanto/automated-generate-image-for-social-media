import { NextResponse } from 'next/server';
import { buildSmartCaption, generateCaption, generateImage } from '@/lib/gemini';
import { DAILY_IMAGE_LIMIT } from '@/lib/presets';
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
    const body = await request.json().catch(() => ({}));
    const topic = String(
      body.content_topic || 'Poster pelatihan digital marketing untuk pemula dan UMKM'
    ).trim();
    const style = String(
      body.image_style || 'Modern corporate training poster aesthetic, clean geometric layout, bold blue and white palette'
    ).trim();
    const enforceDailyLimit = Boolean(body.enforce_daily_limit ?? false);

    const supabase = getSupabaseAdmin();
    const today = getTodayDateWIB();

    if (enforceDailyLimit) {
      const { count } = await supabase
        .from('post_logs')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', user.id)
        .eq('post_date', today)
        .not('image_url', 'is', null);

      if ((count ?? 0) >= DAILY_IMAGE_LIMIT) {
        return NextResponse.json({
          skipped: true,
          message: `Kuota harian (${DAILY_IMAGE_LIMIT} gambar/hari) sudah terpenuhi hari ini.`,
        });
      }
    }

    const { data: cfg } = await supabase
      .from('user_configs')
      .select('gemini_api_key, cities, city_index')
      .eq('user_id', user.id)
      .maybeSingle();

    const geminiApiKey = String(body.gemini_api_key || cfg?.gemini_api_key || '').trim();
    const cityList = String(cfg?.cities || 'Mataram, Mamuju, Denpasar, Makassar, Surabaya')
      .split(',')
      .map((c) => c.trim())
      .filter(Boolean);
    const activeCities = cityList.length > 0 ? cityList : ['Indonesia'];
    const currentIndex = (cfg?.city_index ?? 0) % activeCities.length;
    const city = activeCities[currentIndex];
    const nextIndex = (currentIndex + 1) % activeCities.length;

    const captionPromise = geminiApiKey
      ? generateCaption({ apiKey: geminiApiKey, topic, city }).catch(() =>
          buildSmartCaption({ topic, city })
        )
      : Promise.resolve(buildSmartCaption({ topic, city }));

    const [generated, caption] = await Promise.all([
      generateImage({ topic, style, city }),
      captionPromise,
    ]);

    const ext = generated.mimeType.includes('jpeg') ? 'jpg' : 'png';
    const filePath = `${user.id}/img-${today}-${Date.now()}.${ext}`;
    const { error: uploadError } = await supabase.storage
      .from('social-images')
      .upload(filePath, generated.buffer, {
        contentType: generated.mimeType,
        upsert: true,
      });

    if (uploadError) {
      throw new Error(`Gagal upload gambar ke Supabase Storage: ${uploadError.message}`);
    }

    const { data: publicData } = supabase.storage.from('social-images').getPublicUrl(filePath);
    const imageUrl = publicData.publicUrl;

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
      skipped: false,
      date: today,
      city,
      caption,
      imageUrl,
      imageDataUrl,
      imagePrompt: generated.prompt,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Gagal generate gambar & caption.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
