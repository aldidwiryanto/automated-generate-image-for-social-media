import { NextResponse } from 'next/server';
import sharp from 'sharp';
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

    if (file.size > 6 * 1024 * 1024) {
      return NextResponse.json({ error: 'Ukuran foto maksimal 6 MB.' }, { status: 400 });
    }

    const rawBuffer = Buffer.from(await file.arrayBuffer());
    const meta = await sharp(rawBuffer).metadata();

    let pipeline = sharp(rawBuffer).rotate().ensureAlpha();
    if (meta.hasAlpha) {
      pipeline = sharp(await pipeline.trim({ threshold: 4 }).png().toBuffer()).ensureAlpha();
    }

    const processedPng = await pipeline
      .resize({ width: 800, height: 1200, fit: 'inside', withoutEnlargement: true })
      .png({ compressionLevel: 9 })
      .toBuffer();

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
