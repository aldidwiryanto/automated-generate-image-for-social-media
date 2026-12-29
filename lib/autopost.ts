import { generateCaption, generateImage } from './gemini';
import { publishInstagramPost } from './meta';
import { getSupabaseAdmin } from './supabase';

export interface UserConfig {
  user_id: string;
  meta_access_token: string;
  ig_user_id: string;
  gemini_api_key: string;
  content_topic: string;
  image_style: string;
  cities: string;
  city_index: number;
  auto_post_enabled: boolean;
}

function getTodayDateWIB(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

export async function runAutoPostForUser(config: UserConfig) {
  const supabase = getSupabaseAdmin();
  const today = getTodayDateWIB();

  if (!config.meta_access_token || !config.ig_user_id || !config.gemini_api_key) {
    throw new Error('Kredensial belum lengkap (Meta Access Token, IG User ID, dan Gemini API Key wajib diisi).');
  }

  // Proteksi hemat token: cek apakah hari ini sudah ada post sukses (1 gambar/hari)
  const { data: existingToday } = await supabase
    .from('post_logs')
    .select('id, image_url')
    .eq('user_id', config.user_id)
    .eq('post_date', today)
    .eq('status', 'published')
    .limit(1);

  if (existingToday && existingToday.length > 0) {
    return {
      skipped: true,
      message: 'Kuota harian (1 gambar & 1 post/hari) sudah terpakai hari ini.',
    };
  }

  const cityList = config.cities
    .split(',')
    .map((c) => c.trim())
    .filter(Boolean);
  const activeCities = cityList.length > 0 ? cityList : ['Jakarta'];
  const currentIndex = config.city_index % activeCities.length;
  const city = activeCities[currentIndex];
  const nextIndex = (currentIndex + 1) % activeCities.length;

  let imageUrl = '';
  let imagePrompt = '';
  let caption = '';

  try {
    caption = await generateCaption({
      apiKey: config.gemini_api_key,
      topic: config.content_topic,
      city,
    });

    const generated = await generateImage({
      apiKey: config.gemini_api_key,
      topic: config.content_topic,
      style: config.image_style,
      city,
    });
    imagePrompt = generated.prompt;

    const ext = generated.mimeType.includes('jpeg') ? 'jpg' : 'png';
    const filePath = `${config.user_id}/${today}-${Date.now()}.${ext}`;
    const { error: uploadError } = await supabase.storage
      .from('social-images')
      .upload(filePath, generated.buffer, {
        contentType: generated.mimeType,
        upsert: true,
      });

    if (uploadError) {
      throw new Error(`Gagal upload gambar ke Supabase Storage: ${uploadError.message}`);
    }

    const { data: publicData } = supabase.storage.from('social-images').getPublicUrl(filePath);
    imageUrl = publicData.publicUrl;

    const { mediaId } = await publishInstagramPost({
      accessToken: config.meta_access_token,
      igUserId: config.ig_user_id,
      imageUrl,
      caption,
    });

    await supabase.from('post_logs').insert({
      user_id: config.user_id,
      post_date: today,
      city,
      caption,
      image_prompt: imagePrompt,
      image_url: imageUrl,
      ig_media_id: mediaId,
      status: 'published',
    });

    await supabase
      .from('user_configs')
      .update({ city_index: nextIndex, updated_at: new Date().toISOString() })
      .eq('user_id', config.user_id);

    return { skipped: false, city, imageUrl, caption, mediaId };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    await supabase.from('post_logs').insert({
      user_id: config.user_id,
      post_date: today,
      city,
      caption: caption || '-',
      image_prompt: imagePrompt || '-',
      image_url: imageUrl || null,
      status: 'failed',
      error_message: message,
    });
    throw err;
  }
}
