import { NextResponse } from 'next/server';
import sharp from 'sharp';
import { processUploadedTemplate } from '@/lib/cutoutRefine';
import { analyzeTemplateBlueprintWithGemini } from '@/lib/gemini';
import type { CustomPosterTemplate } from '@/lib/presets';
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
    const formGeminiKey = String(formData.get('gemini_api_key') || '').trim();

    if (!(original instanceof File) || original.size === 0) {
      return NextResponse.json({ error: 'File template poster tidak ditemukan.' }, { status: 400 });
    }

    if (original.size > 14 * 1024 * 1024) {
      return NextResponse.json({ error: 'Ukuran file template maksimal 14 MB.' }, { status: 400 });
    }

    const supabase = getSupabaseAdmin();

    const [origBuf, cutoutBuf, cfgRow] = await Promise.all([
      original.arrayBuffer().then((ab) => Buffer.from(ab)),
      cutout instanceof File && cutout.size > 0 && cutout.size <= 14 * 1024 * 1024
        ? cutout.arrayBuffer().then((ab) => Buffer.from(ab))
        : Promise.resolve(null),
      formGeminiKey
        ? Promise.resolve(null)
        : supabase
            .from('user_configs')
            .select('gemini_api_key')
            .eq('user_id', user.id)
            .maybeSingle(),
    ]);

    const geminiKey =
      formGeminiKey ||
      String(cfgRow?.data?.gemini_api_key || '').trim() ||
      String(process.env.GEMINI_API_KEY || '').trim();

    // Prepare 1080x1350 fitted version first so Vision blueprint coordinates match 1:1 with the saved canvas
    const orientedOrig = await sharp(origBuf).rotate().toBuffer();
    const origMeta = await sharp(orientedOrig).metadata();
    const origRatio = (origMeta.width || 1080) / (origMeta.height || 1350);
    const isExact4x5 = Math.abs(origRatio - 0.8) <= 0.025;
    let fittedForVision: Buffer;
    if (isExact4x5) {
      fittedForVision = await sharp(orientedOrig)
        .resize(1080, 1350, { fit: 'fill', kernel: 'lanczos3' })
        .jpeg({ quality: 90 })
        .toBuffer();
    } else {
      const [blurred, inside] = await Promise.all([
        sharp(orientedOrig)
          .resize(1080, 1350, { fit: 'cover', position: 'center' })
          .blur(28)
          .modulate({ brightness: 0.96, saturation: 0.92 })
          .png()
          .toBuffer(),
        sharp(orientedOrig)
          .resize(1080, 1350, { fit: 'inside', kernel: 'lanczos3' })
          .png()
          .toBuffer({ resolveWithObject: true }),
      ]);
      fittedForVision = await sharp(blurred)
        .composite([
          {
            input: inside.data,
            left: Math.round((1080 - inside.info.width) / 2),
            top: Math.round((1350 - inside.info.height) / 2),
          },
        ])
        .jpeg({ quality: 90 })
        .toBuffer();
    }

    const blueprint = geminiKey
      ? await analyzeTemplateBlueprintWithGemini({
          apiKey: geminiKey,
          templateBuffer: fittedForVision,
        }).catch(() => null)
      : null;

    const processed = await processUploadedTemplate(origBuf, cutoutBuf, blueprint);

    const stamp = Date.now();
    const id = `tpl-${stamp}`;
    const fullPath = `${user.id}/templates/${id}.jpg`;
    const origPath = `${user.id}/templates/${id}-orig.jpg`;
    const thumbPath = `${user.id}/templates/${id}-thumb.jpg`;

    const [fullUpload, origUpload, thumbUpload] = await Promise.all([
      supabase.storage.from('social-images').upload(fullPath, processed.fullBuffer, {
        contentType: 'image/jpeg',
        upsert: true,
      }),
      supabase.storage.from('social-images').upload(origPath, processed.originalFittedBuffer, {
        contentType: 'image/jpeg',
        upsert: true,
      }),
      supabase.storage.from('social-images').upload(thumbPath, processed.thumbBuffer, {
        contentType: 'image/jpeg',
        upsert: true,
      }),
    ]);

    if (fullUpload.error) {
      throw new Error(`Gagal menyimpan template: ${fullUpload.error.message}`);
    }

    const { data: fullUrlData } = supabase.storage.from('social-images').getPublicUrl(fullPath);
    const origUrl = origUpload.error
      ? fullUrlData.publicUrl
      : supabase.storage.from('social-images').getPublicUrl(origPath).data.publicUrl;
    const previewUrl = thumbUpload.error
      ? origUrl
      : supabase.storage.from('social-images').getPublicUrl(thumbPath).data.publicUrl;

    const template: CustomPosterTemplate = {
      id,
      name: sanitizeTemplateName(rawName || original.name, 1),
      image_url: fullUrlData.publicUrl,
      original_image_url: origUrl,
      preview_url: previewUrl,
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
      ...(blueprint ? { blueprint } : {}),
      created_at: new Date().toISOString(),
    };

    return NextResponse.json({
      template,
      isExact4x5: processed.isExact4x5,
      originalSize: processed.originalSize,
      personRemoved: processed.personRemoved,
      blueprintMapped: Boolean(blueprint),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Gagal memproses template poster.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
