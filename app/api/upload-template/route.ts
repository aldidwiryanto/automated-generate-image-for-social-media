import { NextResponse } from 'next/server';
import sharp from 'sharp';
import { processUploadedTemplate } from '@/lib/cutoutRefine';
import { renderPosterOverlay } from '@/lib/posterTemplate';
import { DEFAULT_POSTER_META, type CustomPosterTemplate } from '@/lib/presets';
import { getSupabaseAdmin, getUserFromRequest } from '@/lib/supabase';

export const maxDuration = 60;

function sanitizeTemplateName(raw: string, fallbackIndex: number): string {
  const cleaned = raw
    .replace(/\.[^.]+$/, '')
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return `Template Kustom ${fallbackIndex}`;
  return cleaned.length > 26 ? `${cleaned.slice(0, 26).trim()}` : cleaned;
}

export async function POST(request: Request) {
  try {
    const user = await getUserFromRequest(request);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const formData = await request.formData();
    const original = formData.get('original');
    const cutout = formData.get('cutout');
    const rawName = String(formData.get('name') || '');

    if (!(original instanceof File) || original.size === 0) {
      return NextResponse.json({ error: 'File template poster tidak ditemukan.' }, { status: 400 });
    }

    if (original.size > 14 * 1024 * 1024) {
      return NextResponse.json({ error: 'Ukuran file template maksimal 14 MB.' }, { status: 400 });
    }

    const origBuf = Buffer.from(await original.arrayBuffer());
    const cutoutBuf =
      cutout instanceof File && cutout.size > 0 && cutout.size <= 14 * 1024 * 1024
        ? Buffer.from(await cutout.arrayBuffer())
        : null;

    const processed = await processUploadedTemplate(origBuf, cutoutBuf);

    const supabase = getSupabaseAdmin();
    const stamp = Date.now();
    const id = `tpl-${stamp}`;
    const fullPath = `${user.id}/templates/${id}.jpg`;
    const thumbPath = `${user.id}/templates/${id}-thumb.jpg`;

    const templateBase: CustomPosterTemplate = {
      id,
      name: sanitizeTemplateName(rawName || original.name, 1),
      image_url: '',
      preview_url: '',
      fit_mode: processed.fitMode,
      original_size: processed.originalSize,
      person_removed: processed.personRemoved,
      top_is_dark: processed.topIsDark,
      bottom_is_dark: processed.bottomIsDark,
      top_bg_hex: processed.topBgHex,
      bottom_bg_hex: processed.bottomBgHex,
      top_has_content: processed.topHasContent,
      bottom_has_content: processed.bottomHasContent,
      brand_hex: processed.brandHex,
      brand_dark_hex: processed.brandDarkHex,
      accent_hex: processed.accentHex,
      bottom_style: processed.bottomStyle,
      created_at: new Date().toISOString(),
    };

    // Render a real, razor-sharp 400x500 poster preview using the cleaned template & extracted brand colors
    let realPreviewThumb = processed.thumbBuffer;
    try {
      const previewPoster = await renderPosterOverlay({
        backgroundBuffer: processed.fullBuffer,
        meta: {
          ...DEFAULT_POSTER_META,
          label_atas: 'PELATIHAN SKILL SIAP KERJA',
          judul_acara: 'MASTERCLASS AI',
          subjudul: 'Pelatihan Digital Marketing & Konten Promosi',
          narasumber_1: 'Nama Narasumber | Pemateri',
          foto_narasumber: 'none',
          template_id: `custom:${id}`,
          custom_templates: [templateBase],
        },
        templateOverride: `custom:${id}`,
      });
      realPreviewThumb = await sharp(previewPoster.buffer)
        .resize(400, 500, { fit: 'cover', kernel: 'lanczos3' })
        .jpeg({ quality: 86, mozjpeg: true })
        .toBuffer();
    } catch {
      // Fall back to cleaned raw thumbnail if preview render fails
    }

    const [fullUpload, thumbUpload] = await Promise.all([
      supabase.storage.from('social-images').upload(fullPath, processed.fullBuffer, {
        contentType: 'image/jpeg',
        upsert: true,
      }),
      supabase.storage.from('social-images').upload(thumbPath, realPreviewThumb, {
        contentType: 'image/jpeg',
        upsert: true,
      }),
    ]);

    if (fullUpload.error) {
      throw new Error(`Gagal menyimpan template: ${fullUpload.error.message}`);
    }

    const { data: fullUrlData } = supabase.storage.from('social-images').getPublicUrl(fullPath);
    const previewUrl = thumbUpload.error
      ? fullUrlData.publicUrl
      : supabase.storage.from('social-images').getPublicUrl(thumbPath).data.publicUrl;

    const template: CustomPosterTemplate = {
      ...templateBase,
      image_url: fullUrlData.publicUrl,
      preview_url: previewUrl,
    };

    return NextResponse.json({
      template,
      isExact4x5: processed.isExact4x5,
      originalSize: processed.originalSize,
      personRemoved: processed.personRemoved,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Gagal memproses template poster.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
