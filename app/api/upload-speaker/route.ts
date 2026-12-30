import { NextResponse } from 'next/server';
import sharp from 'sharp';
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
    const original = formData.get('original');

    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'File foto narasumber tidak ditemukan.' }, { status: 400 });
    }

    if (file.size > 12 * 1024 * 1024) {
      return NextResponse.json({ error: 'Ukuran foto maksimal 12 MB.' }, { status: 400 });
    }

    const rawBuffer = Buffer.from(await file.arrayBuffer());
    const processedPng = await refineSpeakerCutout(rawBuffer);

    const supabase = getSupabaseAdmin();
    const stamp = Date.now();
    const filePath = `${user.id}/speaker-${stamp}.png`;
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

    let backgroundUrl = '';
    if (original instanceof File && original.size > 0 && original.size <= 14 * 1024 * 1024) {
      const origBuf = Buffer.from(await original.arrayBuffer());
      const normalizedBg = await sharp(origBuf)
        .rotate()
        .resize({ width: 1400, height: 1800, fit: 'inside', withoutEnlargement: true })
        .jpeg({ quality: 90, mozjpeg: true })
        .toBuffer();

      const bgPath = `${user.id}/speaker-bg-${stamp}.jpg`;
      const { error: bgUploadErr } = await supabase.storage
        .from('social-images')
        .upload(bgPath, normalizedBg, {
          contentType: 'image/jpeg',
          upsert: true,
        });

      if (!bgUploadErr) {
        const { data: bgData } = supabase.storage.from('social-images').getPublicUrl(bgPath);
        backgroundUrl = bgData.publicUrl;
      }
    }

    return NextResponse.json({ url: data.publicUrl, backgroundUrl });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Gagal mengunggah foto narasumber.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
