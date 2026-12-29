import { NextResponse } from 'next/server';
import { runAutoPostForUser } from '@/lib/autopost';
import { getSupabaseAdmin } from '@/lib/supabase';

export async function GET(request: Request) {
  const authHeader = request.headers.get('authorization');
  if (process.env.CRON_SECRET && authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const supabase = getSupabaseAdmin();
  const { data: configs, error } = await supabase
    .from('user_configs')
    .select('*')
    .eq('auto_post_enabled', true);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const results = [];
  for (const config of configs || []) {
    try {
      const res = await runAutoPostForUser(config);
      results.push({ user_id: config.user_id, ok: true, ...res });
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
