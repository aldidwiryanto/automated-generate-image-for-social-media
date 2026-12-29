import { NextResponse } from 'next/server';
import { generateImage } from '@/lib/gemini';
import { getSupabaseAdmin } from '@/lib/supabase';

function getTodayDateWIB(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

export async function GET(request: Request) {
  const authHeader = request.headers.get('authorization');
  if (process.env.CRON_SECRET && authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const supabase = getSupabaseAdmin();
  const today = getTodayDateWIB();

  const { data: configs, error } = await supabase
    .from('user_configs')
    .select('user_id, content_topic, image_style')
    .eq('auto_post_enabled', true);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const results = [];
  for (const config of configs || []) {
    try {
      const { data: existing } = await supabase
        .from('post_logs')
        .select('id, image_url')
        .eq('user_id', config.user_id)
        .eq('post_date', today)
        .not('image_url', 'is', null)
        .limit(1);

      if (existing && existing.length > 0) {
        results.push({ user_id: config.user_id, ok: true, skipped: true });
        continue;
      }

      const generated = await generateImage({
        topic: config.content_topic || 'Modern digital business growth illustration',
        style: config.image_style || 'Modern minimalist editorial illustration, clean lighting',
        city: 'Indonesia',
      });

      const ext = generated.mimeType.includes('jpeg') ? 'jpg' : 'png';
      const filePath = `${config.user_id}/daily-${today}-${Date.now()}.${ext}`;
      const { error: uploadError } = await supabase.storage
        .from('social-images')
        .upload(filePath, generated.buffer, {
          contentType: generated.mimeType,
          upsert: true,
        });

      if (uploadError) throw new Error(uploadError.message);

      const { data: publicData } = supabase.storage.from('social-images').getPublicUrl(filePath);

      await supabase.from('post_logs').insert({
        user_id: config.user_id,
        post_date: today,
        city: '-',
        caption: '-',
        image_prompt: generated.prompt,
        image_url: publicData.publicUrl,
        status: 'draft',
      });

      results.push({ user_id: config.user_id, ok: true, skipped: false, imageUrl: publicData.publicUrl });
    } catch (err) {
      results.push({
        user_id: config.user_id,
        ok: false,
        error: err instanceof Error ? err.message : 'Unknown error',
      });
    }
  }

  return NextResponse.json({ processed: results.length, results });
}
