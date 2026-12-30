import fs from 'node:fs/promises';
import path from 'node:path';
import { ImageResponse } from 'next/og';
import sharp from 'sharp';
import {
  DEFAULT_POSTER_META,
  LEGACY_DEFAULT_SPEAKER_1,
  type PosterMeta,
} from './presets';

export { DEFAULT_POSTER_META, LEGACY_DEFAULT_SPEAKER_1, type PosterMeta };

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
  const normalized =
    !raw || raw.trim() === LEGACY_DEFAULT_SPEAKER_1
      ? DEFAULT_POSTER_META.narasumber_1
      : raw;
  const parts = normalized.split('|').map((s) => s.trim());
  return {
    name: parts[0] || 'Aldi Dwi Ryanto',
    role: parts[1] || 'Pemateri Pelatihan',
  };
}

function parseList(raw: string, maxItems: number): string[] {
  return raw
    .split(/[\n,]+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, maxItems);
}

async function loadSpeakerBuffer(customUrl?: string): Promise<Buffer> {
  const trimmedUrl = (customUrl || '').trim();
  if (trimmedUrl.startsWith('http://') || trimmedUrl.startsWith('https://')) {
    try {
      const res = await fetch(trimmedUrl);
      if (res.ok) {
        const buf = Buffer.from(await res.arrayBuffer());
        if (buf.length > 0) return buf;
      }
    } catch {
      // Fall back to bundled default speaker portrait
    }
  }

  const localPath = path.join(process.cwd(), 'public', 'speaker-default.png');
  return fs.readFile(localPath);
}

async function buildSpeakerAndShadow(speakerInput: Buffer): Promise<{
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
      width: 495,
      height: 735,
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

  // Smooth bottom 42px alpha taper so the lower hem blends seamlessly into the studio mist and schedule dock
  const fadeZone = Math.min(42, Math.floor(height * 0.1));

  for (let y = 0; y < height; y++) {
    const bottomFade =
      y >= height - fadeZone ? (height - 1 - y) / fadeZone : 1;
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
  'circle',
  'arch',
  'diamond',
  'hexagon',
  'orbit',
  'cards',
  'squircle',
  'sunburst',
  'trio',
  'halo',
  'minimal',
] as const;

export type FrameVariant = (typeof FRAME_VARIANTS)[number];

const ACCENT = '#eab308';
const LINE = '#1d56a8';

function frameMarkup(variant: FrameVariant): string {
  switch (variant) {
    case 'arch':
      return `
  <path d="M 282 960 L 282 522 A 258 258 0 0 1 798 522 L 798 960" fill="none" stroke="${LINE}" stroke-opacity="0.1" stroke-width="1.5" stroke-dasharray="6 8" />
  <path d="M 318 960 L 318 522 A 222 222 0 0 1 762 522 L 762 960 Z" fill="url(#archFill)" stroke="${LINE}" stroke-opacity="0.18" stroke-width="2" />
  <path d="M 318 522 A 222 222 0 0 1 762 522" fill="none" stroke="${ACCENT}" stroke-opacity="0.6" stroke-width="3" stroke-linecap="round" />
  <circle cx="318" cy="522" r="5" fill="${ACCENT}" fill-opacity="0.9" />
  <circle cx="762" cy="522" r="5" fill="${ACCENT}" fill-opacity="0.9" />`;

    case 'diamond':
      return `
  <rect x="310" y="330" width="460" height="460" rx="64" fill="none" stroke="${LINE}" stroke-opacity="0.1" stroke-width="1.5" stroke-dasharray="6 8" transform="rotate(45 540 560)" />
  <rect x="340" y="360" width="400" height="400" rx="52" fill="url(#archFill)" stroke="${LINE}" stroke-opacity="0.18" stroke-width="2" transform="rotate(45 540 560)" />
  <circle cx="540" cy="262" r="6" fill="${ACCENT}" fill-opacity="0.9" />
  <circle cx="240" cy="560" r="5" fill="${ACCENT}" fill-opacity="0.85" />
  <circle cx="840" cy="560" r="5" fill="${ACCENT}" fill-opacity="0.85" />`;

    case 'hexagon':
      return `
  <polygon points="540,238 808.5,393 808.5,703 540,858 271.5,703 271.5,393" fill="none" stroke="${LINE}" stroke-opacity="0.1" stroke-width="1.5" stroke-dasharray="6 8" stroke-linejoin="round" />
  <polygon points="540,278 773.8,413 773.8,683 540,818 306.2,683 306.2,413" fill="url(#archFill)" stroke="${LINE}" stroke-opacity="0.18" stroke-width="2" stroke-linejoin="round" />
  <polyline points="306.2,413 540,278 773.8,413" fill="none" stroke="${ACCENT}" stroke-opacity="0.6" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" />
  <circle cx="306.2" cy="413" r="5" fill="${ACCENT}" fill-opacity="0.9" />
  <circle cx="540" cy="278" r="5" fill="${ACCENT}" fill-opacity="0.9" />
  <circle cx="773.8" cy="413" r="5" fill="${ACCENT}" fill-opacity="0.9" />`;

    case 'orbit':
      return `
  <ellipse cx="540" cy="540" rx="330" ry="118" fill="none" stroke="${LINE}" stroke-opacity="0.16" stroke-width="1.5" transform="rotate(-18 540 540)" />
  <circle cx="540" cy="540" r="232" fill="url(#archFill)" stroke="${LINE}" stroke-opacity="0.16" stroke-width="2" />
  <ellipse cx="540" cy="540" rx="330" ry="118" fill="none" stroke="${ACCENT}" stroke-opacity="0.55" stroke-width="2.5" transform="rotate(18 540 540)" />
  <circle cx="853.8" cy="438" r="5" fill="${LINE}" fill-opacity="0.45" />
  <circle cx="226.2" cy="438" r="6" fill="${ACCENT}" fill-opacity="0.9" />`;

    case 'cards':
      return `
  <rect x="356" y="286" width="420" height="610" rx="40" fill="#dbeafe" fill-opacity="0.35" stroke="${LINE}" stroke-opacity="0.14" stroke-width="2" />
  <rect x="330" y="310" width="420" height="610" rx="40" fill="url(#archFill)" stroke="${LINE}" stroke-opacity="0.2" stroke-width="2" />
  <path d="M 330 400 L 330 350 A 40 40 0 0 1 370 310 L 420 310" fill="none" stroke="${ACCENT}" stroke-opacity="0.75" stroke-width="4" stroke-linecap="round" />
  <path d="M 660 310 L 710 310 A 40 40 0 0 1 750 350 L 750 400" fill="none" stroke="${ACCENT}" stroke-opacity="0.75" stroke-width="4" stroke-linecap="round" />`;

    case 'squircle':
      return `
  <rect x="262" y="270" width="556" height="560" rx="190" fill="none" stroke="${LINE}" stroke-opacity="0.1" stroke-width="1.5" stroke-dasharray="6 8" />
  <rect x="296" y="304" width="488" height="500" rx="160" fill="url(#archFill)" stroke="${LINE}" stroke-opacity="0.18" stroke-width="2" />
  <path d="M 456 304 L 624 304" fill="none" stroke="${ACCENT}" stroke-opacity="0.7" stroke-width="4" stroke-linecap="round" />
  <circle cx="440" cy="304" r="4" fill="${ACCENT}" fill-opacity="0.9" />
  <circle cx="640" cy="304" r="4" fill="${ACCENT}" fill-opacity="0.9" />`;

    case 'sunburst': {
      const rayCount = 28;
      const rays = Array.from({ length: rayCount }, (_, i) => {
        const angle = (i / rayCount) * Math.PI * 2;
        const x1 = (540 + Math.cos(angle) * 262).toFixed(1);
        const y1 = (530 + Math.sin(angle) * 262).toFixed(1);
        const x2 = (540 + Math.cos(angle) * 430).toFixed(1);
        const y2 = (530 + Math.sin(angle) * 430).toFixed(1);
        const strong = i % 2 === 0;
        return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${LINE}" stroke-opacity="${strong ? 0.12 : 0.06}" stroke-width="${strong ? 3 : 2}" stroke-linecap="round" />`;
      }).join('\n  ');
      return `
  ${rays}
  <circle cx="540" cy="530" r="240" fill="url(#archFill)" stroke="${LINE}" stroke-opacity="0.18" stroke-width="2" />
  <circle cx="540" cy="530" r="252" fill="none" stroke="${ACCENT}" stroke-opacity="0.45" stroke-width="2" stroke-dasharray="2 10" stroke-linecap="round" />`;
    }

    case 'trio':
      return `
  <circle cx="392" cy="610" r="150" fill="#ffffff" fill-opacity="0.35" stroke="${LINE}" stroke-opacity="0.12" stroke-width="1.5" />
  <circle cx="688" cy="610" r="150" fill="#ffffff" fill-opacity="0.35" stroke="${LINE}" stroke-opacity="0.12" stroke-width="1.5" />
  <circle cx="540" cy="520" r="236" fill="url(#archFill)" stroke="${LINE}" stroke-opacity="0.18" stroke-width="2" />
  <path d="M 335.6 402 A 236 236 0 0 1 744.4 402" fill="none" stroke="${ACCENT}" stroke-opacity="0.6" stroke-width="3" stroke-linecap="round" />
  <circle cx="335.6" cy="402" r="5" fill="${ACCENT}" fill-opacity="0.9" />
  <circle cx="744.4" cy="402" r="5" fill="${ACCENT}" fill-opacity="0.9" />`;

    case 'halo':
      return `
  <circle cx="540" cy="540" r="262" fill="none" stroke="url(#haloRing)" stroke-width="30" />
  <circle cx="540" cy="540" r="238" fill="url(#archFill)" stroke="#ffffff" stroke-opacity="0.7" stroke-width="2" />
  <circle cx="258.1" cy="437.4" r="5" fill="${ACCENT}" fill-opacity="0.9" />
  <circle cx="390" cy="280.2" r="4" fill="${ACCENT}" fill-opacity="0.8" />
  <circle cx="690" cy="280.2" r="4" fill="${ACCENT}" fill-opacity="0.8" />
  <circle cx="821.9" cy="437.4" r="5" fill="${ACCENT}" fill-opacity="0.9" />`;

    case 'minimal':
      return `
  <line x1="168" y1="312" x2="168" y2="790" stroke="${LINE}" stroke-opacity="0.14" stroke-width="2" stroke-linecap="round" />
  <line x1="912" y1="312" x2="912" y2="790" stroke="${LINE}" stroke-opacity="0.14" stroke-width="2" stroke-linecap="round" />
  <path d="M 168 352 L 168 312 L 208 312" fill="none" stroke="${ACCENT}" stroke-opacity="0.75" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" />
  <path d="M 872 312 L 912 312 L 912 352" fill="none" stroke="${ACCENT}" stroke-opacity="0.75" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" />
  <circle cx="168" cy="550" r="4" fill="${ACCENT}" fill-opacity="0.85" />
  <circle cx="912" cy="550" r="4" fill="${ACCENT}" fill-opacity="0.85" />`;

    case 'circle':
    default:
      return `
  <circle cx="540" cy="542" r="286" fill="none" stroke="${LINE}" stroke-opacity="0.1" stroke-width="1.5" stroke-dasharray="6 8" />
  <circle cx="540" cy="542" r="246" fill="url(#archFill)" stroke="${LINE}" stroke-opacity="0.18" stroke-width="2" />
  <path d="M 328 416 A 246 246 0 0 1 752 416" fill="none" stroke="${ACCENT}" stroke-opacity="0.6" stroke-width="3" stroke-linecap="round" />
  <circle cx="328" cy="416" r="5" fill="${ACCENT}" fill-opacity="0.9" />
  <circle cx="752" cy="416" r="5" fill="${ACCENT}" fill-opacity="0.9" />`;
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
    <radialGradient id="studioKey" cx="50%" cy="42%" r="36%">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.92" />
      <stop offset="58%" stop-color="#f5f9ff" stop-opacity="0.52" />
      <stop offset="100%" stop-color="#eaf2ff" stop-opacity="0" />
    </radialGradient>
    <linearGradient id="archFill" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.66" />
      <stop offset="100%" stop-color="#dbeafe" stop-opacity="0.3" />
    </linearGradient>
    <linearGradient id="haloRing" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#93c5fd" stop-opacity="0.85" />
      <stop offset="100%" stop-color="#ffffff" stop-opacity="0" />
    </linearGradient>
  </defs>

  <rect x="0" y="0" width="1080" height="350" fill="url(#topWash)" />
  <rect x="0" y="150" width="1080" height="830" fill="url(#studioKey)" />
${frameMarkup(variant)}

  <rect x="0" y="750" width="1080" height="600" fill="url(#bottomWash)" />
</svg>
`;
}

let lastFrameVariant: FrameVariant | null = null;

function pickFrameVariant(): FrameVariant {
  const pool = lastFrameVariant
    ? FRAME_VARIANTS.filter((v) => v !== lastFrameVariant)
    : FRAME_VARIANTS;
  const chosen = pool[Math.floor(Math.random() * pool.length)];
  lastFrameVariant = chosen;
  return chosen;
}

export async function renderPosterOverlay({
  backgroundBuffer,
  meta,
  frameVariant,
}: {
  backgroundBuffer: Buffer;
  meta: PosterMeta;
  frameVariant?: FrameVariant;
}): Promise<{ buffer: Buffer; mimeType: string; frameVariant: FrameVariant }> {
  const activeFrame = frameVariant ?? pickFrameVariant();
  const [speakerRaw, fonts] = await Promise.all([
    loadSpeakerBuffer(meta.foto_narasumber),
    loadPosterFonts(),
  ]);
  const { speakerPng, shadowPng, width: spkW, height: spkH } =
    await buildSpeakerAndShadow(speakerRaw);

  // Anchor bottom of portrait at y=988 so waist tucks cleanly behind the full-width schedule bar
  const speakerBottom = 988;
  const speakerTop = Math.max(236, speakerBottom - spkH);
  const speakerLeft = Math.round((1080 - spkW) / 2);

  const studioOverlayPng = await sharp(Buffer.from(buildStudioBackdropSvg(activeFrame)))
    .png()
    .toBuffer();

  const compositedStage = await sharp(backgroundBuffer)
    .resize(1080, 1350, { fit: 'cover', position: 'center' })
    .composite([
      { input: studioOverlayPng, top: 0, left: 0 },
      { input: shadowPng, top: speakerTop - 36 + 14, left: speakerLeft - 36 + 6 },
      { input: speakerPng, top: speakerTop, left: speakerLeft },
    ])
    .jpeg({ quality: 94 })
    .toBuffer();

  const bgDataUrl = `data:image/jpeg;base64,${compositedStage.toString('base64')}`;

  const speaker = parseSpeaker(meta.narasumber_1);
  const benefits = parseList(meta.benefit, 4);
  const requirements = parseList(meta.syarat, 3);
  const badgeText = (
    meta.label_atas !== undefined
      ? meta.label_atas
      : DEFAULT_POSTER_META.label_atas || 'PROGRAM PELATIHAN & WORKSHOP'
  )
    .trim()
    .toUpperCase();
  const titleText = (meta.judul_acara || DEFAULT_POSTER_META.judul_acara).toUpperCase();
  const subtitleText = meta.subjudul || DEFAULT_POSTER_META.subjudul;

  const titleFontSize =
    titleText.length > 32 ? '42px' : titleText.length > 22 ? '50px' : '58px';
  const subtitleFontSize = subtitleText.length > 48 ? '20px' : '23px';

  const response = new ImageResponse(
    (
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

        {/* Single Speaker Nameplate */}
        <div
          style={{
            position: 'relative',
            display: 'flex',
            justifyContent: 'center',
            paddingLeft: '54px',
            paddingRight: '54px',
            marginBottom: '14px',
            width: '100%',
          }}
        >
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              backgroundColor: 'rgba(255, 255, 255, 0.96)',
              border: '2px solid rgba(23, 73, 150, 0.24)',
              borderRadius: '16px',
              padding: '10px 34px',
              minWidth: '340px',
              boxShadow: '0 10px 26px rgba(11, 41, 89, 0.18)',
            }}
          >
            <div
              style={{
                display: 'flex',
                fontSize: '24px',
                fontWeight: 800,
                letterSpacing: '-0.015em',
                color: '#0b2959',
              }}
            >
              {speaker.name}
            </div>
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
                  fontSize: '15px',
                  fontWeight: 600,
                  color: '#1d56a8',
                  letterSpacing: '0.01em',
                }}
              >
                {speaker.role}
              </span>
            </div>
          </div>
        </div>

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
    ),
    {
      width: 1080,
      height: 1350,
      fonts,
    }
  );

  const pngBuffer = Buffer.from(await response.arrayBuffer());
  const jpegBuffer = await sharp(pngBuffer).jpeg({ quality: 92, mozjpeg: true }).toBuffer();

  return { buffer: jpegBuffer, mimeType: 'image/jpeg', frameVariant: activeFrame };
}
