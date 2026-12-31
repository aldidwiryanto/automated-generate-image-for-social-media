import sharp from 'sharp';
import type {
  PosterMeta,
  TemplateBlueprint,
  TemplateSlotKind,
  TemplateTextSlot,
} from './presets';

const GEMINI_API_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';
const GEMINI_INTERACTIONS_URL = 'https://generativelanguage.googleapis.com/v1beta/interactions';

const FALLBACK_PALETTES = [
  { top: '#f4f8ff', mid: '#dbeafe', bottom: '#bfdbfe', glow: '#ffffff', wave: '#93c5fd', accent: '#fde047' },
  { top: '#f5f9ff', mid: '#e0f2fe', bottom: '#bae6fd', glow: '#ffffff', wave: '#7dd3fc', accent: '#facc15' },
  { top: '#f8fafc', mid: '#dbeafe', bottom: '#c7d2fe', glow: '#ffffff', wave: '#a5b4fc', accent: '#fde047' },
  { top: '#f0f7ff', mid: '#e0e7ff', bottom: '#bfdbfe', glow: '#f8fafc', wave: '#93c5fd', accent: '#fcd34d' },
];

async function buildStudioFallbackBackground(): Promise<Buffer> {
  const palette = FALLBACK_PALETTES[Math.floor(Math.random() * FALLBACK_PALETTES.length)];
  const shift = Math.floor(Math.random() * 140) - 70;
  const svg = `
<svg width="1080" height="1350" viewBox="0 0 1080 1350" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="fbBase" x1="0" y1="0" x2="0.85" y2="1">
      <stop offset="0%" stop-color="${palette.top}" />
      <stop offset="52%" stop-color="${palette.mid}" />
      <stop offset="100%" stop-color="${palette.bottom}" />
    </linearGradient>
    <radialGradient id="fbGlow" cx="50%" cy="40%" r="48%">
      <stop offset="0%" stop-color="${palette.glow}" stop-opacity="0.9" />
      <stop offset="100%" stop-color="${palette.mid}" stop-opacity="0" />
    </radialGradient>
    <radialGradient id="fbAccent" cx="${72 + Math.round(shift / 10)}%" cy="22%" r="36%">
      <stop offset="0%" stop-color="${palette.accent}" stop-opacity="0.18" />
      <stop offset="100%" stop-color="${palette.accent}" stop-opacity="0" />
    </radialGradient>
  </defs>
  <rect width="1080" height="1350" fill="url(#fbBase)" />
  <rect width="1080" height="1350" fill="url(#fbGlow)" />
  <rect width="1080" height="1350" fill="url(#fbAccent)" />
  <path d="M -80 ${520 + shift} C 260 ${380 - shift}, 680 ${640 + shift}, 1160 ${440 - shift} L 1160 1350 L -80 1350 Z" fill="${palette.wave}" fill-opacity="0.22" />
  <path d="M -80 ${720 - shift} C 320 ${580 + shift}, 740 ${820 - shift}, 1160 ${650 + shift} L 1160 1350 L -80 1350 Z" fill="${palette.wave}" fill-opacity="0.16" />
</svg>`;
  return sharp(Buffer.from(svg)).jpeg({ quality: 92, mozjpeg: true }).toBuffer();
}

export function buildSmartCaption({ topic, city }: { topic: string; city?: string }): string {
  const cleanTopic = topic.replace(/^poster\s+/i, '').trim() || 'pelatihan dan pengembangan skill digital';
  const loc = city && city !== '-' ? ` di ${city}` : '';
  const intros = [
    `Saatnya tingkatkan skill Anda lewat ${cleanTopic}${loc}!`,
    `Jangan lewatkan kesempatan mengikuti ${cleanTopic}${loc}.`,
    `Ingin makin siap bersaing di era digital? Yuk ikuti ${cleanTopic}${loc}!`,
    `Waktunya upgrade kompetensi Anda bersama ${cleanTopic}${loc}.`,
  ];
  const ctas = [
    'Kuota terbatas. Amankan kursi Anda sekarang lewat DM atau tautan di bio.',
    'Daftar sekarang sebelum kuota penuh. Info lengkap tersedia di bio.',
    'Ajak rekan atau tim Anda untuk ikut belajar bareng. Klik tautan di bio untuk pendaftaran.',
  ];
  const intro = intros[Math.floor(Math.random() * intros.length)];
  const cta = ctas[Math.floor(Math.random() * ctas.length)];
  const locTag = city && city !== '-' ? ` #${city.replace(/\s+/g, '')}` : '';
  return `${intro}\n\nMateri praktis, mudah dipahami, dan langsung bisa diterapkan untuk mendukung karir maupun bisnis Anda.\n\n${cta}\n\n#Pelatihan #Workshop #Seminar #SkillDigital #InfoPelatihan${locTag}`;
}

export async function generateCaption({
  apiKey,
  topic,
  city,
}: {
  apiKey: string;
  topic: string;
  city: string;
}): Promise<string> {
  const prompt = [
    `Tulis 1 caption Instagram berbahasa Indonesia yang lugas, natural, dan terasa ditulis langsung oleh admin penyelenggara acara (maksimal 100 kata).`,
    `Topik acara: ${topic}`,
    `Kota target: ${city}`,
    `Sebut nama kota "${city}" secara wajar di dalam kalimat, tutup dengan ajakan daftar yang spesifik dan 3-5 hashtag relevan.`,
    `Aturan ketat: jangan pakai tanda pisah panjang (em dash), jangan pakai emoji, jangan pakai markdown bold/italic, jangan pakai kalimat klise AI, dan jangan bungkus dengan tanda kutip.`,
  ].join('\n');

  const res = await fetch(
    `${GEMINI_API_BASE}/gemini-3.5-flash-lite:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.7 },
      }),
    }
  );

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error?.message || `Gemini caption error (${res.status})`);
  }

  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
  if (!text) throw new Error('Gemini tidak mengembalikan teks caption.');
  return text;
}

export async function generateImage({
  topic,
  style,
  city,
}: {
  apiKey?: string;
  topic: string;
  style: string;
  city: string;
}): Promise<{ buffer: Buffer; mimeType: string; prompt: string }> {
  const locationHint =
    city && city.toLowerCase() !== 'indonesia' ? `inspired by modern architecture in ${city} Indonesia, ` : '';
  const imagePrompt = `Full-bleed edge-to-edge abstract background wallpaper texture, ${locationHint}${style}, airy ice blue and crisp white flowing silk waves, soft atmospheric studio light beams, subtle warm gold light streak, seamless edge-to-edge gradient, strictly NO border, NO frame, NO white margin, NO paper mockup, NO people, NO person, NO human, NO face, NO portrait, NO silhouette, NO characters, NO text, NO letters, NO words, NO numbers, NO QR code, NO logos, NO watermark`;
  const seed = Math.floor(Math.random() * 1_000_000);
  const url = `https://image.pollinations.ai/prompt/${encodeURIComponent(imagePrompt)}?width=1080&height=1350&nologo=true&seed=${seed}`;

  let lastStatus = 0;
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const res = await fetch(url);
      if (res.ok) {
        const contentType = res.headers.get('content-type') || 'image/jpeg';
        const arrayBuffer = await res.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);
        if (buffer.length > 0) {
          return { buffer, mimeType: contentType, prompt: imagePrompt };
        }
      } else {
        lastStatus = res.status;
        const retryable = [429, 502, 503, 504].includes(res.status);
        if (!retryable || attempt === 2) break;
        await new Promise((resolve) => setTimeout(resolve, attempt * 1200));
      }
    } catch {
      lastStatus = 0;
      if (attempt === 2) break;
    }
  }

  console.warn(`[generateImage] Pollinations unavailable (${lastStatus || 'network'}), using studio fallback background.`);
  const fallbackBuffer = await buildStudioFallbackBackground();
  return {
    buffer: fallbackBuffer,
    mimeType: 'image/jpeg',
    prompt: `${imagePrompt} [studio-fallback]`,
  };
}

function parseSpeakerLine(raw?: string): { name: string; role: string } | null {
  const trimmed = (raw || '').trim();
  if (!trimmed) return null;
  const parts = trimmed.split('|').map((s) => s.trim());
  if (!parts[0]) return null;
  return { name: parts[0], role: parts[1] || '' };
}

/**
 * Edits a user-uploaded poster template IN PLACE using Gemini native multimodal image editing
 * (gemini-3.1-flash-image / gemini-2.5-flash-image) so the ENTIRE original template design
 * (exact card shapes, glossy gradients, borders, fonts, light flares, layout, background waves)
 * stays 100% faithful while replacing ONLY the speaker photo(s) and Indonesian text fields.
 */
export async function editPosterWithGemini({
  apiKey,
  templateBuffer,
  speaker1Buffer,
  speaker2Buffer,
  meta,
}: {
  apiKey: string;
  templateBuffer: Buffer;
  speaker1Buffer?: Buffer | null;
  speaker2Buffer?: Buffer | null;
  meta: PosterMeta;
}): Promise<{ buffer: Buffer; mimeType: string; model: string }> {
  const templateJpg = await sharp(templateBuffer)
    .rotate()
    .resize(1080, 1350, { fit: 'inside', withoutEnlargement: true })
    .jpeg({ quality: 90 })
    .toBuffer();

  const inputBlocks: Array<
    | { type: 'text'; text: string }
    | { type: 'image'; mime_type: string; data: string }
  > = [
    {
      type: 'image',
      mime_type: 'image/jpeg',
      data: templateJpg.toString('base64'),
    },
  ];

  const isTwo = meta.jumlah_narasumber === 2;
  let speakerImageCount = 0;

  if (speaker1Buffer && speaker1Buffer.length > 0) {
    const spk1Png = await sharp(speaker1Buffer)
      .rotate()
      .resize({ width: 768, height: 1024, fit: 'inside', withoutEnlargement: true })
      .png()
      .toBuffer();
    inputBlocks.push({
      type: 'image',
      mime_type: 'image/png',
      data: spk1Png.toString('base64'),
    });
    speakerImageCount++;
  }

  if (isTwo && speaker2Buffer && speaker2Buffer.length > 0) {
    const spk2Png = await sharp(speaker2Buffer)
      .rotate()
      .resize({ width: 768, height: 1024, fit: 'inside', withoutEnlargement: true })
      .png()
      .toBuffer();
    inputBlocks.push({
      type: 'image',
      mime_type: 'image/png',
      data: spk2Png.toString('base64'),
    });
    speakerImageCount++;
  }

  const spk1 = parseSpeakerLine(meta.narasumber_1);
  const spk2 = isTwo ? parseSpeakerLine(meta.narasumber_2) : null;

  let speakerInstruction: string;
  if (speakerImageCount === 2) {
    speakerInstruction =
      'Replace ALL existing person(s) in Image 1 with the EXACT two real people from Image 2 (placed on the left) and Image 3 (placed on the right), standing side-by-side naturally in the portrait area of Image 1. Keep BOTH faces, hairstyles, skin tones, expressions, poses, and clothing 100% faithful to Image 2 and Image 3, seamlessly blended with lighting and shadows matching Image 1.';
  } else if (speakerImageCount === 1) {
    speakerInstruction =
      'Replace ALL existing person(s) in Image 1 with the EXACT single real person from Image 2, centered naturally in the portrait area of Image 1. Keep their face, hairstyle, skin tone, expression, pose, and clothing 100% faithful to Image 2, seamlessly blended with lighting and shadows matching Image 1.';
  } else {
    speakerInstruction =
      'Cleanly remove all existing person(s) from the portrait area of Image 1, seamlessly continuing the clean background texture behind where they stood.';
  }

  const speakerTextLines: string[] = [];
  if (spk1) {
    speakerTextLines.push(
      spk1.role ? `Speaker 1: "${spk1.name}" | Role: "${spk1.role}"` : `Speaker 1: "${spk1.name}"`
    );
  }
  if (spk2) {
    speakerTextLines.push(
      spk2.role ? `Speaker 2: "${spk2.name}" | Role: "${spk2.role}"` : `Speaker 2: "${spk2.name}"`
    );
  }

  const benefits = (meta.benefit || '')
    .split(/[\n,]+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 4);
  const requirements = (meta.syarat || '')
    .split(/[\n,]+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 3);

  const prompt = [
    'Edit Image 1 (an Indonesian event poster template) with EXTREME visual fidelity.',
    'CRITICAL DESIGN LOCK: Keep the ENTIRE visual template of Image 1 100% IDENTICAL — exact same layout geometry, exact same wavy/textured background, exact same colors, exact same corner glows, exact same glossy card shapes, double borders, bevel highlights, gradients, light flares, icon containers, footer strip style, and exact same typography aesthetic (display title font style, script/italic subtitle style, badge shapes). Do NOT redesign or simplify the template.',
    '',
    `1. PEOPLE REPLACEMENT: ${speakerInstruction}`,
    '',
    '2. TEXT REPLACEMENT (replace EVERY old text field in Image 1 with the exact Indonesian strings below, matching the exact font style, color, size hierarchy, and placement of Image 1, with ZERO typos and ZERO leftover old words/dates/phone numbers/names from Image 1):',
    meta.label_atas?.trim() ? `- Top Eyebrow / Small Header Label: "${meta.label_atas.trim()}"` : null,
    `- Main Large Title: "${(meta.judul_acara || '').trim()}"`,
    `- Subtitle (keep Image 1's exact subtitle visual style): "${(meta.subjudul || '').trim()}"`,
    speakerTextLines.length > 0
      ? `- Speaker Nameplate(s) (keep Image 1's exact nameplate style & placement): ${speakerTextLines.join(' ; ')}`
      : '- Speaker Nameplate(s): remove old speaker names cleanly.',
    `- Date: "${(meta.tanggal || '').trim()}"`,
    `- Time: "${(meta.jam || '').trim()}"`,
    `- Location: "${(meta.lokasi || '').trim()}"`,
    benefits.length > 0
      ? `- Benefit list (bullet items): ${benefits.map((b) => `"${b}"`).join(', ')}`
      : null,
    requirements.length > 0
      ? `- Registration Info / Requirements list (bullet items): ${requirements.map((r) => `"${r}"`).join(', ')}`
      : null,
    meta.kontak?.trim() ? `- Contact Person: "${meta.kontak.trim()}"` : null,
    meta.penyelenggara?.trim()
      ? `- Bottom Footer Organization Bar: "${meta.penyelenggara.trim()}"`
      : null,
    '',
    '3. QUALITY RULES: Output a single crisp vertical 4:5 poster. Every Indonesian word must be spelled letter-for-letter accurately with razor-sharp legibility. Never leave old names, old dates, old phone numbers, or old faces from Image 1.',
  ]
    .filter(Boolean)
    .join('\n');

  inputBlocks.push({ type: 'text', text: prompt });

  const models = ['gemini-3.1-flash-image', 'gemini-2.5-flash-image'];
  let lastError = 'Gemini image editing tidak mengembalikan gambar.';

  for (const model of models) {
    try {
      const res = await fetch(GEMINI_INTERACTIONS_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
          'Api-Revision': '2026-05-20',
        },
        body: JSON.stringify({
          model,
          input: inputBlocks,
          response_format: {
            type: 'image',
            aspect_ratio: '4:5',
            image_size: '1K',
          },
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg = data?.error?.message || `HTTP ${res.status}`;
        lastError = `${model}: ${msg}`;
        continue;
      }

      let base64Out = '';
      if (typeof data?.output_image?.data === 'string' && data.output_image.data.length > 0) {
        base64Out = data.output_image.data;
      } else if (Array.isArray(data?.steps)) {
        for (const step of data.steps) {
          if (step?.type !== 'model_output' || !Array.isArray(step.content)) continue;
          for (const block of step.content) {
            if (block?.type === 'image' && typeof block.data === 'string' && block.data.length > 0) {
              base64Out = block.data;
              break;
            }
          }
          if (base64Out) break;
        }
      }

      if (!base64Out) {
        lastError = `${model}: Respons tidak berisi gambar.`;
        continue;
      }

      const rawOut = Buffer.from(base64Out, 'base64');
      const normalized = await sharp(rawOut)
        .resize(1080, 1350, { fit: 'cover', position: 'center', kernel: 'lanczos3' })
        .jpeg({ quality: 93, mozjpeg: true })
        .toBuffer();

      return { buffer: normalized, mimeType: 'image/jpeg', model };
    } catch (err) {
      lastError = `${model}: ${err instanceof Error ? err.message : 'Network error'}`;
    }
  }

  // Fallback to classic generateContent endpoint on gemini-2.5-flash-image for keys without Interactions API
  try {
    const parts: Array<
      { text: string } | { inlineData: { mimeType: string; data: string } }
    > = inputBlocks.map((b) =>
      b.type === 'text'
        ? { text: b.text }
        : { inlineData: { mimeType: b.mime_type, data: b.data } }
    );
    const gcRes = await fetch(
      `${GEMINI_API_BASE}/gemini-2.5-flash-image:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ role: 'user', parts }],
          generationConfig: {
            responseModalities: ['TEXT', 'IMAGE'],
          },
        }),
      }
    );
    const gcData = await gcRes.json().catch(() => ({}));
    if (gcRes.ok) {
      const candParts = gcData?.candidates?.[0]?.content?.parts || [];
      for (const p of candParts) {
        const b64 = p?.inlineData?.data || p?.inline_data?.data;
        if (typeof b64 === 'string' && b64.length > 0) {
          const normalized = await sharp(Buffer.from(b64, 'base64'))
            .resize(1080, 1350, { fit: 'cover', position: 'center', kernel: 'lanczos3' })
            .jpeg({ quality: 93, mozjpeg: true })
            .toBuffer();
          return { buffer: normalized, mimeType: 'image/jpeg', model: 'gemini-2.5-flash-image' };
        }
      }
    } else if (gcData?.error?.message) {
      lastError = `gemini-2.5-flash-image: ${gcData.error.message}`;
    }
  } catch (err) {
    lastError = `gemini-2.5-flash-image: ${err instanceof Error ? err.message : 'Network error'}`;
  }

  throw new Error(lastError);
}

const VALID_SLOT_FIELDS = new Set<TemplateSlotKind>([
  'label_atas',
  'judul_acara',
  'subjudul',
  'narasumber_1',
  'narasumber_2',
  'tanggal',
  'jam',
  'lokasi',
  'benefit',
  'syarat',
  'kontak',
  'penyelenggara',
]);

function clampBox(raw: unknown): [number, number, number, number] | null {
  if (!Array.isArray(raw) || raw.length !== 4) return null;
  const nums = raw.map((v) => Number(v));
  if (nums.some((n) => !Number.isFinite(n))) return null;
  const ymin = Math.max(0, Math.min(995, Math.round(nums[0])));
  const xmin = Math.max(0, Math.min(995, Math.round(nums[1])));
  const ymax = Math.max(ymin + 8, Math.min(1000, Math.round(nums[2])));
  const xmax = Math.max(xmin + 12, Math.min(1000, Math.round(nums[3])));
  return [ymin, xmin, ymax, xmax];
}

function normalizeHex(raw: unknown, fallback: string): string {
  const s = String(raw || '').trim();
  return /^#[0-9a-fA-F]{6}$/.test(s) ? s : fallback;
}

/**
 * Uses free-tier Gemini Vision (gemini-3.5-flash-lite / gemini-2.5-flash) ONCE at template
 * upload time to detect exact bounding boxes [ymin, xmin, ymax, xmax] (0..1000) for every
 * replaceable text field and the portrait stage, while leaving logos, icons, borders, and
 * decorative cards 100% untouched.
 */
export async function analyzeTemplateBlueprintWithGemini({
  apiKey,
  templateBuffer,
}: {
  apiKey: string;
  templateBuffer: Buffer;
}): Promise<TemplateBlueprint | null> {
  const trimmedKey = apiKey.trim();
  if (!trimmedKey) return null;

  const imgJpg = await sharp(templateBuffer)
    .rotate()
    .resize(1080, 1350, { fit: 'fill' })
    .jpeg({ quality: 88 })
    .toBuffer();

  const prompt = [
    'Analyze this 1080x1350 vertical Indonesian event/training poster template and output STRICT JSON.',
    'Goal: Map ONLY the replaceable text regions and the speaker portrait zone so we can surgically erase ONLY the old text characters & old person(s) while preserving 100% of the original cards, borders, glossy gradients, icons (calendar/clock/pin), QR codes, logos, and section header badges untouched.',
    '',
    'Return JSON with this exact schema:',
    '{',
    '  "has_existing_poster_text": boolean,',
    '  "portrait_box": [ymin, xmin, ymax, xmax],',
    '  "slots": [',
    '    {',
    '      "field": "label_atas" | "judul_acara" | "subjudul" | "narasumber_1" | "narasumber_2" | "tanggal" | "jam" | "lokasi" | "benefit" | "syarat" | "kontak" | "penyelenggara",',
    '      "box": [ymin, xmin, ymax, xmax],',
    '      "color": "#RRGGBB",',
    '      "align": "left" | "center" | "right",',
    '      "style": "display" | "script" | "bold" | "body" | "list" | "badge",',
    '      "uppercase": boolean,',
    '      "pill_bg": "#RRGGBB or empty string"',
    '    }',
    '  ],',
    '  "extra_erase_boxes": [[ymin, xmin, ymax, xmax]]',
    '}',
    '',
    'CRITICAL PRECISION RULES:',
    '1. All coordinates MUST be integers in 0..1000 normalized to the 1080x1350 image ([ymin, xmin, ymax, xmax]).',
    '2. If this image is a CLEAN BLANK background/frame with NO existing event text on it, set "has_existing_poster_text": false and "slots": [].',
    '3. For "portrait_box": cover the open area where speaker photo(s) stand, from just below the title/subtitle (ymin) down to the exact top edge of the bottom info cards (ymax).',
    '4. For EACH text slot "box": wrap ONLY the actual text characters to be replaced! NEVER include card outer borders, NEVER include calendar/clock/pin icons next to date/time/location, NEVER include QR codes, NEVER include top corner organization logos, and NEVER include small section header labels like "BENEFIT :", "SYARAT PENDAFTARAN :", or "CONTACT PERSON :" — wrap ONLY the bullet list text or contact numbers underneath those headers!',
    '5. For "tanggal", "jam", "lokasi": set box strictly to the RIGHT of its icon (inside the card), leaving the icon completely outside the box.',
    '6. For "narasumber_1" and "narasumber_2": locate the speaker name & role text labels on/near the speakers. If the original speaker role has a small colored pill bar behind it, put that hex in "pill_bg" and set "style": "badge".',
    '7. Include each "field" at most ONCE in "slots". Omit any field not present on this template.',
    '8. For "color": return the EXACT hex color of the original text letters (e.g. "#ffffff" for white text on dark blue cards, "#154284" for navy text on white background).',
    '9. For "extra_erase_boxes": include ONLY stray replaceable text not covered by slots (if none, return []). Never include logos or QR codes in extra_erase_boxes.',
  ].join('\n');

  const models = ['gemini-3.5-flash-lite', 'gemini-2.5-flash', 'gemini-2.5-flash-lite'];
  for (const model of models) {
    try {
      const res = await fetch(
        `${GEMINI_API_BASE}/${model}:generateContent?key=${encodeURIComponent(trimmedKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [
              {
                role: 'user',
                parts: [
                  {
                    inlineData: {
                      mimeType: 'image/jpeg',
                      data: imgJpg.toString('base64'),
                    },
                  },
                  { text: prompt },
                ],
              },
            ],
            generationConfig: {
              temperature: 0.1,
              responseMimeType: 'application/json',
            },
          }),
        }
      );

      if (!res.ok) {
        const errText = await res.text().catch(() => '');
        console.warn(`[analyzeTemplateBlueprint] ${model} failed (${res.status}):`, errText.slice(0, 200));
        continue;
      }
      const data = await res.json().catch(() => null);
      const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (typeof rawText !== 'string' || !rawText.trim()) continue;

      const cleanedJson = rawText
        .trim()
        .replace(/^```(?:json)?\s*/i, '')
        .replace(/\s*```$/i, '');
      const parsed = JSON.parse(cleanedJson);

      if (!parsed || parsed.has_existing_poster_text === false) {
        return null;
      }

      const portraitBox = clampBox(parsed.portrait_box) ?? [240, 120, 645, 880];
      const seenFields = new Set<TemplateSlotKind>();
      const slots: TemplateTextSlot[] = [];

      if (Array.isArray(parsed.slots)) {
        for (const item of parsed.slots) {
          const field = String(item?.field || '') as TemplateSlotKind;
          if (!VALID_SLOT_FIELDS.has(field) || seenFields.has(field)) continue;
          const box = clampBox(item?.box);
          if (!box) continue;
          seenFields.add(field);

          const rawAlign = String(item?.align || 'center');
          const align: 'left' | 'center' | 'right' =
            rawAlign === 'left' || rawAlign === 'right' ? rawAlign : 'center';

          const rawStyle = String(item?.style || 'body');
          const style: TemplateTextSlot['style'] =
            rawStyle === 'display' ||
            rawStyle === 'script' ||
            rawStyle === 'bold' ||
            rawStyle === 'body' ||
            rawStyle === 'list' ||
            rawStyle === 'badge'
              ? rawStyle
              : 'body';

          const pillBg =
            typeof item?.pill_bg === 'string' && /^#[0-9a-fA-F]{6}$/.test(item.pill_bg.trim())
              ? item.pill_bg.trim()
              : undefined;

          slots.push({
            field,
            box,
            color: normalizeHex(item?.color, '#ffffff'),
            align,
            style,
            uppercase: Boolean(item?.uppercase),
            ...(pillBg ? { pill_bg: pillBg } : {}),
          });
        }
      }

      if (slots.length < 2) {
        return null;
      }

      const extraBoxes: Array<[number, number, number, number]> = [];
      if (Array.isArray(parsed.extra_erase_boxes)) {
        for (const rawBox of parsed.extra_erase_boxes) {
          const b = clampBox(rawBox);
          if (b) extraBoxes.push(b);
        }
      }

      return {
        portrait_box: portraitBox,
        slots,
        ...(extraBoxes.length > 0 ? { extra_erase_boxes: extraBoxes } : {}),
      };
    } catch {
      // Try next vision model
    }
  }

  return null;
}
