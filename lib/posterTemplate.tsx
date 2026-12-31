import fs from 'node:fs/promises';
import path from 'node:path';
import { ImageResponse } from 'next/og';
import sharp, { type OverlayOptions } from 'sharp';
import { analyzeTemplateZone, extractTemplateBrandPalette } from './cutoutRefine';
import {
  DEFAULT_POSTER_META,
  LEGACY_DEFAULT_SPEAKER_1,
  POSTER_TEMPLATES,
  type BuiltinPosterTemplate,
  type ConcretePosterTemplate,
  type CustomPosterTemplate,
  type PosterMeta,
  type PosterTemplateId,
  type TemplateBlueprint,
  type TemplateTextSlot,
} from './presets';

export {
  DEFAULT_POSTER_META,
  LEGACY_DEFAULT_SPEAKER_1,
  POSTER_TEMPLATES,
  type BuiltinPosterTemplate,
  type ConcretePosterTemplate,
  type CustomPosterTemplate,
  type PosterMeta,
  type PosterTemplateId,
};

let cachedFontsPromise: Promise<
  Array<{ name: string; data: ArrayBuffer; weight: 600 | 800; style: 'normal' }>
> | null = null;

function loadPosterFonts() {
  if (!cachedFontsPromise) {
    cachedFontsPromise = (async () => {
      const fontsDir = path.join(process.cwd(), 'public', 'fonts');
      const [semiBold, extraBold] = await Promise.all([
        fs.readFile(path.join(fontsDir, 'PlusJakartaSans-600.ttf')),
        fs.readFile(path.join(fontsDir, 'PlusJakartaSans-800.ttf')),
      ]);
      return [
        {
          name: 'Plus Jakarta Sans',
          data: semiBold.buffer.slice(
            semiBold.byteOffset,
            semiBold.byteOffset + semiBold.byteLength
          ) as ArrayBuffer,
          weight: 600 as const,
          style: 'normal' as const,
        },
        {
          name: 'Plus Jakarta Sans',
          data: extraBold.buffer.slice(
            extraBold.byteOffset,
            extraBold.byteOffset + extraBold.byteLength
          ) as ArrayBuffer,
          weight: 800 as const,
          style: 'normal' as const,
        },
      ];
    })();
  }
  return cachedFontsPromise;
}

function parseSpeaker(raw: string): { name: string; role: string } {
  const trimmed = (raw || '').trim();
  if (!trimmed || trimmed === LEGACY_DEFAULT_SPEAKER_1) {
    return { name: '', role: '' };
  }
  const parts = trimmed.split('|').map((s) => s.trim());
  return {
    name: parts[0] || '',
    role: parts[1] || '',
  };
}

function parseOptionalSpeaker(raw?: string): { name: string; role: string } | null {
  const trimmed = (raw || '').trim();
  if (!trimmed) return null;
  const parts = trimmed.split('|').map((s) => s.trim());
  const name = parts[0] || '';
  if (!name) return null;
  return {
    name,
    role: parts[1] || '',
  };
}

function parseList(raw: string, maxItems: number): string[] {
  return raw
    .split(/[\n,]+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, maxItems);
}

async function loadSpeakerBuffer(customUrl?: string): Promise<Buffer | null> {
  const trimmedUrl = (customUrl || '').trim();
  if (!trimmedUrl || trimmedUrl === 'none') return null;
  if (!trimmedUrl.startsWith('http://') && !trimmedUrl.startsWith('https://')) return null;
  try {
    const res = await fetch(trimmedUrl);
    if (res.ok) {
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length > 0) return buf;
    }
  } catch {
    // Ignore fetch error and render poster without default personal portrait
  }
  return null;
}

async function loadOptionalSpeakerBuffer(customUrl?: string): Promise<Buffer | null> {
  const trimmedUrl = (customUrl || '').trim();
  if (!trimmedUrl || trimmedUrl === 'none') return null;
  if (!trimmedUrl.startsWith('http://') && !trimmedUrl.startsWith('https://')) return null;
  try {
    const res = await fetch(trimmedUrl);
    if (!res.ok) return null;
    const buf = Buffer.from(await res.arrayBuffer());
    return buf.length > 0 ? buf : null;
  } catch {
    return null;
  }
}

async function buildSpeakerAndShadow(
  speakerInput: Buffer,
  fadeBottom = true,
  maxWidth = 495,
  maxHeight = 735
): Promise<{
  speakerPng: Buffer;
  shadowPng: Buffer;
  width: number;
  height: number;
}> {
  const meta = await sharp(speakerInput).metadata();
  let cleaned = sharp(speakerInput).rotate().ensureAlpha();
  if (meta.hasAlpha) {
    const trimmed = await cleaned.trim({ threshold: 4 }).png().toBuffer();
    cleaned = sharp(trimmed).ensureAlpha();
  }

  const resized = await cleaned
    .resize({
      width: maxWidth,
      height: maxHeight,
      fit: 'inside',
      kernel: 'lanczos3',
    })
    .png()
    .toBuffer({ resolveWithObject: true });

  const { width, height } = resized.info;
  const { data: rgba } = await sharp(resized.data)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const pad = 36;
  const sw = width + pad * 2;
  const sh = height + pad * 2;
  const shadowRaw = Buffer.alloc(sw * sh * 4, 0);

  // Smooth bottom alpha taper for mist-blended layouts; disabled when a hard blue sheet masks the waist
  const fadeZone = fadeBottom ? Math.min(48, Math.floor(height * 0.11)) : 0;

  for (let y = 0; y < height; y++) {
    const bottomFade =
      fadeZone > 0 && y >= height - fadeZone ? (height - 1 - y) / fadeZone : 1;
    for (let x = 0; x < width; x++) {
      const pIdx = (y * width + x) * 4;
      const origA = rgba[pIdx + 3];
      if (origA === 0) continue;
      const finalA = Math.round(origA * bottomFade);
      rgba[pIdx + 3] = finalA;
      const dstIdx = ((y + pad) * sw + (x + pad)) * 4;
      shadowRaw[dstIdx] = 11;
      shadowRaw[dstIdx + 1] = 37;
      shadowRaw[dstIdx + 2] = 84;
      shadowRaw[dstIdx + 3] = Math.round(finalA * 0.24);
    }
  }

  const [taperedSpeakerPng, shadowPng] = await Promise.all([
    sharp(rgba, { raw: { width, height, channels: 4 } }).png().toBuffer(),
    sharp(shadowRaw, { raw: { width: sw, height: sh, channels: 4 } })
      .blur(15)
      .png()
      .toBuffer(),
  ]);

  return {
    speakerPng: taperedSpeakerPng,
    shadowPng,
    width,
    height,
  };
}

export const FRAME_VARIANTS = [
  'waves',
  'ribbons',
  'dotgrid',
  'contours',
  'lightbeams',
  'editorial',
  'curves',
  'diagonals',
] as const;

export type FrameVariant = (typeof FRAME_VARIANTS)[number];

const ACCENT = '#eab308';
const LINE = '#1d56a8';

function frameMarkup(variant: FrameVariant): string {
  switch (variant) {
    case 'waves':
      return `
  <path d="M -40 430 C 210 340, 440 520, 720 420 C 890 360, 1000 390, 1120 350" fill="none" stroke="${LINE}" stroke-opacity="0.14" stroke-width="2.5" />
  <path d="M -40 475 C 240 385, 470 565, 750 465 C 910 405, 1010 435, 1120 395" fill="none" stroke="${LINE}" stroke-opacity="0.1" stroke-width="1.8" />
  <path d="M -40 520 C 270 430, 500 610, 780 510 C 930 450, 1020 480, 1120 440" fill="none" stroke="${ACCENT}" stroke-opacity="0.4" stroke-width="2" />
  <path d="M -40 650 C 220 740, 520 570, 810 660 C 950 705, 1040 675, 1120 640" fill="none" stroke="#ffffff" stroke-opacity="0.55" stroke-width="3" />
  <path d="M -40 700 C 250 790, 550 620, 840 710 C 970 750, 1050 725, 1120 690" fill="none" stroke="${LINE}" stroke-opacity="0.11" stroke-width="1.8" />`;

    case 'ribbons':
      return `
  <polygon points="-60,510 1140,290 1140,385 -60,605" fill="url(#ribbonLight)" />
  <polygon points="-60,690 1140,470 1140,535 -60,755" fill="url(#ribbonBlue)" />
  <line x1="-40" y1="510" x2="1120" y2="290" stroke="${LINE}" stroke-opacity="0.14" stroke-width="1.5" />
  <line x1="-40" y1="755" x2="1120" y2="535" stroke="${ACCENT}" stroke-opacity="0.45" stroke-width="2" />`;

    case 'dotgrid': {
      const dots: string[] = [];
      for (let r = 0; r < 6; r++) {
        for (let c = 0; c < 5; c++) {
          const lx = 72 + c * 28;
          const ly = 320 + r * 28;
          dots.push(`<circle cx="${lx}" cy="${ly}" r="3.2" fill="${LINE}" fill-opacity="0.18" />`);
          const rx = 896 + c * 28;
          const ry = 620 + r * 28;
          dots.push(`<circle cx="${rx}" cy="${ry}" r="3.2" fill="${LINE}" fill-opacity="0.18" />`);
        }
      }
      return `
  ${dots.join('\n  ')}
  <line x1="72" y1="504" x2="184" y2="504" stroke="${ACCENT}" stroke-opacity="0.65" stroke-width="3" stroke-linecap="round" />
  <line x1="896" y1="600" x2="1008" y2="600" stroke="${ACCENT}" stroke-opacity="0.65" stroke-width="3" stroke-linecap="round" />`;
    }

    case 'contours':
      return `
  <path d="M -30 340 Q 260 250 540 350 T 1110 320" fill="none" stroke="${LINE}" stroke-opacity="0.12" stroke-width="1.8" />
  <path d="M -30 410 Q 270 320 540 420 T 1110 390" fill="none" stroke="${LINE}" stroke-opacity="0.1" stroke-width="1.5" />
  <path d="M -30 480 Q 280 390 540 490 T 1110 460" fill="none" stroke="#ffffff" stroke-opacity="0.45" stroke-width="2.5" />
  <path d="M -30 550 Q 290 460 540 560 T 1110 530" fill="none" stroke="${LINE}" stroke-opacity="0.1" stroke-width="1.5" />
  <path d="M -30 620 Q 300 530 540 630 T 1110 600" fill="none" stroke="${ACCENT}" stroke-opacity="0.42" stroke-width="2" />
  <path d="M -30 690 Q 310 600 540 700 T 1110 670" fill="none" stroke="${LINE}" stroke-opacity="0.12" stroke-width="1.8" />
  <path d="M -30 760 Q 320 670 540 770 T 1110 740" fill="none" stroke="#ffffff" stroke-opacity="0.45" stroke-width="2.2" />`;

    case 'lightbeams':
      return `
  <polygon points="160,180 370,180 610,960 330,960" fill="url(#beamSoft)" />
  <polygon points="590,180 860,180 1050,960 760,960" fill="url(#beamSoft)" />
  <line x1="88" y1="310" x2="88" y2="790" stroke="${LINE}" stroke-opacity="0.13" stroke-width="1.5" />
  <line x1="992" y1="310" x2="992" y2="790" stroke="${LINE}" stroke-opacity="0.13" stroke-width="1.5" />
  <line x1="88" y1="430" x2="88" y2="520" stroke="${ACCENT}" stroke-opacity="0.7" stroke-width="3" stroke-linecap="round" />
  <line x1="992" y1="580" x2="992" y2="670" stroke="${ACCENT}" stroke-opacity="0.7" stroke-width="3" stroke-linecap="round" />`;

    case 'editorial':
      return `
  <line x1="78" y1="296" x2="78" y2="810" stroke="${LINE}" stroke-opacity="0.15" stroke-width="1.8" stroke-linecap="round" />
  <line x1="1002" y1="296" x2="1002" y2="810" stroke="${LINE}" stroke-opacity="0.15" stroke-width="1.8" stroke-linecap="round" />
  <path d="M 78 342 L 78 296 L 124 296" fill="none" stroke="${ACCENT}" stroke-opacity="0.8" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" />
  <path d="M 956 296 L 1002 296 L 1002 342" fill="none" stroke="${ACCENT}" stroke-opacity="0.8" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" />
  <path d="M 78 764 L 78 810 L 124 810" fill="none" stroke="${LINE}" stroke-opacity="0.28" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" />
  <path d="M 956 810 L 1002 810 L 1002 764" fill="none" stroke="${LINE}" stroke-opacity="0.28" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" />`;

    case 'curves':
      return `
  <path d="M -20 790 C 180 610, 290 360, 560 280 C 780 215, 960 290, 1100 220" fill="none" stroke="${LINE}" stroke-opacity="0.14" stroke-width="2.2" />
  <path d="M -20 830 C 210 650, 320 400, 590 320 C 810 255, 980 330, 1100 260" fill="none" stroke="${ACCENT}" stroke-opacity="0.45" stroke-width="2" stroke-dasharray="10 10" stroke-linecap="round" />
  <path d="M -20 330 C 230 390, 420 680, 740 740 C 900 770, 1010 730, 1100 680" fill="none" stroke="#ffffff" stroke-opacity="0.55" stroke-width="3" />`;

    case 'diagonals':
    default: {
      const leftLines = Array.from({ length: 6 }, (_, i) => {
        const y = 310 + i * 28;
        return `<line x1="48" y1="${y}" x2="170" y2="${y - 68}" stroke="${LINE}" stroke-opacity="${0.18 - i * 0.015}" stroke-width="2" stroke-linecap="round" />`;
      }).join('\n  ');
      const rightLines = Array.from({ length: 6 }, (_, i) => {
        const y = 630 + i * 28;
        return `<line x1="910" y1="${y}" x2="1032" y2="${y - 68}" stroke="${LINE}" stroke-opacity="${0.18 - i * 0.015}" stroke-width="2" stroke-linecap="round" />`;
      }).join('\n  ');
      return `
  ${leftLines}
  ${rightLines}
  <line x1="48" y1="282" x2="170" y2="214" stroke="${ACCENT}" stroke-opacity="0.6" stroke-width="3" stroke-linecap="round" />
  <line x1="910" y1="802" x2="1032" y2="734" stroke="${ACCENT}" stroke-opacity="0.6" stroke-width="3" stroke-linecap="round" />`;
    }
  }
}

function buildStudioBackdropSvg(variant: FrameVariant): string {
  return `
<svg width="1080" height="1350" viewBox="0 0 1080 1350" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="topWash" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#f2f7ff" stop-opacity="0.96" />
      <stop offset="62%" stop-color="#edf4ff" stop-opacity="0.82" />
      <stop offset="100%" stop-color="#edf4ff" stop-opacity="0" />
    </linearGradient>
    <linearGradient id="bottomWash" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#e8f1ff" stop-opacity="0" />
      <stop offset="30%" stop-color="#e8f1ff" stop-opacity="0.88" />
      <stop offset="100%" stop-color="#dfecff" stop-opacity="0.98" />
    </linearGradient>
    <radialGradient id="studioKey" cx="50%" cy="44%" r="42%">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.62" />
      <stop offset="55%" stop-color="#f0f6ff" stop-opacity="0.28" />
      <stop offset="100%" stop-color="#eaf2ff" stop-opacity="0" />
    </radialGradient>
    <linearGradient id="ribbonLight" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.05" />
      <stop offset="50%" stop-color="#ffffff" stop-opacity="0.34" />
      <stop offset="100%" stop-color="#ffffff" stop-opacity="0.08" />
    </linearGradient>
    <linearGradient id="ribbonBlue" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#bfdbfe" stop-opacity="0.08" />
      <stop offset="50%" stop-color="#93c5fd" stop-opacity="0.24" />
      <stop offset="100%" stop-color="#bfdbfe" stop-opacity="0.08" />
    </linearGradient>
    <linearGradient id="beamSoft" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.4" />
      <stop offset="70%" stop-color="#ffffff" stop-opacity="0.12" />
      <stop offset="100%" stop-color="#ffffff" stop-opacity="0" />
    </linearGradient>
  </defs>

  <rect x="0" y="0" width="1080" height="350" fill="url(#topWash)" />
  <rect x="0" y="160" width="1080" height="820" fill="url(#studioKey)" />
${frameMarkup(variant)}

  <rect x="0" y="750" width="1080" height="600" fill="url(#bottomWash)" />
</svg>
`;
}

export async function loadOriginalPhotoBackdrop(url?: string): Promise<Buffer | null> {
  const trimmed = (url || '').trim();
  if (!trimmed.startsWith('http://') && !trimmed.startsWith('https://')) return null;
  try {
    const res = await fetch(trimmed);
    if (!res.ok) return null;
    const buf = Buffer.from(await res.arrayBuffer());
    return buf.length > 0 ? buf : null;
  } catch {
    return null;
  }
}

function buildPhotoBackdropWashSvg(template: BuiltinPosterTemplate): string {
  if (template === 'diagonal') {
    return `
<svg width="1080" height="1350" viewBox="0 0 1080 1350" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="photoTopWashDiag" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#f5f9ff" stop-opacity="0.96" />
      <stop offset="56%" stop-color="#eef5ff" stop-opacity="0.72" />
      <stop offset="100%" stop-color="#eef5ff" stop-opacity="0" />
    </linearGradient>
    <linearGradient id="photoMidMistDiag" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#eef5ff" stop-opacity="0" />
      <stop offset="65%" stop-color="#eef5ff" stop-opacity="0.52" />
      <stop offset="100%" stop-color="#e5effe" stop-opacity="0.88" />
    </linearGradient>
  </defs>

  <rect x="0" y="0" width="1080" height="330" fill="url(#photoTopWashDiag)" />
  <rect x="0" y="750" width="1080" height="270" fill="url(#photoMidMistDiag)" />
</svg>
`;
  }

  return `
<svg width="1080" height="1350" viewBox="0 0 1080 1350" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="photoTopWash" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#f4f8ff" stop-opacity="0.96" />
      <stop offset="54%" stop-color="#eef5ff" stop-opacity="0.74" />
      <stop offset="100%" stop-color="#eef5ff" stop-opacity="0" />
    </linearGradient>
    <linearGradient id="photoBottomWash" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#edf4ff" stop-opacity="0" />
      <stop offset="34%" stop-color="#eef5ff" stop-opacity="0.88" />
      <stop offset="100%" stop-color="#ebf3ff" stop-opacity="0.99" />
    </linearGradient>
    <radialGradient id="photoCenterLift" cx="50%" cy="46%" r="44%">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.22" />
      <stop offset="100%" stop-color="#ffffff" stop-opacity="0" />
    </radialGradient>
  </defs>

  <rect x="0" y="0" width="1080" height="330" fill="url(#photoTopWash)" />
  <rect x="0" y="180" width="1080" height="780" fill="url(#photoCenterLift)" />
  <rect x="0" y="760" width="1080" height="590" fill="url(#photoBottomWash)" />
</svg>
`;
}

function buildDiagonalPanelSvg(): string {
  return `
<svg width="1080" height="1350" viewBox="0 0 1080 1350" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="diagBlueBg" x1="0.08" y1="0" x2="0.92" y2="1">
      <stop offset="0%" stop-color="#2260c4" />
      <stop offset="54%" stop-color="#194ca8" />
      <stop offset="100%" stop-color="#10367d" />
    </linearGradient>
    <linearGradient id="diagEdgeSheen" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#60a5fa" stop-opacity="0.32" />
      <stop offset="50%" stop-color="#93c5fd" stop-opacity="0.2" />
      <stop offset="100%" stop-color="#3b82f6" stop-opacity="0.24" />
    </linearGradient>
  </defs>
  <path
    d="M 0 1004 Q 0 956 48 951.6 L 1032 860.4 Q 1080 856 1080 904 L 1080 1350 L 0 1350 Z"
    fill="url(#diagBlueBg)"
  />
  <path
    d="M 0 1004 Q 0 956 48 951.6 L 1032 860.4 Q 1080 856 1080 904"
    fill="none"
    stroke="url(#diagEdgeSheen)"
    stroke-width="2"
  />
</svg>
`;
}

let lastFrameVariant: FrameVariant | null = null;
let lastTemplateId: ConcretePosterTemplate | null = null;

function pickFrameVariant(): FrameVariant {
  const pool = lastFrameVariant
    ? FRAME_VARIANTS.filter((v) => v !== lastFrameVariant)
    : FRAME_VARIANTS;
  const chosen = pool[Math.floor(Math.random() * pool.length)];
  lastFrameVariant = chosen;
  return chosen;
}

export function resolveActivePosterTemplate(
  meta: PosterMeta,
  override?: ConcretePosterTemplate
): {
  templateId: ConcretePosterTemplate;
  customTemplate: CustomPosterTemplate | null;
} {
  const customList = Array.isArray(meta.custom_templates) ? meta.custom_templates : [];
  const findCustom = (id: string): CustomPosterTemplate | null => {
    if (!id.startsWith('custom:')) return null;
    const rawId = id.slice('custom:'.length);
    return customList.find((t) => t.id === rawId) || null;
  };

  if (override) {
    if (override === 'classic' || override === 'minimal' || override === 'diagonal') {
      return { templateId: override, customTemplate: null };
    }
    const found = findCustom(override);
    if (found) return { templateId: override, customTemplate: found };
    return { templateId: 'classic', customTemplate: null };
  }

  const requested = meta.template_id;
  if (requested === 'classic' || requested === 'minimal' || requested === 'diagonal') {
    return { templateId: requested, customTemplate: null };
  }
  if (requested && requested.startsWith('custom:')) {
    const found = findCustom(requested);
    if (found) return { templateId: requested as ConcretePosterTemplate, customTemplate: found };
    return { templateId: 'classic', customTemplate: null };
  }
  if (requested === 'random') {
    const fullPool: ConcretePosterTemplate[] = [
      ...POSTER_TEMPLATES,
      ...customList.map((t) => `custom:${t.id}` as ConcretePosterTemplate),
    ];
    const avoid = meta.last_template_id ?? lastTemplateId;
    const pool = avoid && fullPool.length > 1 ? fullPool.filter((t) => t !== avoid) : fullPool;
    const chosen = pool[Math.floor(Math.random() * pool.length)];
    lastTemplateId = chosen;
    return { templateId: chosen, customTemplate: findCustom(chosen) };
  }
  return { templateId: 'classic', customTemplate: null };
}

interface PosterRenderData {
  bgDataUrl: string;
  badgeText: string;
  titleText: string;
  subtitleText: string;
  speaker: { name: string; role: string };
  speaker2: { name: string; role: string } | null;
  benefits: string[];
  requirements: string[];
  meta: PosterMeta;
}

function renderClassicTemplate({
  bgDataUrl,
  badgeText,
  titleText,
  subtitleText,
  speaker,
  speaker2,
  benefits,
  requirements,
  meta,
}: PosterRenderData) {
  const titleFontSize =
    titleText.length > 32 ? '42px' : titleText.length > 22 ? '50px' : '58px';
  const subtitleFontSize = subtitleText.length > 48 ? '20px' : '23px';

  return (
    <div
      style={{
        width: '1080px',
        height: '1350px',
        display: 'flex',
        flexDirection: 'column',
        position: 'relative',
        backgroundColor: '#eaf3ff',
        fontFamily: '"Plus Jakarta Sans"',
        overflow: 'hidden',
      }}
    >
      <img
        src={bgDataUrl}
        alt=""
        width={1080}
        height={1350}
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '1080px',
          height: '1350px',
          objectFit: 'cover',
        }}
      />

      {/* Soft lower-waist studio mist seamlessly blending portrait base into info dock */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          bottom: 0,
          width: '1080px',
          height: '462px',
          display: 'flex',
          background:
            'linear-gradient(180deg, rgba(226,238,255,0) 0%, rgba(226,238,255,0.85) 22%, rgba(223,236,255,0.97) 40%, rgba(220,234,255,0.99) 100%)',
        }}
      />

      {/* Top Header Block */}
      <div
        style={{
          position: 'relative',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          paddingTop: '38px',
          paddingLeft: '56px',
          paddingRight: '56px',
          width: '100%',
        }}
      >
        {badgeText && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              backgroundColor: 'rgba(255, 255, 255, 0.84)',
              border: '1.5px solid rgba(16, 55, 117, 0.2)',
              borderRadius: '999px',
              padding: '6px 20px',
              marginBottom: '14px',
            }}
          >
            <div
              style={{
                width: '9px',
                height: '9px',
                borderRadius: '999px',
                backgroundColor: '#eab308',
                display: 'flex',
              }}
            />
            <span
              style={{
                fontSize: '14px',
                fontWeight: 800,
                letterSpacing: '0.1em',
                color: '#103775',
              }}
            >
              {badgeText}
            </span>
          </div>
        )}

        <div
          style={{
            display: 'flex',
            textAlign: 'center',
            justifyContent: 'center',
            fontSize: titleFontSize,
            fontWeight: 800,
            letterSpacing: '-0.025em',
            lineHeight: 1.08,
            color: '#0b2959',
            textShadow: '0 3px 16px rgba(255,255,255,0.95)',
          }}
        >
          {titleText}
        </div>

        <div
          style={{
            display: 'flex',
            textAlign: 'center',
            justifyContent: 'center',
            marginTop: '10px',
            fontSize: subtitleFontSize,
            fontWeight: 600,
            lineHeight: 1.28,
            color: '#1b4b94',
            backgroundColor: 'rgba(255,255,255,0.88)',
            border: '1px solid rgba(27,75,148,0.16)',
            borderRadius: '999px',
            padding: '6px 24px',
          }}
        >
          {subtitleText}
        </div>
      </div>

      {/* Center Stage Spacer */}
      <div style={{ flex: 1, display: 'flex' }} />

      {/* Speaker Nameplate(s) */}
      {(speaker.name || speaker2) && (
      <div
        style={{
          position: 'relative',
          display: 'flex',
          justifyContent: 'center',
          gap: '18px',
          paddingLeft: '48px',
          paddingRight: '48px',
          marginBottom: '14px',
          width: '100%',
        }}
      >
        {(speaker2 ? (speaker.name ? [speaker, speaker2] : [speaker2]) : [speaker]).map((spk, idx) => (
          <div
            key={idx}
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              backgroundColor: 'rgba(255, 255, 255, 0.96)',
              border: '2px solid rgba(23, 73, 150, 0.24)',
              borderRadius: '16px',
              padding: speaker2 ? '10px 26px' : '10px 34px',
              minWidth: speaker2 ? '290px' : '340px',
              boxShadow: '0 10px 26px rgba(11, 41, 89, 0.18)',
            }}
          >
            <div
              style={{
                display: 'flex',
                fontSize: speaker2 ? '21px' : '24px',
                fontWeight: 800,
                letterSpacing: '-0.015em',
                color: '#0b2959',
              }}
            >
              {spk.name}
            </div>
            {spk.role && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  marginTop: '3px',
                }}
              >
                <div
                  style={{
                    width: '7px',
                    height: '7px',
                    borderRadius: '999px',
                    backgroundColor: '#eab308',
                    display: 'flex',
                  }}
                />
                <span
                  style={{
                    fontSize: speaker2 ? '14px' : '15px',
                    fontWeight: 600,
                    color: '#1d56a8',
                    letterSpacing: '0.01em',
                  }}
                >
                  {spk.role}
                </span>
              </div>
            )}
          </div>
        ))}
      </div>
      )}

      {/* Bottom Information Architecture */}
      <div
        style={{
          position: 'relative',
          display: 'flex',
          flexDirection: 'column',
          gap: '14px',
          paddingLeft: '48px',
          paddingRight: '48px',
          paddingBottom: '22px',
          width: '100%',
        }}
      >
        {/* Row 1: Date | Time | Location */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: 'linear-gradient(135deg, #1d5bbf 0%, #0e336e 100%)',
            border: '2px solid rgba(255,255,255,0.9)',
            borderRadius: '18px',
            padding: '18px 24px',
            color: '#ffffff',
            boxShadow: '0 10px 24px rgba(11,41,89,0.24)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: 1 }}>
            <div
              style={{
                width: '42px',
                height: '42px',
                borderRadius: '10px',
                backgroundColor: 'rgba(255,255,255,0.15)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fde047" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                <line x1="16" y1="2" x2="16" y2="6" />
                <line x1="8" y1="2" x2="8" y2="6" />
                <line x1="3" y1="10" x2="21" y2="10" />
              </svg>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <span style={{ fontSize: '11px', color: '#bfdbfe', fontWeight: 800, letterSpacing: '0.07em' }}>
                TANGGAL
              </span>
              <span style={{ fontSize: '18px', fontWeight: 800, lineHeight: 1.25 }}>{meta.tanggal}</span>
            </div>
          </div>

          <div style={{ width: '1.5px', height: '40px', backgroundColor: 'rgba(255,255,255,0.24)', margin: '0 14px', display: 'flex' }} />

          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: 1 }}>
            <div
              style={{
                width: '42px',
                height: '42px',
                borderRadius: '10px',
                backgroundColor: 'rgba(255,255,255,0.15)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fde047" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="9" />
                <polyline points="12 7 12 12 15.5 14" />
              </svg>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <span style={{ fontSize: '11px', color: '#bfdbfe', fontWeight: 800, letterSpacing: '0.07em' }}>
                WAKTU
              </span>
              <span style={{ fontSize: '18px', fontWeight: 800, lineHeight: 1.25 }}>{meta.jam}</span>
            </div>
          </div>

          <div style={{ width: '1.5px', height: '40px', backgroundColor: 'rgba(255,255,255,0.24)', margin: '0 14px', display: 'flex' }} />

          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: 1 }}>
            <div
              style={{
                width: '42px',
                height: '42px',
                borderRadius: '10px',
                backgroundColor: 'rgba(255,255,255,0.15)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fde047" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 10c0 7-9 13-9 13S3 17 3 10a9 9 0 0 1 18 0z" />
                <circle cx="12" cy="10" r="3" />
              </svg>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <span style={{ fontSize: '11px', color: '#bfdbfe', fontWeight: 800, letterSpacing: '0.07em' }}>
                LOKASI
              </span>
              <span style={{ fontSize: '17px', fontWeight: 800, lineHeight: 1.25 }}>{meta.lokasi}</span>
            </div>
          </div>
        </div>

        {/* Row 2: Benefit Card | Info & Contact Card */}
        <div style={{ display: 'flex', gap: '14px', width: '100%' }}>
          <div
            style={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              background: 'linear-gradient(145deg, #2162c7 0%, #113b7d 100%)',
              border: '2px solid rgba(255,255,255,0.9)',
              borderRadius: '18px',
              padding: '18px 22px',
              color: '#ffffff',
              boxShadow: '0 8px 20px rgba(11,41,89,0.2)',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignSelf: 'flex-start',
                backgroundColor: '#fef08a',
                color: '#0b2959',
                fontSize: '13px',
                fontWeight: 800,
                letterSpacing: '0.05em',
                padding: '5px 12px',
                borderRadius: '8px',
                marginBottom: '12px',
              }}
            >
              BENEFIT PESERTA
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {benefits.map((item, idx) => (
                <div
                  key={idx}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    fontSize: '16px',
                    fontWeight: 600,
                    lineHeight: 1.3,
                  }}
                >
                  <div
                    style={{
                      width: '7px',
                      height: '7px',
                      borderRadius: '999px',
                      backgroundColor: '#fde047',
                      display: 'flex',
                      flexShrink: 0,
                    }}
                  />
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </div>

          <div
            style={{
              flex: 1.28,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              background: 'linear-gradient(145deg, #2162c7 0%, #113b7d 100%)',
              border: '2px solid rgba(255,255,255,0.9)',
              borderRadius: '18px',
              padding: '18px 22px',
              color: '#ffffff',
              boxShadow: '0 8px 20px rgba(11,41,89,0.2)',
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <div
                style={{
                  display: 'flex',
                  alignSelf: 'flex-start',
                  backgroundColor: '#ffffff',
                  color: '#0e336e',
                  fontSize: '13px',
                  fontWeight: 800,
                  letterSpacing: '0.05em',
                  padding: '5px 12px',
                  borderRadius: '8px',
                  marginBottom: '12px',
                }}
              >
                INFO &amp; PENDAFTARAN
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
                {requirements.map((item, idx) => (
                  <div
                    key={idx}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px',
                      fontSize: '15px',
                      fontWeight: 600,
                      lineHeight: 1.3,
                    }}
                  >
                    <div
                      style={{
                        width: '6px',
                        height: '6px',
                        borderRadius: '999px',
                        backgroundColor: '#93c5fd',
                        display: 'flex',
                        flexShrink: 0,
                      }}
                    />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginTop: '14px',
                backgroundColor: 'rgba(8, 24, 57, 0.48)',
                border: '1.5px solid rgba(254, 240, 138, 0.5)',
                borderRadius: '10px',
                padding: '9px 14px',
              }}
            >
              <span style={{ fontSize: '12px', fontWeight: 800, color: '#fde047', letterSpacing: '0.06em' }}>
                NARAHUBUNG
              </span>
              <span style={{ fontSize: '16px', fontWeight: 800, color: '#ffffff' }}>
                {meta.kontak}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Footer Bar */}
      <div
        style={{
          position: 'relative',
          width: '1080px',
          height: '52px',
          backgroundColor: '#0b2959',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#ffffff',
          fontSize: '17px',
          fontWeight: 800,
          letterSpacing: '0.02em',
        }}
      >
        {meta.penyelenggara}
      </div>
    </div>
  );
}

function renderMinimalTemplate({
  bgDataUrl,
  badgeText,
  titleText,
  subtitleText,
  speaker,
  speaker2,
  benefits,
  requirements,
  meta,
}: PosterRenderData) {
  const titleFontSize =
    titleText.length > 30 ? '46px' : titleText.length > 20 ? '56px' : '72px';
  const subtitleFontSize = subtitleText.length > 48 ? '21px' : '26px';
  const scheduleCombinedLen =
    (meta.tanggal || '').length + (meta.jam || '').length + (meta.lokasi || '').length;
  const scheduleFontSize = scheduleCombinedLen > 54 ? '18px' : '21px';
  const listFontSize =
    [...benefits, ...requirements].some((item) => item.length > 34) ? '17px' : '19px';
  const contactFontSize = (meta.kontak || '').length > 26 ? '16px' : '18px';
  const organizerText = (meta.penyelenggara || '').trim();

  return (
    <div
      style={{
        width: '1080px',
        height: '1350px',
        display: 'flex',
        flexDirection: 'column',
        position: 'relative',
        backgroundColor: '#eef5ff',
        fontFamily: '"Plus Jakarta Sans"',
        overflow: 'hidden',
      }}
    >
      <img
        src={bgDataUrl}
        alt=""
        width={1080}
        height={1350}
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '1080px',
          height: '1350px',
          objectFit: 'cover',
        }}
      />

      {/* Airy ice-white lower mist smoothly dissolving speaker waist into clean boxless footer */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          bottom: 0,
          width: '1080px',
          height: '516px',
          display: 'flex',
          background:
            'linear-gradient(180deg, rgba(238,245,255,0) 0%, rgba(238,245,255,0.84) 19%, rgba(238,245,255,0.98) 31%, rgba(236,243,255,1) 100%)',
        }}
      />

      {/* Centered Top Header */}
      <div
        style={{
          position: 'relative',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          paddingTop: '26px',
          paddingLeft: '56px',
          paddingRight: '56px',
          width: '100%',
        }}
      >
        {badgeText && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              backgroundColor: 'rgba(255, 255, 255, 0.72)',
              border: '1.5px solid rgba(11, 41, 89, 0.18)',
              borderRadius: '999px',
              padding: '6px 22px',
              marginBottom: '12px',
            }}
          >
            <div
              style={{
                width: '10px',
                height: '10px',
                borderRadius: '999px',
                backgroundColor: '#eab308',
                display: 'flex',
              }}
            />
            <span
              style={{
                fontSize: '16px',
                fontWeight: 800,
                letterSpacing: '0.06em',
                color: '#0e2c5c',
              }}
            >
              {badgeText}
            </span>
          </div>
        )}

        <div
          style={{
            display: 'flex',
            textAlign: 'center',
            justifyContent: 'center',
            fontSize: titleFontSize,
            fontWeight: 800,
            letterSpacing: '-0.025em',
            lineHeight: 1.06,
            color: '#0b2550',
          }}
        >
          {titleText}
        </div>

        <div
          style={{
            display: 'flex',
            textAlign: 'center',
            justifyContent: 'center',
            marginTop: '12px',
            fontSize: subtitleFontSize,
            fontWeight: 600,
            lineHeight: 1.25,
            color: '#0f2f66',
            backgroundColor: 'rgba(255, 255, 255, 0.62)',
            border: '1.5px solid rgba(11, 41, 89, 0.22)',
            borderRadius: '999px',
            padding: '9px 30px',
          }}
        >
          {subtitleText}
        </div>
      </div>

      {/* Open Portrait Stage */}
      <div style={{ flex: 1, display: 'flex' }} />

      {/* Royal-Blue Pill Speaker Nameplate(s) */}
      {(speaker.name || speaker2) && (
      <div
        style={{
          position: 'relative',
          display: 'flex',
          justifyContent: 'center',
          gap: '22px',
          paddingLeft: '48px',
          paddingRight: '48px',
          width: '100%',
          marginBottom: '30px',
        }}
      >
        {(speaker2 ? (speaker.name ? [speaker, speaker2] : [speaker2]) : [speaker]).map((spk, idx) => (
          <div
            key={idx}
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              background: 'linear-gradient(180deg, #265ec0 0%, #1b4a9c 100%)',
              borderRadius: '999px',
              padding: speaker2 ? '11px 36px' : '12px 54px',
              minWidth: speaker2 ? '240px' : '220px',
              boxShadow: '0 10px 26px rgba(18, 56, 125, 0.26)',
            }}
          >
            <span
              style={{
                fontSize: speaker2 ? '23px' : '27px',
                fontWeight: 800,
                color: '#ffffff',
                letterSpacing: '-0.015em',
                lineHeight: 1.15,
              }}
            >
              {spk.name}
            </span>
            {spk.role && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '7px',
                  marginTop: '3px',
                }}
              >
                <div
                  style={{
                    width: '6px',
                    height: '6px',
                    borderRadius: '999px',
                    backgroundColor: '#dbeafe',
                    display: 'flex',
                  }}
                />
                <span
                  style={{
                    fontSize: speaker2 ? '15px' : '16px',
                    fontWeight: 600,
                    color: '#dbeafe',
                  }}
                >
                  {spk.role}
                </span>
              </div>
            )}
          </div>
        ))}
      </div>
      )}

      {/* Boxless Horizontal Schedule Strip */}
      <div
        style={{
          position: 'relative',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: scheduleCombinedLen > 54 ? '16px' : '22px',
          paddingLeft: '48px',
          paddingRight: '48px',
          marginBottom: '20px',
          width: '100%',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#0f2d5e" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
            <line x1="16" y1="2" x2="16" y2="6" />
            <line x1="8" y1="2" x2="8" y2="6" />
            <line x1="3" y1="10" x2="21" y2="10" />
          </svg>
          <span style={{ fontSize: scheduleFontSize, fontWeight: 600, color: '#0b2550' }}>
            {meta.tanggal}
          </span>
        </div>

        <div style={{ width: '7px', height: '7px', borderRadius: '999px', backgroundColor: '#0b2550', display: 'flex', flexShrink: 0 }} />

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#0f2d5e" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="9" />
            <polyline points="12 7 12 12 15.5 14" />
          </svg>
          <span style={{ fontSize: scheduleFontSize, fontWeight: 600, color: '#0b2550' }}>
            {meta.jam}
          </span>
        </div>

        <div style={{ width: '7px', height: '7px', borderRadius: '999px', backgroundColor: '#0b2550', display: 'flex', flexShrink: 0 }} />

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#0f2d5e" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 10c0 7-9 13-9 13S3 17 3 10a9 9 0 0 1 18 0z" />
            <circle cx="12" cy="10" r="3" />
          </svg>
          <span style={{ fontSize: scheduleFontSize, fontWeight: 600, color: '#0b2550' }}>
            {meta.lokasi}
          </span>
        </div>
      </div>

      {/* Subtle Horizontal Hairline */}
      <div
        style={{
          position: 'relative',
          display: 'flex',
          paddingLeft: '64px',
          paddingRight: '64px',
          marginBottom: '22px',
          width: '100%',
        }}
      >
        <div
          style={{
            width: '100%',
            height: '1.5px',
            backgroundColor: 'rgba(11, 41, 89, 0.2)',
            display: 'flex',
          }}
        />
      </div>

      {/* Boxless 2-Column Benefit & Registration Details */}
      <div
        style={{
          position: 'relative',
          display: 'flex',
          alignItems: 'stretch',
          paddingLeft: '68px',
          paddingRight: '68px',
          paddingBottom: organizerText ? '14px' : '32px',
          width: '100%',
        }}
      >
        {/* Left: Benefit Peserta */}
        <div
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            paddingRight: '34px',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignSelf: 'flex-start',
              backgroundColor: '#fef08a',
              color: '#0b2550',
              fontSize: '15px',
              fontWeight: 800,
              letterSpacing: '0.03em',
              padding: '6px 16px',
              borderRadius: '10px',
              marginBottom: '14px',
            }}
          >
            BENEFIT PESERTA
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '9px' }}>
            {benefits.map((item, idx) => (
              <div
                key={idx}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '11px',
                  fontSize: listFontSize,
                  fontWeight: 600,
                  color: '#0f2544',
                  lineHeight: 1.3,
                }}
              >
                <div
                  style={{
                    width: '6px',
                    height: '6px',
                    borderRadius: '999px',
                    backgroundColor: '#0b2550',
                    display: 'flex',
                    flexShrink: 0,
                  }}
                />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Center Vertical Hairline */}
        <div
          style={{
            width: '1.5px',
            backgroundColor: 'rgba(11, 41, 89, 0.16)',
            marginTop: '4px',
            marginBottom: '4px',
            display: 'flex',
          }}
        />

        {/* Right: Info & Pendaftaran + Outlined Contact Pill */}
        <div
          style={{
            flex: 1.18,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            paddingLeft: '40px',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <div
              style={{
                display: 'flex',
                alignSelf: 'flex-start',
                backgroundColor: '#bfdbfe',
                color: '#0b2550',
                fontSize: '15px',
                fontWeight: 800,
                letterSpacing: '0.03em',
                padding: '6px 16px',
                borderRadius: '10px',
                marginBottom: '14px',
              }}
            >
              INFO &amp; PENDAFTARAN
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '9px' }}>
              {requirements.map((item, idx) => (
                <div
                  key={idx}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '11px',
                    fontSize: listFontSize,
                    fontWeight: 600,
                    color: '#0f2544',
                    lineHeight: 1.3,
                  }}
                >
                  <div
                    style={{
                      width: '6px',
                      height: '6px',
                      borderRadius: '999px',
                      backgroundColor: '#0b2550',
                      display: 'flex',
                      flexShrink: 0,
                    }}
                  />
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
              marginTop: '16px',
              backgroundColor: 'rgba(255, 255, 255, 0.52)',
              border: '1.8px solid rgba(11, 41, 89, 0.44)',
              borderRadius: '14px',
              padding: '9px 18px',
            }}
          >
            <span style={{ fontSize: contactFontSize, fontWeight: 600, color: '#0f2544' }}>
              Narahubung:
            </span>
            <span style={{ fontSize: contactFontSize, fontWeight: 800, color: '#0b2550' }}>
              {meta.kontak}
            </span>
          </div>
        </div>
      </div>

      {/* Subtle Organizer Footer */}
      {organizerText && (
        <div
          style={{
            position: 'relative',
            display: 'flex',
            justifyContent: 'center',
            paddingBottom: '14px',
            width: '100%',
            fontSize: '12px',
            fontWeight: 600,
            color: 'rgba(11, 41, 89, 0.5)',
            letterSpacing: '0.02em',
          }}
        >
          {organizerText}
        </div>
      )}
    </div>
  );
}

function renderDiagonalTemplate({
  bgDataUrl,
  badgeText,
  titleText,
  subtitleText,
  speaker,
  speaker2,
  benefits,
  requirements,
  meta,
}: PosterRenderData) {
  const titleFontSize =
    titleText.length > 30 ? '48px' : titleText.length > 20 ? '60px' : '76px';
  const subtitleFontSize = subtitleText.length > 48 ? '21px' : '26px';
  const speakerCombinedLen = speaker2
    ? speaker.name.length + speaker.role.length + speaker2.name.length + speaker2.role.length
    : speaker.name.length + speaker.role.length;
  const speakerNameSize = speaker2
    ? speakerCombinedLen > 52
      ? '19px'
      : '23px'
    : speakerCombinedLen > 28
    ? '27px'
    : '34px';
  const speakerRoleSize = speaker2
    ? speakerCombinedLen > 52
      ? '16px'
      : '19px'
    : speakerCombinedLen > 28
    ? '23px'
    : '30px';
  const scheduleCombinedLen =
    (meta.tanggal || '').length + (meta.jam || '').length + (meta.lokasi || '').length;
  const scheduleFontSize = scheduleCombinedLen > 54 ? '18px' : '21px';
  const listFontSize =
    [...benefits, ...requirements].some((item) => item.length > 34) ? '16px' : '18px';
  const contactFontSize = (meta.kontak || '').length > 24 ? '15px' : '17px';
  const organizerText = (meta.penyelenggara || '').trim();

  return (
    <div
      style={{
        width: '1080px',
        height: '1350px',
        display: 'flex',
        flexDirection: 'column',
        position: 'relative',
        backgroundColor: '#eaf3ff',
        fontFamily: '"Plus Jakarta Sans"',
        overflow: 'hidden',
      }}
    >
      <img
        src={bgDataUrl}
        alt=""
        width={1080}
        height={1350}
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '1080px',
          height: '1350px',
          objectFit: 'cover',
        }}
      />

      {/* Left-Aligned Bold Editorial Header */}
      <div
        style={{
          position: 'relative',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-start',
          paddingTop: '34px',
          paddingLeft: '58px',
          paddingRight: '58px',
          width: '100%',
        }}
      >
        {badgeText && (
          <div
            style={{
              display: 'flex',
              fontSize: '22px',
              fontWeight: 800,
              letterSpacing: '0.03em',
              color: '#0b2550',
              marginBottom: '6px',
            }}
          >
            {badgeText}
          </div>
        )}

        <div
          style={{
            display: 'flex',
            textAlign: 'left',
            fontSize: titleFontSize,
            fontWeight: 800,
            letterSpacing: '-0.025em',
            lineHeight: 1.04,
            color: '#0b2550',
          }}
        >
          {titleText}
        </div>

        <div
          style={{
            display: 'flex',
            marginTop: '14px',
            fontSize: subtitleFontSize,
            fontWeight: 600,
            lineHeight: 1.25,
            color: '#0b2550',
            backgroundColor: 'rgba(255, 255, 255, 0.8)',
            border: '1.5px solid rgba(11, 41, 89, 0.16)',
            borderRadius: '999px',
            padding: '9px 26px',
          }}
        >
          {subtitleText}
        </div>
      </div>

      {/* Content Anchored Inside the Slanted Royal-Blue Bottom Sheet */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: '954px',
          width: '1080px',
          height: '396px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          paddingLeft: '64px',
          paddingRight: '64px',
          paddingBottom: organizerText ? '14px' : '26px',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', width: '100%' }}>
          {/* Speaker Row (1 or 2 speakers) */}
          {(speaker.name || speaker2) && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: speaker2 ? '20px' : '14px',
              width: '100%',
            }}
          >
            {speaker.name && (
            <div style={{ display: 'flex', alignItems: 'center', gap: speaker2 ? '9px' : '14px' }}>
              <span
                style={{
                  fontSize: speakerNameSize,
                  fontWeight: 800,
                  color: '#ffffff',
                  letterSpacing: '-0.015em',
                }}
              >
                {speaker.name}
              </span>
              {speaker.role && (
                <>
                  <div
                    style={{
                      width: speaker2 ? '8px' : '10px',
                      height: speaker2 ? '8px' : '10px',
                      borderRadius: '999px',
                      backgroundColor: '#facc15',
                      display: 'flex',
                      flexShrink: 0,
                    }}
                  />
                  <span
                    style={{
                      fontSize: speakerRoleSize,
                      fontWeight: 600,
                      color: '#e2eeff',
                    }}
                  >
                    {speaker.role}
                  </span>
                </>
              )}
            </div>
            )}

            {speaker.name && speaker2 && (
              <div
                style={{
                  width: '1.5px',
                  height: '26px',
                  backgroundColor: 'rgba(255, 255, 255, 0.34)',
                  display: 'flex',
                  flexShrink: 0,
                }}
              />
            )}

            {speaker2 && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '9px' }}>
                <span
                  style={{
                    fontSize: speakerNameSize,
                    fontWeight: 800,
                    color: '#ffffff',
                    letterSpacing: '-0.015em',
                  }}
                >
                  {speaker2.name}
                </span>
                {speaker2.role && (
                  <>
                    <div
                      style={{
                        width: '8px',
                        height: '8px',
                        borderRadius: '999px',
                        backgroundColor: '#facc15',
                        display: 'flex',
                        flexShrink: 0,
                      }}
                    />
                    <span
                      style={{
                        fontSize: speakerRoleSize,
                        fontWeight: 600,
                        color: '#e2eeff',
                      }}
                    >
                      {speaker2.role}
                    </span>
                  </>
                )}
              </div>
            )}
          </div>
          )}

          {/* Horizontal Schedule Strip with Vertical Hairlines */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: scheduleCombinedLen > 54 ? '18px' : '26px',
              marginTop: '24px',
              width: '100%',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                <line x1="16" y1="2" x2="16" y2="6" />
                <line x1="8" y1="2" x2="8" y2="6" />
                <line x1="3" y1="10" x2="21" y2="10" />
              </svg>
              <span style={{ fontSize: scheduleFontSize, fontWeight: 800, color: '#ffffff' }}>
                {meta.tanggal}
              </span>
            </div>

            <div style={{ width: '1.5px', height: '26px', backgroundColor: 'rgba(255,255,255,0.28)', display: 'flex', flexShrink: 0 }} />

            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="9" />
                <polyline points="12 7 12 12 15.5 14" />
              </svg>
              <span style={{ fontSize: scheduleFontSize, fontWeight: 800, color: '#ffffff' }}>
                {meta.jam}
              </span>
            </div>

            <div style={{ width: '1.5px', height: '26px', backgroundColor: 'rgba(255,255,255,0.28)', display: 'flex', flexShrink: 0 }} />

            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 10c0 7-9 13-9 13S3 17 3 10a9 9 0 0 1 18 0z" />
                <circle cx="12" cy="10" r="3" />
              </svg>
              <span style={{ fontSize: scheduleFontSize, fontWeight: 800, color: '#ffffff' }}>
                {meta.lokasi}
              </span>
            </div>
          </div>

          {/* Full-Width White Hairline */}
          <div
            style={{
              width: '100%',
              height: '1.5px',
              backgroundColor: 'rgba(255, 255, 255, 0.24)',
              marginTop: '20px',
              marginBottom: '24px',
              display: 'flex',
            }}
          />

          {/* 2-Column White Details */}
          <div style={{ display: 'flex', gap: '42px', width: '100%' }}>
            {/* Left: Benefit Peserta */}
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
              <div
                style={{
                  display: 'flex',
                  alignSelf: 'flex-start',
                  backgroundColor: '#fef08a',
                  color: '#0b2550',
                  fontSize: '15px',
                  fontWeight: 800,
                  letterSpacing: '0.03em',
                  padding: '6px 16px',
                  borderRadius: '10px',
                  marginBottom: '12px',
                }}
              >
                BENEFIT PESERTA
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {benefits.map((item, idx) => (
                  <div
                    key={idx}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px',
                      fontSize: listFontSize,
                      fontWeight: 600,
                      color: '#f8fbff',
                      lineHeight: 1.28,
                    }}
                  >
                    <div
                      style={{
                        width: '6px',
                        height: '6px',
                        borderRadius: '999px',
                        backgroundColor: '#fde047',
                        display: 'flex',
                        flexShrink: 0,
                      }}
                    />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Right: Info & Pendaftaran + Gold-Bordered Contact Pill */}
            <div
              style={{
                flex: 1.24,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
              }}
            >
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <div
                  style={{
                    display: 'flex',
                    alignSelf: 'flex-start',
                    backgroundColor: '#ffffff',
                    color: '#0b2550',
                    fontSize: '15px',
                    fontWeight: 800,
                    letterSpacing: '0.03em',
                    padding: '6px 16px',
                    borderRadius: '10px',
                    marginBottom: '12px',
                  }}
                >
                  INFO &amp; PENDAFTARAN
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {requirements.map((item, idx) => (
                    <div
                      key={idx}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '10px',
                        fontSize: listFontSize,
                        fontWeight: 600,
                        color: '#f8fbff',
                        lineHeight: 1.28,
                      }}
                    >
                      <div
                        style={{
                          width: '6px',
                          height: '6px',
                          borderRadius: '999px',
                          backgroundColor: '#93c5fd',
                          display: 'flex',
                          flexShrink: 0,
                        }}
                      />
                      <span>{item}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                  marginTop: '14px',
                  backgroundColor: 'rgba(8, 25, 62, 0.42)',
                  border: '1.8px solid rgba(253, 224, 71, 0.72)',
                  borderRadius: '12px',
                  padding: '9px 16px',
                }}
              >
                <span style={{ fontSize: contactFontSize, fontWeight: 800, color: '#fde047' }}>
                  Hubungi / Narahubung:
                </span>
                <span style={{ fontSize: contactFontSize, fontWeight: 800, color: '#ffffff' }}>
                  {meta.kontak}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Subtle Organizer Line */}
        {organizerText && (
          <div
            style={{
              display: 'flex',
              justifyContent: 'center',
              width: '100%',
              fontSize: '12px',
              fontWeight: 600,
              color: 'rgba(219, 234, 254, 0.6)',
              letterSpacing: '0.02em',
            }}
          >
            {organizerText}
          </div>
        )}
      </div>
    </div>
  );
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '').trim();
  if (clean.length !== 6) return `rgba(238,245,255,${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) {
    return `rgba(238,245,255,${alpha})`;
  }
  return `rgba(${r},${g},${b},${alpha})`;
}

interface CustomZoneStyle {
  topIsDark: boolean;
  bottomIsDark: boolean;
  topBgHex: string;
  bottomBgHex: string;
  topHasContent: boolean;
  bottomHasContent: boolean;
  brandHex: string;
  brandDarkHex: string;
  accentHex: string;
  bottomStyle: 'cards' | 'clean';
}

function buildCustomTopCoverSvg(_topBgHex: string, midBgHex: string): string {
  return `
<svg width="1080" height="1350" viewBox="0 0 1080 1350" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="customTopCover" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${midBgHex}" stop-opacity="1" />
      <stop offset="76%" stop-color="${midBgHex}" stop-opacity="1" />
      <stop offset="90%" stop-color="${midBgHex}" stop-opacity="0.88" />
      <stop offset="100%" stop-color="${midBgHex}" stop-opacity="0" />
    </linearGradient>
  </defs>
  <rect x="0" y="0" width="1080" height="370" fill="url(#customTopCover)" />
</svg>
`;
}

function renderCustomTemplate(
  {
    bgDataUrl,
    badgeText,
    titleText,
    subtitleText,
    speaker,
    speaker2,
    benefits,
    requirements,
    meta,
  }: PosterRenderData,
  zone: CustomZoneStyle
) {
  const {
    topIsDark,
    bottomIsDark,
    bottomBgHex,
    bottomHasContent,
    brandHex,
    brandDarkHex,
    accentHex,
    bottomStyle,
  } = zone;
  const titleFontSize =
    titleText.length > 30 ? '44px' : titleText.length > 20 ? '54px' : '64px';
  const subtitleFontSize = subtitleText.length > 48 ? '20px' : '24px';
  const scheduleCombinedLen =
    (meta.tanggal || '').length + (meta.jam || '').length + (meta.lokasi || '').length;
  const scheduleFontSize = scheduleCombinedLen > 54 ? '18px' : '21px';
  const listFontSize =
    [...benefits, ...requirements].some((item) => item.length > 34) ? '17px' : '19px';
  const contactFontSize = (meta.kontak || '').length > 26 ? '16px' : '18px';
  const organizerText = (meta.penyelenggara || '').trim();

  const topTextColor = topIsDark ? '#ffffff' : brandDarkHex;
  const topPillBg = topIsDark ? 'rgba(9, 20, 44, 0.56)' : 'rgba(255, 255, 255, 0.86)';
  const topPillBorder = topIsDark
    ? '1.5px solid rgba(255, 255, 255, 0.28)'
    : `1.5px solid ${hexToRgba(brandHex, 0.26)}`;
  const topTitleShadow = topIsDark
    ? '0 3px 18px rgba(0, 0, 0, 0.55)'
    : '0 2px 14px rgba(255, 255, 255, 0.9)';

  if (bottomStyle === 'cards') {
    const cardGrad = `linear-gradient(135deg, ${brandHex} 0%, ${brandDarkHex} 100%)`;
    const cardMist = `linear-gradient(180deg, ${hexToRgba(bottomBgHex, 0)} 0%, ${hexToRgba(bottomBgHex, 0.88)} 22%, ${hexToRgba(bottomBgHex, 0.98)} 42%, ${hexToRgba(bottomBgHex, 1)} 100%)`;
    return (
      <div
        style={{
          width: '1080px',
          height: '1350px',
          display: 'flex',
          flexDirection: 'column',
          position: 'relative',
          backgroundColor: bottomBgHex,
          fontFamily: '"Plus Jakarta Sans"',
          overflow: 'hidden',
        }}
      >
        <img
          src={bgDataUrl}
          alt=""
          width={1080}
          height={1350}
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '1080px',
            height: '1350px',
            objectFit: 'cover',
          }}
        />

        {/* Lower mist seamlessly transitioning speaker waist into brand-matched info cards */}
        <div
          style={{
            position: 'absolute',
            left: 0,
            bottom: 0,
            width: '1080px',
            height: bottomHasContent ? '568px' : '462px',
            display: 'flex',
            background: cardMist,
          }}
        />

        {/* Top Header */}
        <div
          style={{
            position: 'relative',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            paddingTop: '34px',
            paddingLeft: '56px',
            paddingRight: '56px',
            width: '100%',
          }}
        >
          {badgeText && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                backgroundColor: topPillBg,
                border: topPillBorder,
                borderRadius: '999px',
                padding: '6px 20px',
                marginBottom: '12px',
              }}
            >
              <div
                style={{
                  width: '9px',
                  height: '9px',
                  borderRadius: '999px',
                  backgroundColor: accentHex,
                  display: 'flex',
                }}
              />
              <span
                style={{
                  fontSize: '14px',
                  fontWeight: 800,
                  letterSpacing: '0.09em',
                  color: topTextColor,
                }}
              >
                {badgeText}
              </span>
            </div>
          )}

          <div
            style={{
              display: 'flex',
              textAlign: 'center',
              justifyContent: 'center',
              fontSize: titleFontSize,
              fontWeight: 800,
              letterSpacing: '-0.025em',
              lineHeight: 1.06,
              color: topTextColor,
              textShadow: topTitleShadow,
            }}
          >
            {titleText}
          </div>

          <div
            style={{
              display: 'flex',
              textAlign: 'center',
              justifyContent: 'center',
              marginTop: '10px',
              fontSize: subtitleFontSize,
              fontWeight: 600,
              lineHeight: 1.26,
              color: topTextColor,
              backgroundColor: topPillBg,
              border: topPillBorder,
              borderRadius: '999px',
              padding: '7px 26px',
            }}
          >
            {subtitleText}
          </div>
        </div>

        <div style={{ flex: 1, display: 'flex' }} />

        {/* Speaker Nameplate(s) */}
        {(speaker.name || speaker2) && (
          <div
            style={{
              position: 'relative',
              display: 'flex',
              justifyContent: 'center',
              gap: '18px',
              paddingLeft: '48px',
              paddingRight: '48px',
              marginBottom: '14px',
              width: '100%',
            }}
          >
            {(speaker2 ? (speaker.name ? [speaker, speaker2] : [speaker2]) : [speaker]).map((spk, idx) => (
              <div
                key={idx}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  backgroundColor: 'rgba(255, 255, 255, 0.96)',
                  border: `2px solid ${hexToRgba(brandHex, 0.28)}`,
                  borderRadius: '16px',
                  padding: speaker2 ? '10px 26px' : '10px 34px',
                  minWidth: speaker2 ? '290px' : '320px',
                  boxShadow: '0 10px 26px rgba(10, 28, 66, 0.18)',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    fontSize: speaker2 ? '21px' : '24px',
                    fontWeight: 800,
                    letterSpacing: '-0.015em',
                    color: brandDarkHex,
                  }}
                >
                  {spk.name}
                </div>
                {spk.role && (
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      marginTop: '3px',
                    }}
                  >
                    <div
                      style={{
                        width: '7px',
                        height: '7px',
                        borderRadius: '999px',
                        backgroundColor: brandHex,
                        display: 'flex',
                      }}
                    />
                    <span
                      style={{
                        fontSize: speaker2 ? '14px' : '15px',
                        fontWeight: 600,
                        color: brandHex,
                      }}
                    >
                      {spk.role}
                    </span>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Brand-Matched Cards */}
        <div
          style={{
            position: 'relative',
            display: 'flex',
            flexDirection: 'column',
            gap: '14px',
            paddingLeft: '48px',
            paddingRight: '48px',
            paddingBottom: '20px',
            width: '100%',
          }}
        >
          {/* Row 1: Schedule Card */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              background: cardGrad,
              border: '2px solid rgba(255,255,255,0.9)',
              borderRadius: '18px',
              padding: '17px 24px',
              color: '#ffffff',
              boxShadow: '0 10px 24px rgba(10,28,66,0.22)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: 1 }}>
              <div style={{ width: '40px', height: '40px', borderRadius: '10px', backgroundColor: 'rgba(255,255,255,0.16)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke={accentHex} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                  <line x1="16" y1="2" x2="16" y2="6" />
                  <line x1="8" y1="2" x2="8" y2="6" />
                  <line x1="3" y1="10" x2="21" y2="10" />
                </svg>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <span style={{ fontSize: '11px', color: 'rgba(255,255,255,0.78)', fontWeight: 800, letterSpacing: '0.07em' }}>TANGGAL</span>
                <span style={{ fontSize: '18px', fontWeight: 800, lineHeight: 1.25 }}>{meta.tanggal}</span>
              </div>
            </div>

            <div style={{ width: '1.5px', height: '38px', backgroundColor: 'rgba(255,255,255,0.26)', margin: '0 14px', display: 'flex' }} />

            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: 1 }}>
              <div style={{ width: '40px', height: '40px', borderRadius: '10px', backgroundColor: 'rgba(255,255,255,0.16)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke={accentHex} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="9" />
                  <polyline points="12 7 12 12 15.5 14" />
                </svg>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <span style={{ fontSize: '11px', color: 'rgba(255,255,255,0.78)', fontWeight: 800, letterSpacing: '0.07em' }}>WAKTU</span>
                <span style={{ fontSize: '18px', fontWeight: 800, lineHeight: 1.25 }}>{meta.jam}</span>
              </div>
            </div>

            <div style={{ width: '1.5px', height: '38px', backgroundColor: 'rgba(255,255,255,0.26)', margin: '0 14px', display: 'flex' }} />

            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: 1 }}>
              <div style={{ width: '40px', height: '40px', borderRadius: '10px', backgroundColor: 'rgba(255,255,255,0.16)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke={accentHex} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 10c0 7-9 13-9 13S3 17 3 10a9 9 0 0 1 18 0z" />
                  <circle cx="12" cy="10" r="3" />
                </svg>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <span style={{ fontSize: '11px', color: 'rgba(255,255,255,0.78)', fontWeight: 800, letterSpacing: '0.07em' }}>LOKASI</span>
                <span style={{ fontSize: '17px', fontWeight: 800, lineHeight: 1.25 }}>{meta.lokasi}</span>
              </div>
            </div>
          </div>

          {/* Row 2: Benefit | Info & Contact */}
          <div style={{ display: 'flex', gap: '14px', width: '100%' }}>
            <div
              style={{
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                background: cardGrad,
                border: '2px solid rgba(255,255,255,0.9)',
                borderRadius: '18px',
                padding: '18px 22px',
                color: '#ffffff',
                boxShadow: '0 8px 20px rgba(10,28,66,0.2)',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignSelf: 'flex-start',
                  backgroundColor: accentHex,
                  color: '#0f172a',
                  fontSize: '13px',
                  fontWeight: 800,
                  letterSpacing: '0.05em',
                  padding: '5px 12px',
                  borderRadius: '8px',
                  marginBottom: '12px',
                }}
              >
                BENEFIT PESERTA
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {benefits.map((item, idx) => (
                  <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '16px', fontWeight: 600, lineHeight: 1.3 }}>
                    <div style={{ width: '7px', height: '7px', borderRadius: '999px', backgroundColor: accentHex, display: 'flex', flexShrink: 0 }} />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </div>

            <div
              style={{
                flex: 1.28,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                background: cardGrad,
                border: '2px solid rgba(255,255,255,0.9)',
                borderRadius: '18px',
                padding: '18px 22px',
                color: '#ffffff',
                boxShadow: '0 8px 20px rgba(10,28,66,0.2)',
              }}
            >
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <div
                  style={{
                    display: 'flex',
                    alignSelf: 'flex-start',
                    backgroundColor: '#ffffff',
                    color: brandDarkHex,
                    fontSize: '13px',
                    fontWeight: 800,
                    letterSpacing: '0.05em',
                    padding: '5px 12px',
                    borderRadius: '8px',
                    marginBottom: '12px',
                  }}
                >
                  INFO &amp; PENDAFTARAN
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
                  {requirements.map((item, idx) => (
                    <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '15px', fontWeight: 600, lineHeight: 1.3 }}>
                      <div style={{ width: '6px', height: '6px', borderRadius: '999px', backgroundColor: 'rgba(255,255,255,0.82)', display: 'flex', flexShrink: 0 }} />
                      <span>{item}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginTop: '14px',
                  backgroundColor: 'rgba(0, 0, 0, 0.28)',
                  border: `1.5px solid ${hexToRgba(accentHex, 0.65)}`,
                  borderRadius: '10px',
                  padding: '9px 14px',
                }}
              >
                <span style={{ fontSize: '12px', fontWeight: 800, color: accentHex, letterSpacing: '0.06em' }}>
                  NARAHUBUNG
                </span>
                <span style={{ fontSize: '16px', fontWeight: 800, color: '#ffffff' }}>
                  {meta.kontak}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Brand Footer Bar */}
        <div
          style={{
            position: 'relative',
            width: '1080px',
            height: '50px',
            backgroundColor: brandDarkHex,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#ffffff',
            fontSize: '16px',
            fontWeight: 800,
            letterSpacing: '0.02em',
          }}
        >
          {organizerText || 'Informasi Pelatihan & Workshop'}
        </div>
      </div>
    );
  }

  const bottomTextColor = bottomIsDark ? '#f8fbff' : brandDarkHex;
  const bottomSubTextColor = bottomIsDark ? '#e2eeff' : '#0f2544';
  const bottomIconColor = bottomIsDark ? accentHex : brandHex;
  const bottomDividerColor = bottomIsDark
    ? 'rgba(255, 255, 255, 0.24)'
    : hexToRgba(brandDarkHex, 0.2);

  const bottomScrim = bottomHasContent
    ? `linear-gradient(180deg, ${hexToRgba(bottomBgHex, 0)} 0%, ${hexToRgba(bottomBgHex, 0.96)} 14%, ${hexToRgba(bottomBgHex, 1)} 22%, ${hexToRgba(bottomBgHex, 1)} 100%)`
    : bottomIsDark
    ? `linear-gradient(180deg, ${hexToRgba(bottomBgHex, 0)} 0%, ${hexToRgba(bottomBgHex, 0.68)} 22%, ${hexToRgba(bottomBgHex, 0.86)} 44%, ${hexToRgba(bottomBgHex, 0.92)} 100%)`
    : `linear-gradient(180deg, ${hexToRgba(bottomBgHex, 0)} 0%, ${hexToRgba(bottomBgHex, 0.76)} 22%, ${hexToRgba(bottomBgHex, 0.9)} 44%, ${hexToRgba(bottomBgHex, 0.95)} 100%)`;

  return (
    <div
      style={{
        width: '1080px',
        height: '1350px',
        display: 'flex',
        flexDirection: 'column',
        position: 'relative',
        backgroundColor: bottomBgHex,
        fontFamily: '"Plus Jakarta Sans"',
        overflow: 'hidden',
      }}
    >
      <img
        src={bgDataUrl}
        alt=""
        width={1080}
        height={1350}
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '1080px',
          height: '1350px',
          objectFit: 'cover',
        }}
      />

      {/* Lower readability mist / clean opaque cover so old bottom cards never overlap */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          bottom: 0,
          width: '1080px',
          height: bottomHasContent ? '568px' : '465px',
          display: 'flex',
          background: bottomScrim,
        }}
      />

      {/* Centered Top Header */}
      <div
        style={{
          position: 'relative',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          paddingTop: '28px',
          paddingLeft: '56px',
          paddingRight: '56px',
          width: '100%',
        }}
      >
        {badgeText && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              backgroundColor: topPillBg,
              border: topPillBorder,
              borderRadius: '999px',
              padding: '6px 22px',
              marginBottom: '12px',
            }}
          >
            <div
              style={{
                width: '10px',
                height: '10px',
                borderRadius: '999px',
                backgroundColor: accentHex,
                display: 'flex',
              }}
            />
            <span
              style={{
                fontSize: '15px',
                fontWeight: 800,
                letterSpacing: '0.06em',
                color: topTextColor,
              }}
            >
              {badgeText}
            </span>
          </div>
        )}

        <div
          style={{
            display: 'flex',
            textAlign: 'center',
            justifyContent: 'center',
            fontSize: titleFontSize,
            fontWeight: 800,
            letterSpacing: '-0.025em',
            lineHeight: 1.06,
            color: topTextColor,
            textShadow: topTitleShadow,
          }}
        >
          {titleText}
        </div>

        <div
          style={{
            display: 'flex',
            textAlign: 'center',
            justifyContent: 'center',
            marginTop: '12px',
            fontSize: subtitleFontSize,
            fontWeight: 600,
            lineHeight: 1.25,
            color: topTextColor,
            backgroundColor: topPillBg,
            border: topPillBorder,
            borderRadius: '999px',
            padding: '8px 28px',
          }}
        >
          {subtitleText}
        </div>
      </div>

      {/* Open Portrait Stage showing the user's template background */}
      <div style={{ flex: 1, display: 'flex' }} />

      {/* Speaker Nameplate(s) */}
      {(speaker.name || speaker2) && (
      <div
        style={{
          position: 'relative',
          display: 'flex',
          justifyContent: 'center',
          gap: '22px',
          paddingLeft: '48px',
          paddingRight: '48px',
          width: '100%',
          marginBottom: '26px',
        }}
      >
        {(speaker2 ? (speaker.name ? [speaker, speaker2] : [speaker2]) : [speaker]).map((spk, idx) => (
          <div
            key={idx}
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              background: bottomIsDark
                ? 'linear-gradient(180deg, rgba(255,255,255,0.96) 0%, rgba(238,245,255,0.96) 100%)'
                : `linear-gradient(180deg, ${brandHex} 0%, ${brandDarkHex} 100%)`,
              borderRadius: '999px',
              padding: speaker2 ? '10px 34px' : '11px 50px',
              minWidth: speaker2 ? '240px' : '220px',
              boxShadow: '0 10px 26px rgba(10, 28, 66, 0.28)',
            }}
          >
            <span
              style={{
                fontSize: speaker2 ? '22px' : '26px',
                fontWeight: 800,
                color: bottomIsDark ? brandDarkHex : '#ffffff',
                letterSpacing: '-0.015em',
                lineHeight: 1.15,
              }}
            >
              {spk.name}
            </span>
            {spk.role && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '7px',
                  marginTop: '3px',
                }}
              >
                <div
                  style={{
                    width: '6px',
                    height: '6px',
                    borderRadius: '999px',
                    backgroundColor: bottomIsDark ? brandHex : accentHex,
                    display: 'flex',
                  }}
                />
                <span
                  style={{
                    fontSize: speaker2 ? '14px' : '16px',
                    fontWeight: 600,
                    color: bottomIsDark ? brandHex : 'rgba(255,255,255,0.88)',
                  }}
                >
                  {spk.role}
                </span>
              </div>
            )}
          </div>
        ))}
      </div>
      )}

      {/* Horizontal Schedule Strip */}
      <div
        style={{
          position: 'relative',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: scheduleCombinedLen > 54 ? '16px' : '22px',
          paddingLeft: '48px',
          paddingRight: '48px',
          marginBottom: '18px',
          width: '100%',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke={bottomIconColor} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
            <line x1="16" y1="2" x2="16" y2="6" />
            <line x1="8" y1="2" x2="8" y2="6" />
            <line x1="3" y1="10" x2="21" y2="10" />
          </svg>
          <span style={{ fontSize: scheduleFontSize, fontWeight: 800, color: bottomTextColor }}>
            {meta.tanggal}
          </span>
        </div>

        <div style={{ width: '7px', height: '7px', borderRadius: '999px', backgroundColor: bottomIconColor, display: 'flex', flexShrink: 0 }} />

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke={bottomIconColor} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="9" />
            <polyline points="12 7 12 12 15.5 14" />
          </svg>
          <span style={{ fontSize: scheduleFontSize, fontWeight: 800, color: bottomTextColor }}>
            {meta.jam}
          </span>
        </div>

        <div style={{ width: '7px', height: '7px', borderRadius: '999px', backgroundColor: bottomIconColor, display: 'flex', flexShrink: 0 }} />

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke={bottomIconColor} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 10c0 7-9 13-9 13S3 17 3 10a9 9 0 0 1 18 0z" />
            <circle cx="12" cy="10" r="3" />
          </svg>
          <span style={{ fontSize: scheduleFontSize, fontWeight: 800, color: bottomTextColor }}>
            {meta.lokasi}
          </span>
        </div>
      </div>

      {/* Horizontal Hairline */}
      <div
        style={{
          position: 'relative',
          display: 'flex',
          paddingLeft: '64px',
          paddingRight: '64px',
          marginBottom: '20px',
          width: '100%',
        }}
      >
        <div
          style={{
            width: '100%',
            height: '1.5px',
            backgroundColor: bottomDividerColor,
            display: 'flex',
          }}
        />
      </div>

      {/* 2-Column Benefit & Info */}
      <div
        style={{
          position: 'relative',
          display: 'flex',
          alignItems: 'stretch',
          paddingLeft: '68px',
          paddingRight: '68px',
          paddingBottom: organizerText ? '14px' : '28px',
          width: '100%',
        }}
      >
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', paddingRight: '34px' }}>
          <div
            style={{
              display: 'flex',
              alignSelf: 'flex-start',
              backgroundColor: accentHex,
              color: '#0f172a',
              fontSize: '15px',
              fontWeight: 800,
              letterSpacing: '0.03em',
              padding: '6px 16px',
              borderRadius: '10px',
              marginBottom: '12px',
            }}
          >
            BENEFIT PESERTA
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {benefits.map((item, idx) => (
              <div
                key={idx}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  fontSize: listFontSize,
                  fontWeight: 600,
                  color: bottomSubTextColor,
                  lineHeight: 1.3,
                }}
              >
                <div
                  style={{
                    width: '6px',
                    height: '6px',
                    borderRadius: '999px',
                    backgroundColor: bottomIsDark ? accentHex : brandHex,
                    display: 'flex',
                    flexShrink: 0,
                  }}
                />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>

        <div
          style={{
            width: '1.5px',
            backgroundColor: bottomDividerColor,
            marginTop: '4px',
            marginBottom: '4px',
            display: 'flex',
          }}
        />

        <div
          style={{
            flex: 1.18,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            paddingLeft: '40px',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <div
              style={{
                display: 'flex',
                alignSelf: 'flex-start',
                backgroundColor: bottomIsDark ? '#ffffff' : hexToRgba(brandHex, 0.16),
                color: brandDarkHex,
                fontSize: '15px',
                fontWeight: 800,
                letterSpacing: '0.03em',
                padding: '6px 16px',
                borderRadius: '10px',
                marginBottom: '12px',
              }}
            >
              INFO &amp; PENDAFTARAN
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {requirements.map((item, idx) => (
                <div
                  key={idx}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    fontSize: listFontSize,
                    fontWeight: 600,
                    color: bottomSubTextColor,
                    lineHeight: 1.3,
                  }}
                >
                  <div
                    style={{
                      width: '6px',
                      height: '6px',
                      borderRadius: '999px',
                      backgroundColor: bottomIsDark ? '#ffffff' : brandHex,
                      display: 'flex',
                      flexShrink: 0,
                    }}
                  />
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
              marginTop: '14px',
              backgroundColor: bottomIsDark
                ? 'rgba(8, 25, 62, 0.48)'
                : 'rgba(255, 255, 255, 0.56)',
              border: bottomIsDark
                ? `1.8px solid ${hexToRgba(accentHex, 0.72)}`
                : `1.8px solid ${hexToRgba(brandDarkHex, 0.44)}`,
              borderRadius: '14px',
              padding: '9px 18px',
            }}
          >
            <span
              style={{
                fontSize: contactFontSize,
                fontWeight: bottomIsDark ? 800 : 600,
                color: bottomIsDark ? accentHex : '#0f2544',
              }}
            >
              Narahubung:
            </span>
            <span style={{ fontSize: contactFontSize, fontWeight: 800, color: bottomTextColor }}>
              {meta.kontak}
            </span>
          </div>
        </div>
      </div>

      {/* Subtle Organizer Footer */}
      {organizerText && (
        <div
          style={{
            position: 'relative',
            display: 'flex',
            justifyContent: 'center',
            paddingBottom: '14px',
            width: '100%',
            fontSize: '12px',
            fontWeight: 600,
            color: bottomIsDark ? 'rgba(219, 234, 254, 0.65)' : hexToRgba(brandDarkHex, 0.55),
            letterSpacing: '0.02em',
          }}
        >
          {organizerText}
        </div>
      )}
    </div>
  );
}

function fitFontSize(
  text: string,
  width: number,
  height: number,
  minPx: number,
  maxPx: number,
  charFactor = 0.56,
  maxLines = 1
): number {
  const len = Math.max(1, text.length);
  const byHeight = (height / maxLines) * 0.82;
  const byWidth = (width * maxLines) / (len * charFactor);
  return Math.max(minPx, Math.min(maxPx, Math.floor(Math.min(byHeight, byWidth))));
}

function renderBlueprintSlot(
  slot: TemplateTextSlot,
  data: PosterRenderData,
  brandHex: string
) {
  const [ymin, xmin, ymax, xmax] = slot.box;
  const left = Math.round((xmin / 1000) * 1080);
  const top = Math.round((ymin / 1000) * 1350);
  const width = Math.max(40, Math.round(((xmax - xmin) / 1000) * 1080));
  const height = Math.max(20, Math.round(((ymax - ymin) / 1000) * 1350));

  const justifyContent =
    slot.align === 'left' ? 'flex-start' : slot.align === 'right' ? 'flex-end' : 'center';
  const alignItems =
    slot.align === 'left' ? 'flex-start' : slot.align === 'right' ? 'flex-end' : 'center';
  const textAlign = slot.align;

  const isLightText = (() => {
    const c = slot.color.replace('#', '');
    if (c.length !== 6) return false;
    const r = parseInt(c.slice(0, 2), 16);
    const g = parseInt(c.slice(2, 4), 16);
    const b = parseInt(c.slice(4, 6), 16);
    return 0.299 * r + 0.587 * g + 0.114 * b > 170;
  })();

  if (slot.field === 'benefit' || slot.field === 'syarat') {
    const items = slot.field === 'benefit' ? data.benefits : data.requirements;
    if (items.length === 0) return null;
    const longest = Math.max(...items.map((i) => i.length), 12);
    const byRows = Math.floor((height / items.length) * 0.54);
    const byWidth = Math.floor((width - 18) / (longest * 0.52));
    const fontSize = Math.max(12, Math.min(20, Math.min(byRows, byWidth)));

    return (
      <div
        key={slot.field}
        style={{
          position: 'absolute',
          left: `${left}px`,
          top: `${top}px`,
          width: `${width}px`,
          height: `${height}px`,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          gap: `${Math.max(4, Math.min(9, Math.floor(fontSize * 0.36)))}px`,
          overflow: 'hidden',
        }}
      >
        {items.map((item, idx) => (
          <div
            key={idx}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              fontSize: `${fontSize}px`,
              fontWeight: 600,
              color: slot.color,
              lineHeight: 1.24,
            }}
          >
            <div
              style={{
                width: '5px',
                height: '5px',
                borderRadius: '999px',
                backgroundColor: slot.color,
                display: 'flex',
                flexShrink: 0,
              }}
            />
            <span>{item}</span>
          </div>
        ))}
      </div>
    );
  }

  if (slot.field === 'narasumber_1' || slot.field === 'narasumber_2') {
    const spk = slot.field === 'narasumber_1' ? data.speaker : data.speaker2;
    if (!spk || !spk.name) return null;
    const nameSize = fitFontSize(spk.name, width - 16, height * 0.54, 15, 24, 0.66, 1);
    const roleSize = Math.max(11, Math.min(15, Math.round(nameSize * 0.64)));
    const badgeColor = slot.pill_bg || brandHex;

    return (
      <div
        key={slot.field}
        style={{
          position: 'absolute',
          left: `${left}px`,
          top: `${top}px`,
          width: `${width}px`,
          height: `${height}px`,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems,
          gap: '4px',
        }}
      >
        <div
          style={{
            display: 'flex',
            fontSize: `${nameSize}px`,
            fontWeight: 800,
            color: isLightText ? '#ffffff' : slot.color,
            backgroundColor: isLightText ? 'rgba(13, 38, 84, 0.86)' : 'rgba(255, 255, 255, 0.86)',
            padding: '3px 12px',
            borderRadius: '7px',
            textAlign,
            lineHeight: 1.15,
            boxShadow: '0 4px 12px rgba(10, 28, 66, 0.22)',
          }}
        >
          {spk.name}
        </div>
        {spk.role && (
          <div
            style={{
              display: 'flex',
              backgroundColor: badgeColor,
              color: '#ffffff',
              fontSize: `${roleSize}px`,
              fontWeight: 600,
              padding: '3px 10px',
              borderRadius: '6px',
              lineHeight: 1.15,
            }}
          >
            {spk.role}
          </div>
        )}
      </div>
    );
  }

  let rawText = '';
  switch (slot.field) {
    case 'label_atas':
      rawText = data.badgeText;
      break;
    case 'judul_acara':
      rawText = slot.uppercase !== false ? data.titleText : data.meta.judul_acara || data.titleText;
      break;
    case 'subjudul':
      rawText = data.subtitleText;
      break;
    case 'tanggal':
      rawText = data.meta.tanggal || '';
      break;
    case 'jam':
      rawText = data.meta.jam || '';
      break;
    case 'lokasi':
      rawText = data.meta.lokasi || '';
      break;
    case 'kontak':
      rawText = data.meta.kontak || '';
      break;
    case 'penyelenggara':
      rawText = data.meta.penyelenggara || '';
      break;
  }

  const text = rawText.trim();
  if (!text) return null;

  const isDisplay = slot.style === 'display' || slot.field === 'judul_acara';
  const isScript = slot.style === 'script' || slot.field === 'subjudul';
  const isMultiLine =
    !isDisplay &&
    (slot.field === 'lokasi' || slot.field === 'tanggal' || slot.field === 'kontak' || text.length > 22);

  const fontSize = isDisplay
    ? fitFontSize(text, width - 16, height * 0.92, 24, 78, 0.74, 1)
    : isScript
    ? fitFontSize(text, width - 12, height * 0.85, 16, 40, 0.62, 1)
    : fitFontSize(text, width - 8, height * 0.9, 12, 26, 0.62, isMultiLine ? 2 : 1);

  return (
    <div
      key={slot.field}
      style={{
        position: 'absolute',
        left: `${left}px`,
        top: `${top}px`,
        width: `${width}px`,
        height: `${height}px`,
        display: 'flex',
        alignItems: 'center',
        justifyContent,
        textAlign,
        fontSize: `${fontSize}px`,
        fontWeight: isDisplay || slot.style === 'bold' ? 800 : 600,
        letterSpacing: isDisplay ? '-0.025em' : '-0.005em',
        lineHeight: isDisplay ? 1.05 : 1.18,
        ...(isDisplay ? { whiteSpace: 'nowrap' as const } : {}),
        color: slot.color,
        overflow: 'hidden',
      }}
    >
      {text}
    </div>
  );
}

function renderBlueprintTemplate(
  data: PosterRenderData,
  blueprint: TemplateBlueprint,
  brandHex: string
) {
  return (
    <div
      style={{
        width: '1080px',
        height: '1350px',
        display: 'flex',
        position: 'relative',
        backgroundColor: '#eef5ff',
        fontFamily: '"Plus Jakarta Sans"',
        overflow: 'hidden',
      }}
    >
      <img
        src={data.bgDataUrl}
        alt=""
        width={1080}
        height={1350}
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '1080px',
          height: '1350px',
          objectFit: 'cover',
        }}
      />
      {blueprint.slots.map((slot) => renderBlueprintSlot(slot, data, brandHex))}
    </div>
  );
}

export async function renderPosterOverlay({
  backgroundBuffer,
  meta,
  frameVariant,
  templateOverride,
  isPhotoBackdrop = false,
}: {
  backgroundBuffer: Buffer;
  meta: PosterMeta;
  frameVariant?: FrameVariant;
  templateOverride?: ConcretePosterTemplate;
  isPhotoBackdrop?: boolean;
}): Promise<{
  buffer: Buffer;
  mimeType: string;
  frameVariant: FrameVariant;
  templateId: ConcretePosterTemplate;
}> {
  const activeFrame = frameVariant ?? pickFrameVariant();
  const { templateId: activeTemplate, customTemplate } = resolveActivePosterTemplate(
    meta,
    templateOverride
  );
  const hideSpeaker = (meta.foto_narasumber || '').trim() === 'none';
  const isTwoSpeakers = meta.jumlah_narasumber === 2;

  const [speakerRaw, speaker2Raw, fonts] = await Promise.all([
    hideSpeaker ? Promise.resolve(null) : loadSpeakerBuffer(meta.foto_narasumber),
    isTwoSpeakers ? loadOptionalSpeakerBuffer(meta.foto_narasumber_2) : Promise.resolve(null),
    loadPosterFonts(),
  ]);

  const activeBlueprint =
    customTemplate?.blueprint && customTemplate.blueprint.slots?.length > 0
      ? customTemplate.blueprint
      : null;

  let basePipeline = sharp(backgroundBuffer)
    .rotate()
    .resize(1080, 1350, { fit: 'cover', position: 'center' });

  const compositeLayers: OverlayOptions[] = [];
  let customZone: CustomZoneStyle | null = null;

  if (customTemplate && !activeBlueprint) {
    if (
      customTemplate.top_bg_hex &&
      customTemplate.bottom_bg_hex &&
      customTemplate.top_has_content !== undefined &&
      customTemplate.bottom_has_content !== undefined &&
      customTemplate.brand_hex &&
      customTemplate.brand_dark_hex
    ) {
      customZone = {
        topIsDark: Boolean(customTemplate.top_is_dark),
        bottomIsDark: Boolean(customTemplate.bottom_is_dark),
        topBgHex: customTemplate.top_bg_hex,
        bottomBgHex: customTemplate.bottom_bg_hex,
        topHasContent: Boolean(customTemplate.top_has_content),
        bottomHasContent: Boolean(customTemplate.bottom_has_content),
        brandHex: customTemplate.brand_hex,
        brandDarkHex: customTemplate.brand_dark_hex,
        accentHex: customTemplate.accent_hex || '#fef08a',
        bottomStyle: customTemplate.bottom_style || 'clean',
      };
    } else {
      const normalizedBg = await sharp(backgroundBuffer)
        .rotate()
        .resize(1080, 1350, { fit: 'cover', position: 'center' })
        .png()
        .toBuffer();
      const [topZone, midZone, bottomZone] = await Promise.all([
        analyzeTemplateZone(normalizedBg, 0, 310),
        analyzeTemplateZone(normalizedBg, 390, 380),
        analyzeTemplateZone(normalizedBg, 840, 510),
      ]);
      const palette = await extractTemplateBrandPalette(normalizedBg, midZone.bgHex);
      customZone = {
        topIsDark: topZone.hasContent ? midZone.isDark : topZone.isDark,
        bottomIsDark: bottomZone.hasContent ? midZone.isDark : bottomZone.isDark,
        topBgHex: topZone.hasContent ? midZone.bgHex : topZone.bgHex,
        bottomBgHex: bottomZone.hasContent ? midZone.bgHex : bottomZone.bgHex,
        topHasContent: topZone.hasContent,
        bottomHasContent: bottomZone.hasContent,
        brandHex: palette.brandHex,
        brandDarkHex: palette.brandDarkHex,
        accentHex: palette.accentHex,
        bottomStyle: palette.bottomStyle,
      };
    }
    // Composite clean top cover BEFORE speaker so speaker's head/hair always stays sharp in front
    if (customZone.topHasContent) {
      const topCoverPng = await sharp(
        Buffer.from(
          buildCustomTopCoverSvg(customZone.topBgHex, customZone.bottomBgHex)
        )
      )
        .png()
        .toBuffer();
      compositeLayers.push({ input: topCoverPng, top: 0, left: 0 });
    }
  } else if (!customTemplate) {
    const builtinTpl = activeTemplate as BuiltinPosterTemplate;
    const overlaySvg = isPhotoBackdrop
      ? buildPhotoBackdropWashSvg(builtinTpl)
      : buildStudioBackdropSvg(activeFrame);
    const studioOverlayPng = await sharp(Buffer.from(overlaySvg)).png().toBuffer();

    if (isPhotoBackdrop) {
      basePipeline = basePipeline.blur(6.5).modulate({ saturation: 0.98, brightness: 1.02 });
    }
    compositeLayers.push({ input: studioOverlayPng, top: 0, left: 0 });
  }

  if (activeBlueprint) {
    // SURGICAL IN-PLACE BLUEPRINT MODE: place speakers inside portrait_box and tuck their
    // lower hem cleanly BEHIND the original bottom cards of the uploaded template!
    const [pYmin, pXmin, pYmax, pXmax] = activeBlueprint.portrait_box;
    const pTop = Math.round((pYmin / 1000) * 1350);
    const pBot = Math.round((pYmax / 1000) * 1350);
    const pLeft = Math.round((pXmin / 1000) * 1080);
    const pRight = Math.round((pXmax / 1000) * 1080);
    const pW = Math.max(300, pRight - pLeft);
    const pH = Math.max(300, pBot - pTop);
    const anchorBot = Math.min(1340, pBot + 18);

    if (speakerRaw && speaker2Raw) {
      const [spk1, spk2] = await Promise.all([
        buildSpeakerAndShadow(speakerRaw, false, Math.round(pW * 0.56), pH + 20),
        buildSpeakerAndShadow(speaker2Raw, false, Math.round(pW * 0.56), pH + 20),
      ]);
      const top1 = Math.max(pTop - 10, anchorBot - spk1.height);
      const left1 = Math.max(12, Math.round(pLeft + pW * 0.28 - spk1.width / 2));
      const top2 = Math.max(pTop - 10, anchorBot - spk2.height);
      const left2 = Math.min(1080 - spk2.width - 12, Math.round(pLeft + pW * 0.72 - spk2.width / 2));
      compositeLayers.push(
        { input: spk1.shadowPng, top: top1 - 36 + 12, left: left1 - 36 + 5 },
        { input: spk1.speakerPng, top: top1, left: left1 },
        { input: spk2.shadowPng, top: top2 - 36 + 12, left: left2 - 36 + 5 },
        { input: spk2.speakerPng, top: top2, left: left2 }
      );
    } else if (speakerRaw || speaker2Raw) {
      const singleRaw = (speakerRaw || speaker2Raw)!;
      const { speakerPng, shadowPng, width: spkW, height: spkH } =
        await buildSpeakerAndShadow(singleRaw, false, Math.round(pW * 0.78), pH + 20);
      const top1 = Math.max(pTop - 10, anchorBot - spkH);
      const left1 = Math.max(12, Math.min(1080 - spkW - 12, Math.round(pLeft + pW * 0.5 - spkW / 2)));
      compositeLayers.push(
        { input: shadowPng, top: top1 - 36 + 12, left: left1 - 36 + 5 },
        { input: speakerPng, top: top1, left: left1 }
      );
    }

    // Re-overlay the pristine bottom card region (y >= pBot) OVER the speakers so speakers tuck cleanly behind the original card border!
    if (pBot > 200 && pBot < 1330) {
      const bottomCardStrip = await sharp(backgroundBuffer)
        .rotate()
        .resize(1080, 1350, { fit: 'cover', position: 'center' })
        .extract({ left: 0, top: pBot, width: 1080, height: 1350 - pBot })
        .png()
        .toBuffer();
      compositeLayers.push({ input: bottomCardStrip, top: pBot, left: 0 });
    }
  } else {
    const fadeBottom = activeTemplate !== 'diagonal';
    const speakerBottom = activeTemplate === 'diagonal' ? 980 : 988;

    if (speakerRaw && speaker2Raw) {
      const [spk1, spk2] = await Promise.all([
        buildSpeakerAndShadow(speakerRaw, fadeBottom, 435, 685),
        buildSpeakerAndShadow(speaker2Raw, fadeBottom, 435, 685),
      ]);
      const top1 = Math.max(245, speakerBottom - spk1.height);
      const left1 = Math.max(12, Math.round(305 - spk1.width / 2));
      const top2 = Math.max(245, speakerBottom - spk2.height);
      const left2 = Math.min(1080 - spk2.width - 12, Math.round(775 - spk2.width / 2));
      compositeLayers.push(
        { input: spk1.shadowPng, top: top1 - 36 + 14, left: left1 - 36 + 6 },
        { input: spk1.speakerPng, top: top1, left: left1 },
        { input: spk2.shadowPng, top: top2 - 36 + 14, left: left2 - 36 + 6 },
        { input: spk2.speakerPng, top: top2, left: left2 }
      );
    } else if (speakerRaw || speaker2Raw) {
      const singleRaw = (speakerRaw || speaker2Raw)!;
      const { speakerPng, shadowPng, width: spkW, height: spkH } =
        await buildSpeakerAndShadow(singleRaw, fadeBottom);
      const speakerTop = Math.max(230, speakerBottom - spkH);
      const speakerLeft = Math.round((1080 - spkW) / 2);
      compositeLayers.push(
        { input: shadowPng, top: speakerTop - 36 + 14, left: speakerLeft - 36 + 6 },
        { input: speakerPng, top: speakerTop, left: speakerLeft }
      );
    }

    if (activeTemplate === 'diagonal') {
      const diagonalPanelPng = await sharp(Buffer.from(buildDiagonalPanelSvg())).png().toBuffer();
      compositeLayers.push({ input: diagonalPanelPng, top: 0, left: 0 });
    }
  }

  const compositedStage = await basePipeline
    .composite(compositeLayers)
    .jpeg({ quality: 94 })
    .toBuffer();

  const bgDataUrl = `data:image/jpeg;base64,${compositedStage.toString('base64')}`;

  const renderData: PosterRenderData = {
    bgDataUrl,
    badgeText: (
      meta.label_atas !== undefined
        ? meta.label_atas
        : DEFAULT_POSTER_META.label_atas || 'PROGRAM PELATIHAN & WORKSHOP'
    )
      .trim()
      .toUpperCase(),
    titleText: (meta.judul_acara || DEFAULT_POSTER_META.judul_acara).toUpperCase(),
    subtitleText: meta.subjudul || DEFAULT_POSTER_META.subjudul,
    speaker: parseSpeaker(meta.narasumber_1),
    speaker2: isTwoSpeakers ? parseOptionalSpeaker(meta.narasumber_2) : null,
    benefits: parseList(meta.benefit, 4),
    requirements: parseList(meta.syarat, 3),
    meta,
  };

  const jsx = activeBlueprint
    ? renderBlueprintTemplate(renderData, activeBlueprint, customTemplate?.brand_hex || '#1d5bbf')
    : customZone
    ? renderCustomTemplate(renderData, customZone)
    : activeTemplate === 'minimal'
    ? renderMinimalTemplate(renderData)
    : activeTemplate === 'diagonal'
    ? renderDiagonalTemplate(renderData)
    : renderClassicTemplate(renderData);

  const response = new ImageResponse(jsx, {
    width: 1080,
    height: 1350,
    fonts,
  });

  const pngBuffer = Buffer.from(await response.arrayBuffer());
  const jpegBuffer = await sharp(pngBuffer).jpeg({ quality: 92, mozjpeg: true }).toBuffer();

  return {
    buffer: jpegBuffer,
    mimeType: 'image/jpeg',
    frameVariant: activeFrame,
    templateId: activeTemplate,
  };
}
