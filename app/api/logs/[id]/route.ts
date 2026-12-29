import { NextResponse } from 'next/server';
import { getSupabaseAdmin, getUserFromRequest } from '@/lib/supabase';

function extractStoragePath(imageUrl: string | null): string | null {
  if (!imageUrl) return null;
  const marker = '/storage/v1/object/public/social-images/';
  const idx = imageUrl.indexOf(marker);
  if (idx === -1) return null;
  return decodeURIComponent(imageUrl.slice(idx + marker.length));
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getUserFromRequest(request);
    const { id } = await context.params;
    const supabase = getSupabaseAdmin();

    const { data: existing, error: fetchError } = await supabase
      .from('post_logs')
      .select('id, image_url')
      .eq('id', id)
      .eq('user_id', user.id)
      .maybeSingle();

    if (fetchError) {
      return NextResponse.json({ error: fetchError.message }, { status: 500 });
    }
    if (!existing) {
      return NextResponse.json({ error: 'Gambar tidak ditemukan.' }, { status: 404 });
    }

    const storagePath = extractStoragePath(existing.image_url);
    if (storagePath) {
      await supabase.storage.from('social-images').remove([storagePath]);
    }

    const { error: deleteError } = await supabase
      .from('post_logs')
      .delete()
      .eq('id', id)
      .eq('user_id', user.id);

    if (deleteError) {
      return NextResponse.json({ error: deleteError.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true, id });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Gagal menghapus gambar.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
