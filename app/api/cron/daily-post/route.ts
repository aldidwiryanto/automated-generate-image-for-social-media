import { NextResponse } from 'next/server';
import {
  buildSmartCaption,
  editPosterWithGemini,
  generateCaption,
  generateImage,
} from '@/lib/gemini';
import { publishInstagramPost } from '@/lib/meta';
import {
  DEFAULT_POSTER_META,
  LEGACY_DEFAULT_SPEAKER_1,
  type PosterMeta,
  loadOriginalPhotoBackdrop,
  renderPosterOverlay,
  resolveActivePosterTemplate,
} from '@/lib/posterTemplate';
import {
  POSTER_FIELD_PRESETS,
  POSTER_RANDOM_FIELDS,
  STYLE_PRESETS,
  TOPIC_PRESETS,
  applyCityHashtag,
  pickDifferent,
} from '@/lib/presets';
import { getSupabaseAdmin } from '@/lib/supabase';

const DAILY_AUTO_POST_LIMIT = 1;

export const maxDuration = 60;

function getTodayDateWIB(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

function getCurrentHourWIB(): number {
  const hourStr = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Jakarta',
    hour: '2-digit',
    hour12: false,
  }).format(new Date());
  return Number(hourStr) % 24;
}

export async function GET(request: Request) {
  const authHeader = request.headers.get('authorization');
  if (process.env.CRON_SECRET && authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const url = new URL(request.url);
  const force = url.searchParams.get('force') === '1';

  const supabase = getSupabaseAdmin();
  const today = getTodayDateWIB();
  const currentHourWIB = getCurrentHourWIB();

  const { data: configs, error } = await supabase
    .from('user_configs')
    .select('*')
    .eq('auto_post_enabled', true);

  if (error) {
    console.error('[daily-post] Failed to load user_configs:', error.message);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  console.log('[daily-post] Start:', {
    today,
    currentHourWIB,
    force,
    enabledConfigs: (configs || []).length,
  });

  const results = [];
  for (const config of configs || []) {
    try {
      const targetHour = Number(config.schedule_hour ?? 9);
      if (!force && currentHourWIB < targetHour) {
        const reason = `Belum jam jadwal (sekarang ${String(currentHourWIB).padStart(2, '0')}:00 WIB, jadwal ${String(targetHour).padStart(2, '0')}:00 WIB).`;
        console.log('[daily-post] Skipped:', { user_id: config.user_id, reason });
        results.push({
          user_id: config.user_id,
          ok: true,
          skipped: true,
          reason,
        });
        continue;
      }

      const { count } = await supabase
        .from('post_logs')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', config.user_id)
        .eq('post_date', today)
        .eq('status', 'published');

      if (!force && (count ?? 0) >= DAILY_AUTO_POST_LIMIT) {
        const reason = `Kuota auto-post harian (${DAILY_AUTO_POST_LIMIT}x/hari) sudah terpenuhi.`;
        console.log('[daily-post] Skipped:', { user_id: config.user_id, reason });
        results.push({
          user_id: config.user_id,
          ok: true,
          skipped: true,
          reason,
        });
        continue;
      }

      const cityList = String(config.cities || 'Mataram, Mamuju, Denpasar, Makassar, Surabaya')
        .split(',')
        .map((c) => c.trim())
        .filter(Boolean);
      const activeCities = cityList.length > 0 ? cityList : ['Indonesia'];
      const currentIndex = (config.city_index ?? 0) % activeCities.length;
      const city = activeCities[currentIndex];
      const nextIndex = (currentIndex + 1) % activeCities.length;

      const topic = pickDifferent(TOPIC_PRESETS, config.content_topic || '');
      const style = pickDifferent(STYLE_PRESETS, config.image_style || '');
      const geminiKey = String(config.gemini_api_key || '').trim();

      const savedMeta: Partial<PosterMeta> = config.poster_meta || {};
      const resolvedSpeaker =
        !savedMeta.narasumber_1 || savedMeta.narasumber_1.trim() === LEGACY_DEFAULT_SPEAKER_1
          ? DEFAULT_POSTER_META.narasumber_1
          : savedMeta.narasumber_1;
      const posterMeta: PosterMeta = {
        ...DEFAULT_POSTER_META,
        ...savedMeta,
        narasumber_1: resolvedSpeaker,
        subjudul: savedMeta.subjudul || topic.replace(/^poster\s+/i, '').trim(),
        lokasi: savedMeta.lokasi || `${city} & Online Zoom`,
      };

      const useManualCaption =
        posterMeta.caption_mode === 'manual' && Boolean((posterMeta.default_caption || '').trim());

      const captionPromise = useManualCaption
        ? Promise.resolve(applyCityHashtag(posterMeta.default_caption!, city))
        : geminiKey
        ? generateCaption({ apiKey: geminiKey, topic, city }).catch(() =>
            buildSmartCaption({ topic, city })
          )
        : Promise.resolve(buildSmartCaption({ topic, city }));

      const resolvedTemplate = resolveActivePosterTemplate(posterMeta);
      const wantPhotoBg =
        posterMeta.background_mode === 'photo' && Boolean(posterMeta.foto_background_asli);

      let finalPoster: { buffer: Buffer; mimeType: string; templateId: typeof resolvedTemplate.templateId } | null = null;

      if (resolvedTemplate.customTemplate && geminiKey) {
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
              apiKey: geminiKey,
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
            console.warn(
              '[daily-post] Gemini template edit fallback:',
              editErr instanceof Error ? editErr.message : editErr
            );
          }
        }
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

      const filePath = `${config.user_id}/daily-poster-${today}-${Date.now()}.jpg`;
      const { error: uploadError } = await supabase.storage
        .from('social-images')
        .upload(filePath, finalPoster.buffer, {
          contentType: finalPoster.mimeType,
          upsert: true,
        });

      if (uploadError) throw new Error(uploadError.message);

      const { data: publicData } = supabase.storage.from('social-images').getPublicUrl(filePath);
      const imageUrl = publicData.publicUrl;

      let mediaId: string | null = null;
      let status: 'published' | 'draft' = 'draft';

      if (config.meta_access_token && config.ig_user_id) {
        const published = await publishInstagramPost({
          accessToken: config.meta_access_token,
          igUserId: config.ig_user_id,
          imageUrl,
          caption,
        });
        mediaId = published.mediaId;
        status = 'published';
      }

      await supabase.from('post_logs').insert({
        user_id: config.user_id,
        post_date: today,
        city,
        caption,
        image_prompt: `${posterMeta.judul_acara}: ${posterMeta.subjudul}`,
        image_url: imageUrl,
        ig_media_id: mediaId,
        status,
      });

      const nextTopic = pickDifferent(TOPIC_PRESETS, topic);
      const nextStyle = pickDifferent(STYLE_PRESETS, style);

      const randomFlags = savedMeta.random_fields || {};
      const nextSavedMeta: Partial<PosterMeta> = {
        ...savedMeta,
        last_template_id: finalPoster.templateId,
      };
      for (const field of POSTER_RANDOM_FIELDS) {
        if (randomFlags[field]) {
          nextSavedMeta[field] = pickDifferent(
            POSTER_FIELD_PRESETS[field],
            String(savedMeta[field] || '')
          );
        }
      }

      await supabase
        .from('user_configs')
        .update({
          city_index: nextIndex,
          content_topic: nextTopic,
          image_style: nextStyle,
          poster_meta: nextSavedMeta,
          updated_at: new Date().toISOString(),
        })
        .eq('user_id', config.user_id);

      console.log('[daily-post] Completed:', {
        user_id: config.user_id,
        status,
        city,
        mediaId,
      });

      results.push({
        user_id: config.user_id,
        ok: true,
        skipped: false,
        status,
        city,
        imageUrl,
        mediaId,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      console.error('[daily-post] Error:', { user_id: config.user_id, message, err });
      results.push({
        user_id: config.user_id,
        ok: false,
        error: message,
      });
    }
  }

  const hasError = results.some((r) => !r.ok);
  return NextResponse.json(
    {
      currentHourWIB,
      limitPerDay: DAILY_AUTO_POST_LIMIT,
      processed: results.length,
      results,
    },
    { status: hasError ? 500 : 200 }
  );
}
