import { NextResponse } from 'next/server';
import { generateImage } from '@/lib/gemini';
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
    const topic = String(body.content_topic || 'Modern digital business growth illustration').trim();
    const style = String(
      body.image_style || 'Modern minimalist editorial illustration, clean lighting, high contrast'
    ).trim();
    const enforceDailyLimit = Boolean(body.enforce_daily_limit ?? false);

    const supabase = getSupabaseAdmin();
    const today = getTodayDateWIB();

    if (enforceDailyLimit) {
      const { data: existing } = await supabase
        .from('post_logs')
        .select('id, image_url')
        .eq('user_id', user.id)
        .eq('post_date', today)
        .not('image_url', 'is', null)
        .limit(1);

      if (existing && existing.length > 0) {
        return NextResponse.json({
          skipped: true,
          message: 'Kuota harian (1 gambar/hari) sudah terpenuhi hari ini.',
          imageUrl: existing[0].image_url,
        });
      }
    }

    const generated = await generateImage({ topic, style, city: 'Indonesia' });

    const ext = generated.mimeType.includes('jpeg') ? 'jpg' : 'png';
    const filePath = `${user.id}/img-${today}-${Date.now()}.${ext}`;
    let imageUrl: string | null = null;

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
    imageUrl = publicData.publicUrl;

    await supabase.from('post_logs').insert({
      user_id: user.id,
      post_date: today,
      city: '-',
      caption: '-',
      image_prompt: generated.prompt,
      image_url: imageUrl,
      status: 'draft',
    });

    const imageDataUrl = `data:${generated.mimeType};base64,${generated.buffer.toString('base64')}`;

    return NextResponse.json({
      skipped: false,
      date: today,
      imageUrl,
      imageDataUrl,
      imagePrompt: generated.prompt,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Gagal generate gambar.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
