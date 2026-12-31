import { NextResponse } from 'next/server';
import {
  buildSmartCaption,
  editPosterWithGemini,
  generateCaption,
  generateImage,
} from '@/lib/gemini';
import {
  DEFAULT_POSTER_META,
  LEGACY_DEFAULT_SPEAKER_1,
  type PosterMeta,
  loadOriginalPhotoBackdrop,
  renderPosterOverlay,
  resolveActivePosterTemplate,
} from '@/lib/posterTemplate';
import { DAILY_IMAGE_LIMIT, applyCityHashtag } from '@/lib/presets';
import { getSupabaseAdmin, getUserFromRequest } from '@/lib/supabase';

export const maxDuration = 60;

function getTodayDateWIB(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

function buildPosterMeta(
  saved: Partial<PosterMeta> | null | undefined,
  incoming: Partial<PosterMeta> | null | undefined,
  topic: string
): PosterMeta {
  const merged = { ...DEFAULT_POSTER_META, ...(saved || {}), ...(incoming || {}) };
  if (!merged.narasumber_1 || merged.narasumber_1.trim() === LEGACY_DEFAULT_SPEAKER_1) {
    merged.narasumber_1 = DEFAULT_POSTER_META.narasumber_1;
  }
  if (!incoming?.subjudul && !saved?.subjudul && topic) {
    merged.subjudul = topic.replace(/^poster\s+/i, '').trim();
  }
  return merged;
}

export async function POST(request: Request) {
  try {
    const user = await getUserFromRequest(request);
    const body = await request.json().catch(() => ({}));
    const topic = String(
      body.content_topic || 'Poster pelatihan digital marketing untuk pemula dan UMKM'
    ).trim();
    const style = String(
      body.image_style ||
        'Official campus training poster aesthetic, light blue and white soft wavy texture, curved line accents, subtle yellow highlight, clean studio lighting'
    ).trim();
    const enforceDailyLimit = Boolean(body.enforce_daily_limit ?? false);

    const supabase = getSupabaseAdmin();
    const today = getTodayDateWIB();

    if (enforceDailyLimit) {
      const { count } = await supabase
        .from('post_logs')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', user.id)
        .eq('post_date', today)
        .not('image_url', 'is', null);

      if ((count ?? 0) >= DAILY_IMAGE_LIMIT) {
        return NextResponse.json({
          skipped: true,
          message: `Kuota harian (${DAILY_IMAGE_LIMIT} gambar/hari) sudah terpenuhi hari ini.`,
        });
      }
    }

    const { data: cfg } = await supabase
      .from('user_configs')
      .select('gemini_api_key, cities, city_index, poster_meta')
      .eq('user_id', user.id)
      .maybeSingle();

    const geminiApiKey = String(body.gemini_api_key || cfg?.gemini_api_key || '').trim();
    const cityList = String(cfg?.cities || 'Mataram, Mamuju, Denpasar, Makassar, Surabaya')
      .split(',')
      .map((c) => c.trim())
      .filter(Boolean);
    const activeCities = cityList.length > 0 ? cityList : ['Indonesia'];
    const currentIndex = (cfg?.city_index ?? 0) % activeCities.length;
    const city = activeCities[currentIndex];
    const nextIndex = (currentIndex + 1) % activeCities.length;

    const posterMeta = buildPosterMeta(cfg?.poster_meta, body.poster_meta, topic);

    const useManualCaption =
      posterMeta.caption_mode === 'manual' && Boolean((posterMeta.default_caption || '').trim());

    const captionPromise = useManualCaption
      ? Promise.resolve(applyCityHashtag(posterMeta.default_caption!, city))
      : geminiApiKey
      ? generateCaption({ apiKey: geminiApiKey, topic, city }).catch(() =>
          buildSmartCaption({ topic, city })
        )
      : Promise.resolve(buildSmartCaption({ topic, city }));

    const resolvedTemplate = resolveActivePosterTemplate(posterMeta);
    const wantPhotoBg =
      posterMeta.background_mode === 'photo' && Boolean(posterMeta.foto_background_asli);

    let finalPoster: { buffer: Buffer; mimeType: string; templateId: string } | null = null;
    let editNotice = '';

    // When a custom template is selected and Gemini API key is configured, edit the EXACT
    // unmodified template in-place with Gemini native image editing (Nano Banana) so layout,
    // fonts, cards, gradients, and logos stay 100% faithful.
    if (resolvedTemplate.customTemplate && geminiApiKey) {
      const tplSourceUrl =
        resolvedTemplate.customTemplate.original_image_url ||
        resolvedTemplate.customTemplate.image_url;
      const [tplBuf, spk1Buf, spk2Buf] = await Promise.all([
        loadOriginalPhotoBackdrop(tplSourceUrl),
        posterMeta.foto_narasumber && posterMeta.foto_narasumber !== 'none'
          ? loadOriginalPhotoBackdrop(posterMeta.foto_narasumber)
          : Promise.resolve(null),
        posterMeta.jumlah_narasumber === 2 &&
        posterMeta.foto_narasumber_2 &&
        posterMeta.foto_narasumber_2 !== 'none'
          ? loadOriginalPhotoBackdrop(posterMeta.foto_narasumber_2)
          : Promise.resolve(null),
      ]);

      if (tplBuf) {
        try {
          const edited = await editPosterWithGemini({
            apiKey: geminiApiKey,
            templateBuffer: tplBuf,
            speaker1Buffer: spk1Buf,
            speaker2Buffer: spk2Buf,
            meta: posterMeta,
          });
          finalPoster = {
            buffer: edited.buffer,
            mimeType: edited.mimeType,
            templateId: resolvedTemplate.templateId,
          };
        } catch (editErr) {
          const errMsg = editErr instanceof Error ? editErr.message : 'Gagal edit AI';
          console.warn('[generate-image] Gemini template edit fallback:', errMsg);
          editNotice = `Mode kloning presisi Gemini belum aktif (${errMsg.slice(0, 120)}), memakai render standar.`;
        }
      }
    } else if (resolvedTemplate.customTemplate && !geminiApiKey) {
      editNotice =
        'Isi Google Gemini API Key agar template kustom bisa dikloning sama persis (font, kartu, dan efek asli).';
    }

    let caption: string;
    if (finalPoster) {
      caption = await captionPromise;
    } else {
      const bgPromise = resolvedTemplate.customTemplate
        ? loadOriginalPhotoBackdrop(resolvedTemplate.customTemplate.image_url).then(async (buf) => {
            if (buf) return { buffer: buf, isPhotoBackdrop: false };
            const aiBg = await generateImage({ topic, style, city });
            return { buffer: aiBg.buffer, isPhotoBackdrop: false };
          })
        : wantPhotoBg
        ? loadOriginalPhotoBackdrop(posterMeta.foto_background_asli).then(async (buf) => {
            if (buf) return { buffer: buf, isPhotoBackdrop: true };
            const aiBg = await generateImage({ topic, style, city });
            return { buffer: aiBg.buffer, isPhotoBackdrop: false };
          })
        : generateImage({ topic, style, city }).then((aiBg) => ({
            buffer: aiBg.buffer,
            isPhotoBackdrop: false,
          }));

      const [bgResolved, resolvedCaption] = await Promise.all([bgPromise, captionPromise]);
      caption = resolvedCaption;
      finalPoster = await renderPosterOverlay({
        backgroundBuffer: bgResolved.buffer,
        meta: posterMeta,
        templateOverride: resolvedTemplate.templateId,
        isPhotoBackdrop: bgResolved.isPhotoBackdrop,
      });
    }

    const filePath = `${user.id}/poster-${today}-${Date.now()}.jpg`;
    const { error: uploadError } = await supabase.storage
      .from('social-images')
      .upload(filePath, finalPoster.buffer, {
        contentType: finalPoster.mimeType,
        upsert: true,
      });

    if (uploadError) {
      throw new Error(`Gagal upload gambar ke Supabase Storage: ${uploadError.message}`);
    }

    const { data: publicData } = supabase.storage.from('social-images').getPublicUrl(filePath);
    const imageUrl = publicData.publicUrl;

    await supabase.from('post_logs').insert({
      user_id: user.id,
      post_date: today,
      city,
      caption,
      image_prompt: `${posterMeta.judul_acara}: ${posterMeta.subjudul}`,
      image_url: imageUrl,
      status: 'draft',
    });

    if (cfg) {
      const nextMeta =
        posterMeta.template_id === 'random'
          ? { ...(cfg.poster_meta || {}), last_template_id: finalPoster.templateId }
          : undefined;
      await supabase
        .from('user_configs')
        .update({
          city_index: nextIndex,
          ...(nextMeta ? { poster_meta: nextMeta } : {}),
          updated_at: new Date().toISOString(),
        })
        .eq('user_id', user.id);
    }

    const imageDataUrl = `data:${finalPoster.mimeType};base64,${finalPoster.buffer.toString('base64')}`;

    return NextResponse.json({
      skipped: false,
      date: today,
      city,
      caption,
      imageUrl,
      imageDataUrl,
      imagePrompt: `${posterMeta.judul_acara}: ${posterMeta.subjudul}`,
      ...(editNotice ? { notice: editNotice } : {}),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Gagal generate poster & caption.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
