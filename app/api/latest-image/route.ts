import { NextResponse } from 'next/server';
import { getSupabaseAdmin, getUserFromRequest } from '@/lib/supabase';

export async function GET(request: Request) {
  try {
    const user = await getUserFromRequest(request);
    const supabase = getSupabaseAdmin();

    const { data, error } = await supabase
      .from('post_logs')
      .select('id, post_date, image_url, image_prompt, created_at')
      .eq('user_id', user.id)
      .not('image_url', 'is', null)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) {
      return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
    }

    if (!data) {
      return NextResponse.json(
        { ok: false, error: 'Belum ada gambar yang dihasilkan.' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      ok: true,
      id: data.id,
      date: data.post_date,
      imageUrl: data.image_url,
      prompt: data.image_prompt,
      createdAt: data.created_at,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Gagal mengambil gambar terbaru.';
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
