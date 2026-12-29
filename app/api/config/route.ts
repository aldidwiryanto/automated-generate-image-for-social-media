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

  const payload = {
    user_id: user.id,
    meta_access_token: String(body.meta_access_token || '').trim(),
    ig_user_id: String(body.ig_user_id || '').trim(),
    gemini_api_key: String(body.gemini_api_key || '').trim(),
    content_topic: String(body.content_topic || 'Tips bisnis digital dan pemasaran online').trim(),
    image_style: String(body.image_style || 'Modern minimalist editorial illustration, clean lighting').trim(),
    cities: String(body.cities || 'Mataram, Mamuju, Denpasar, Makassar, Surabaya').trim(),
    auto_post_enabled: Boolean(body.auto_post_enabled ?? true),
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
