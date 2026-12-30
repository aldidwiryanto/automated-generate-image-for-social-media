import { NextResponse } from 'next/server';
import { publishInstagramPost } from '@/lib/meta';
import { getSupabaseAdmin, getUserFromRequest } from '@/lib/supabase';

export async function POST(request: Request) {
  try {
    const user = await getUserFromRequest(request);
    const body = await request.json();
    const imageUrl = String(body.imageUrl || '').trim();
    const caption = String(
      body.caption || 'Informasi pelatihan dan pengembangan skill digital terbaru. #Pelatihan #Workshop #DigitalMarketing'
    ).trim();
    const logId = body.logId ? String(body.logId).trim() : '';

    if (!imageUrl) {
      return NextResponse.json({ error: 'URL gambar wajib diisi.' }, { status: 400 });
    }

    const supabase = getSupabaseAdmin();
    const { data: config, error: cfgErr } = await supabase
      .from('user_configs')
      .select('meta_access_token, ig_user_id')
      .eq('user_id', user.id)
      .maybeSingle();

    if (cfgErr) return NextResponse.json({ error: cfgErr.message }, { status: 500 });
    if (!config?.meta_access_token || !config?.ig_user_id) {
      return NextResponse.json(
        { error: 'Isi dan simpan Meta Access Token & Instagram Business ID terlebih dahulu.' },
        { status: 400 }
      );
    }

    const { mediaId } = await publishInstagramPost({
      accessToken: config.meta_access_token,
      igUserId: config.ig_user_id,
      imageUrl,
      caption,
    });

    if (logId) {
      await supabase
        .from('post_logs')
        .update({ status: 'published', ig_media_id: mediaId, caption, error_message: null })
        .eq('id', logId)
        .eq('user_id', user.id);
    }

    return NextResponse.json({ ok: true, mediaId });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Gagal mempublish ke Instagram.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
