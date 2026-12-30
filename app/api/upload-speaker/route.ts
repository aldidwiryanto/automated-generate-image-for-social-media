import { NextResponse } from 'next/server';
import { refineSpeakerCutout } from '@/lib/cutoutRefine';
import { getSupabaseAdmin, getUserFromRequest } from '@/lib/supabase';

export async function POST(request: Request) {
  try {
    const user = await getUserFromRequest(request);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const formData = await request.formData();
    const file = formData.get('file');
    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'File foto narasumber tidak ditemukan.' }, { status: 400 });
    }

    if (file.size > 12 * 1024 * 1024) {
      return NextResponse.json({ error: 'Ukuran foto maksimal 12 MB.' }, { status: 400 });
    }

    const rawBuffer = Buffer.from(await file.arrayBuffer());
    const processedPng = await refineSpeakerCutout(rawBuffer);

    const supabase = getSupabaseAdmin();
    const filePath = `${user.id}/speaker-${Date.now()}.png`;
    const { error: uploadError } = await supabase.storage
      .from('social-images')
      .upload(filePath, processedPng, {
        contentType: 'image/png',
        upsert: true,
      });

    if (uploadError) {
      throw new Error(uploadError.message);
    }

    const { data } = supabase.storage.from('social-images').getPublicUrl(filePath);
    return NextResponse.json({ url: data.publicUrl });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Gagal mengunggah foto narasumber.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
