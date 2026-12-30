import { NextResponse } from 'next/server';
import { getSupabaseAdmin, getUserFromRequest } from '@/lib/supabase';

export async function GET(request: Request) {
  const user = await getUserFromRequest(request);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('user_configs')
    .select('*')
    .eq('user_id', user.id)
    .maybeSingle();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ config: data });
}

export async function POST(request: Request) {
  const user = await getUserFromRequest(request);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await request.json();
  const supabase = getSupabaseAdmin();

  const { data: existing } = await supabase
    .from('user_configs')
    .select('*')
    .eq('user_id', user.id)
    .maybeSingle();

  const payload = {
    user_id: user.id,
    meta_access_token:
      body.meta_access_token !== undefined
        ? String(body.meta_access_token).trim()
        : existing?.meta_access_token || '',
    ig_user_id:
      body.ig_user_id !== undefined
        ? String(body.ig_user_id).trim()
        : existing?.ig_user_id || '',
    gemini_api_key:
      body.gemini_api_key !== undefined
        ? String(body.gemini_api_key).trim()
        : existing?.gemini_api_key || '',
    content_topic:
      body.content_topic !== undefined
        ? String(body.content_topic).trim()
        : existing?.content_topic || 'Poster pelatihan digital marketing untuk pemula dan UMKM',
    image_style:
      body.image_style !== undefined
        ? String(body.image_style).trim()
        : existing?.image_style || 'Modern corporate training poster aesthetic, clean geometric layout, bold blue and white palette',
    cities:
      body.cities !== undefined
        ? String(body.cities).trim()
        : existing?.cities || 'Mataram, Mamuju, Denpasar, Makassar, Surabaya',
    auto_post_enabled:
      body.auto_post_enabled !== undefined
        ? Boolean(body.auto_post_enabled)
        : Boolean(existing?.auto_post_enabled ?? true),
    schedule_hour:
      body.schedule_hour !== undefined
        ? Math.min(23, Math.max(0, Number(body.schedule_hour) || 9))
        : (existing?.schedule_hour ?? 9),
    poster_meta:
      body.poster_meta !== undefined
        ? { ...(existing?.poster_meta || {}), ...(body.poster_meta || {}) }
        : (existing?.poster_meta || {}),
    updated_at: new Date().toISOString(),
  };

  const { data, error } = await supabase
    .from('user_configs')
    .upsert(payload, { onConflict: 'user_id' })
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ config: data });
}
