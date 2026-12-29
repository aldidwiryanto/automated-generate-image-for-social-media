import { NextResponse } from 'next/server';
import { testMetaConnection } from '@/lib/meta';
import { getUserFromRequest } from '@/lib/supabase';

export async function POST(request: Request) {
  const user = await getUserFromRequest(request);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { meta_access_token, ig_user_id } = await request.json();
  if (!meta_access_token || !ig_user_id) {
    return NextResponse.json(
      { ok: false, error: 'Meta Access Token dan Instagram Business ID wajib diisi.' },
      { status: 400 }
    );
  }

  const result = await testMetaConnection({
    accessToken: String(meta_access_token).trim(),
    igUserId: String(ig_user_id).trim(),
  });

  return NextResponse.json(result, { status: result.ok ? 200 : 400 });
}
