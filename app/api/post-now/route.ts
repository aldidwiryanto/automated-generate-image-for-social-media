import { NextResponse } from 'next/server';
import { runAutoPostForUser } from '@/lib/autopost';
import { getSupabaseAdmin, getUserFromRequest } from '@/lib/supabase';

export async function POST(request: Request) {
  const user = await getUserFromRequest(request);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const supabase = getSupabaseAdmin();
  const { data: config, error } = await supabase
    .from('user_configs')
    .select('*')
    .eq('user_id', user.id)
    .maybeSingle();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  if (!config) {
    return NextResponse.json(
      { error: 'Simpan konfigurasi terlebih dahulu sebelum posting.' },
      { status: 400 }
    );
  }

  try {
    const result = await runAutoPostForUser(config);
    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Gagal memproses auto-post.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
