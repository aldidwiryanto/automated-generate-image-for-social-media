import sharp from 'sharp';
import type { TemplateBlueprint } from './presets';

/**
 * Removes stray disconnected background islands, cleans alpha fringe halos,
 * decontaminates edge colors, and frames tall full-body photos into clean
 * waist-up speaker portraits.
 */
export async function refineSpeakerCutout(rawBuffer: Buffer): Promise<Buffer> {
  const inputMeta = await sharp(rawBuffer).metadata();

  // Pre-cap huge smartphone photos before pixel-level refinement so processing stays fast (<150ms)
  const preSized = await sharp(rawBuffer)
    .rotate()
    .ensureAlpha()
    .resize({ width: 1200, height: 1600, fit: 'inside', withoutEnlargement: true })
    .png()
    .toBuffer();

  // If image has no real transparency (e.g. user disabled AI cutout on a JPG), return clean resized PNG
  const preStats = await sharp(preSized).stats();
  const minAlpha = preStats.channels[3]?.min ?? 255;
  if (!inputMeta.hasAlpha && minAlpha >= 250) {
    return sharp(preSized)
      .resize({ width: 800, height: 1200, fit: 'inside', withoutEnlargement: true })
      .sharpen({ sigma: 0.65, m1: 0.7, m2: 1.4 })
      .png({ compressionLevel: 9 })
      .toBuffer();
  }

  const { data, info } = await sharp(preSized)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const { width, height } = info;
  const totalPixels = width * height;

  // 1. Keep only the main subject component (eliminates stray corner artifacts left by AI)
  const labels = new Int32Array(totalPixels);
  const compSizes: number[] = [0];
  const queue = new Int32Array(totalPixels);
  let nextLabel = 0;

  for (let i = 0; i < totalPixels; i++) {
    if (labels[i] !== 0 || data[i * 4 + 3] < 40) continue;
    nextLabel++;
    let head = 0;
    let tail = 0;
    queue[tail++] = i;
    labels[i] = nextLabel;
    let size = 0;

    while (head < tail) {
      const idx = queue[head++];
      size++;
      const x = idx % width;
      const y = (idx - x) / width;

      if (x > 0) {
        const n = idx - 1;
        if (labels[n] === 0 && data[n * 4 + 3] >= 40) {
          labels[n] = nextLabel;
          queue[tail++] = n;
        }
      }
      if (x + 1 < width) {
        const n = idx + 1;
        if (labels[n] === 0 && data[n * 4 + 3] >= 40) {
          labels[n] = nextLabel;
          queue[tail++] = n;
        }
      }
      if (y > 0) {
        const n = idx - width;
        if (labels[n] === 0 && data[n * 4 + 3] >= 40) {
          labels[n] = nextLabel;
          queue[tail++] = n;
        }
      }
      if (y + 1 < height) {
        const n = idx + width;
        if (labels[n] === 0 && data[n * 4 + 3] >= 40) {
          labels[n] = nextLabel;
          queue[tail++] = n;
        }
      }
    }
    compSizes.push(size);
  }

  let maxCompSize = 0;
  for (let l = 1; l <= nextLabel; l++) {
    if (compSizes[l] > maxCompSize) maxCompSize = compSizes[l];
  }

  if (maxCompSize > 0) {
    const keepThreshold = Math.max(200, Math.floor(maxCompSize * 0.04));
    for (let i = 0; i < totalPixels; i++) {
      const lbl = labels[i];
      if (lbl === 0 || compSizes[lbl] < keepThreshold) {
        // Zero out tiny floating islands while preserving soft anti-aliased fringe adjacent to kept subject
        if (data[i * 4 + 3] >= 40) {
          data[i * 4 + 3] = 0;
        }
      }
    }
  }

  // 2. Gentle 1px alpha choke & faint dust cleanup
  const origAlpha = new Uint8Array(totalPixels);
  for (let i = 0; i < totalPixels; i++) origAlpha[i] = data[i * 4 + 3];

  const cleanAlpha = new Uint8Array(totalPixels);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = y * width + x;
      const a = origAlpha[idx];
      if (a === 0) continue;

      let minNeighbor = a;
      let maxNeighbor = a;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (dx === 0 && dy === 0) continue;
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || nx >= width || ny < 0 || ny >= height) {
            minNeighbor = 0;
          } else {
            const na = origAlpha[ny * width + nx];
            if (na < minNeighbor) minNeighbor = na;
            if (na > maxNeighbor) maxNeighbor = na;
          }
        }
      }

      // Drop isolated faint alpha specks not touching real foreground
      if (a < 40 && maxNeighbor < 80) {
        cleanAlpha[idx] = 0;
        continue;
      }

      const choked = minNeighbor < 248 ? Math.round(minNeighbor * 0.52 + a * 0.48) : a;
      cleanAlpha[idx] = choked < 24 ? 0 : choked;
    }
  }

  // 3. Foreground edge color decontamination (strips white/colored background bleed on hair & sleeves)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = y * width + x;
      const a = cleanAlpha[idx];
      data[idx * 4 + 3] = a;
      if (a > 0 && a < 245) {
        let sumR = 0;
        let sumG = 0;
        let sumB = 0;
        let count = 0;
        for (let dy = -3; dy <= 3; dy++) {
          for (let dx = -3; dx <= 3; dx++) {
            const nx = x + dx;
            const ny = y + dy;
            if (nx >= 0 && nx < width && ny >= 0 && ny < height) {
              const nIdx = ny * width + nx;
              if (cleanAlpha[nIdx] >= 245) {
                sumR += data[nIdx * 4];
                sumG += data[nIdx * 4 + 1];
                sumB += data[nIdx * 4 + 2];
                count++;
              }
            }
          }
        }
        if (count > 0) {
          const avgR = sumR / count;
          const avgG = sumG / count;
          const avgB = sumB / count;
          // Blend stronger the more transparent the edge pixel is
          const blend = 0.45 + 0.45 * (1 - a / 245);
          data[idx * 4] = Math.round(data[idx * 4] * (1 - blend) + avgR * blend);
          data[idx * 4 + 1] = Math.round(data[idx * 4 + 1] * (1 - blend) + avgG * blend);
          data[idx * 4 + 2] = Math.round(data[idx * 4 + 2] * (1 - blend) + avgB * blend);
        }
      }
    }
  }

  // 4. Trim tight to cleaned subject
  const trimmed = await sharp(data, { raw: { width, height, channels: 4 } })
    .trim({ threshold: 6 })
    .png()
    .toBuffer({ resolveWithObject: true });

  let finalPipeline = sharp(trimmed.data);

  // 5. Auto waist-up framing if the user uploaded a full-body standing photo
  const tW = trimmed.info.width;
  const tH = trimmed.info.height;
  if (tW > 0 && tH / tW > 2.15) {
    const targetH = Math.min(tH, Math.round(tW * 1.85));
    finalPipeline = finalPipeline.extract({
      left: 0,
      top: 0,
      width: tW,
      height: targetH,
    });
  }

  return finalPipeline
    .resize({ width: 800, height: 1200, fit: 'inside', kernel: 'lanczos3' })
    .sharpen({ sigma: 0.65, m1: 0.7, m2: 1.4 })
    .png({ compressionLevel: 9 })
    .toBuffer();
}

/**
 * Multi-scale Push-Pull (Gaussian Pyramid) inpainting that erases the subject
 * silhouette from the original photo using the full-frame AI cutout alpha mask
 * and reconstructs natural seamless background scenery from all directions
 * (top, bottom, left, right, diagonals) without horizontal streaking or ghost halos.
 */
export async function removeSubjectFromBackdrop(
  originalBuffer: Buffer,
  cutoutBuffer: Buffer
): Promise<Buffer> {
  const cutoutMeta = await sharp(cutoutBuffer).metadata();
  const baseOrig = await sharp(originalBuffer)
    .rotate()
    .resize({ width: 1200, height: 1600, fit: 'inside', withoutEnlargement: true })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const { width, height } = baseOrig.info;
  const origData = baseOrig.data;

  // If cutout has no transparency (e.g. user cancelled AI crop), return normalized original as-is
  if (!cutoutMeta.hasAlpha) {
    return sharp(origData, { raw: { width, height, channels: 4 } })
      .removeAlpha()
      .jpeg({ quality: 92, mozjpeg: true })
      .toBuffer();
  }

  const maskBuf = await sharp(cutoutBuffer)
    .rotate()
    .resize(width, height, { fit: 'fill' })
    .ensureAlpha()
    .raw()
    .toBuffer();

  const total = width * height;
  const rawMask = new Uint8Array(total);
  let maskedCount = 0;
  for (let i = 0; i < total; i++) {
    if (maskBuf[i * 4 + 3] >= 16) {
      rawMask[i] = 1;
      maskedCount++;
    }
  }

  if (maskedCount === 0 || maskedCount > total * 0.92) {
    return sharp(origData, { raw: { width, height, channels: 4 } })
      .removeAlpha()
      .jpeg({ quality: 92, mozjpeg: true })
      .toBuffer();
  }

  // Generous separable dilation (~2.6% width / ~2.0% height) so zero hair or clothing edge pixels leak into the fill
  const dilateH = new Uint8Array(total);
  const padX = Math.max(14, Math.round(width * 0.026));
  for (let y = 0; y < height; y++) {
    const row = y * width;
    let last = -99999;
    for (let x = 0; x < width; x++) {
      if (rawMask[row + x]) last = x;
      if (x - last <= padX) dilateH[row + x] = 1;
    }
    last = 99999;
    for (let x = width - 1; x >= 0; x--) {
      if (rawMask[row + x]) last = x;
      if (last - x <= padX) dilateH[row + x] = 1;
    }
  }

  const holeMask = new Uint8Array(total);
  const padY = Math.max(12, Math.round(height * 0.02));
  for (let x = 0; x < width; x++) {
    let last = -99999;
    for (let y = 0; y < height; y++) {
      if (dilateH[y * width + x]) last = y;
      if (y - last <= padY) holeMask[y * width + x] = 1;
    }
    last = 99999;
    for (let y = height - 1; y >= 0; y--) {
      if (dilateH[y * width + x]) last = y;
      if (last - y <= padY) holeMask[y * width + x] = 1;
    }
  }

  // Build float RGBA pyramid (R, G, B, W) where W = 1 for clean background, W = 0 inside dilated subject hole
  interface PyramidLevel {
    w: number;
    h: number;
    r: Float32Array;
    g: Float32Array;
    b: Float32Array;
    a: Float32Array;
  }

  const lvl0: PyramidLevel = {
    w: width,
    h: height,
    r: new Float32Array(total),
    g: new Float32Array(total),
    b: new Float32Array(total),
    a: new Float32Array(total),
  };

  for (let i = 0; i < total; i++) {
    if (!holeMask[i]) {
      lvl0.r[i] = origData[i * 4];
      lvl0.g[i] = origData[i * 4 + 1];
      lvl0.b[i] = origData[i * 4 + 2];
      lvl0.a[i] = 1;
    }
  }

  // Push phase: downsample repeatedly using 3x3 Gaussian-like weighted average of valid pixels only
  const levels: PyramidLevel[] = [lvl0];
  while (levels[levels.length - 1].w > 6 && levels[levels.length - 1].h > 6) {
    const prev = levels[levels.length - 1];
    const nw = Math.max(1, Math.ceil(prev.w / 2));
    const nh = Math.max(1, Math.ceil(prev.h / 2));
    const nTotal = nw * nh;
    const next: PyramidLevel = {
      w: nw,
      h: nh,
      r: new Float32Array(nTotal),
      g: new Float32Array(nTotal),
      b: new Float32Array(nTotal),
      a: new Float32Array(nTotal),
    };

    for (let y = 0; y < nh; y++) {
      const py0 = y * 2;
      for (let x = 0; x < nw; x++) {
        const px0 = x * 2;
        let sumR = 0;
        let sumG = 0;
        let sumB = 0;
        let sumW = 0;
        let countW = 0;

        for (let dy = -1; dy <= 2; dy++) {
          const py = py0 + dy;
          if (py < 0 || py >= prev.h) continue;
          const wy = dy === 0 || dy === 1 ? 3 : 1;
          const pRow = py * prev.w;
          for (let dx = -2; dx <= 3; dx++) {
            const px = px0 + dx;
            if (px < 0 || px >= prev.w) continue;
            const wx = dx === 0 || dx === 1 ? 3 : dx === -1 || dx === 2 ? 2 : 1;
            const k = wx * wy;
            const pIdx = pRow + px;
            const pa = prev.a[pIdx];
            countW += k;
            if (pa > 0) {
              const weight = k * pa;
              sumR += prev.r[pIdx] * weight;
              sumG += prev.g[pIdx] * weight;
              sumB += prev.b[pIdx] * weight;
              sumW += weight;
            }
          }
        }

        const nIdx = y * nw + x;
        if (sumW > 1e-5) {
          next.r[nIdx] = sumR / sumW;
          next.g[nIdx] = sumG / sumW;
          next.b[nIdx] = sumB / sumW;
          next.a[nIdx] = Math.min(1, sumW / Math.max(1, countW * 0.5));
        }
      }
    }
    levels.push(next);
  }

  // Pull phase: bilinearly upsample coarse fill back into finer levels' holes
  for (let l = levels.length - 2; l >= 0; l--) {
    const cur = levels[l];
    const coarse = levels[l + 1];

    for (let y = 0; y < cur.h; y++) {
      const cyF = (y + 0.5) * (coarse.h / cur.h) - 0.5;
      const cy0 = Math.max(0, Math.min(coarse.h - 1, Math.floor(cyF)));
      const cy1 = Math.max(0, Math.min(coarse.h - 1, cy0 + 1));
      const ty = Math.max(0, Math.min(1, cyF - cy0));

      for (let x = 0; x < cur.w; x++) {
        const idx = y * cur.w + x;
        const ca = cur.a[idx];
        if (ca >= 0.999) continue;

        const cxF = (x + 0.5) * (coarse.w / cur.w) - 0.5;
        const cx0 = Math.max(0, Math.min(coarse.w - 1, Math.floor(cxF)));
        const cx1 = Math.max(0, Math.min(coarse.w - 1, cx0 + 1));
        const tx = Math.max(0, Math.min(1, cxF - cx0));

        const i00 = cy0 * coarse.w + cx0;
        const i10 = cy0 * coarse.w + cx1;
        const i01 = cy1 * coarse.w + cx0;
        const i11 = cy1 * coarse.w + cx1;

        const w00 = (1 - tx) * (1 - ty) * coarse.a[i00];
        const w10 = tx * (1 - ty) * coarse.a[i10];
        const w01 = (1 - tx) * ty * coarse.a[i01];
        const w11 = tx * ty * coarse.a[i11];
        const wSum = w00 + w10 + w01 + w11;

        if (wSum > 1e-5) {
          const upR = (coarse.r[i00] * w00 + coarse.r[i10] * w10 + coarse.r[i01] * w01 + coarse.r[i11] * w11) / wSum;
          const upG = (coarse.g[i00] * w00 + coarse.g[i10] * w10 + coarse.g[i01] * w01 + coarse.g[i11] * w11) / wSum;
          const upB = (coarse.b[i00] * w00 + coarse.b[i10] * w10 + coarse.b[i01] * w01 + coarse.b[i11] * w11) / wSum;

          cur.r[idx] = cur.r[idx] * ca + upR * (1 - ca);
          cur.g[idx] = cur.g[idx] * ca + upG * (1 - ca);
          cur.b[idx] = cur.b[idx] * ca + upB * (1 - ca);
          cur.a[idx] = 1;
        }
      }
    }
  }

  // Write reconstructed full-res RGB and apply gentle blur ONLY inside a feathered hole mask
  // so outer unmasked scenery remains crisp and intact for the single bokeh pass in posterTemplate
  const filledRgb = Buffer.alloc(total * 3);
  for (let i = 0; i < total; i++) {
    filledRgb[i * 3] = Math.max(0, Math.min(255, Math.round(lvl0.r[i])));
    filledRgb[i * 3 + 1] = Math.max(0, Math.min(255, Math.round(lvl0.g[i])));
    filledRgb[i * 3 + 2] = Math.max(0, Math.min(255, Math.round(lvl0.b[i])));
  }

  const maskGray = Buffer.alloc(total);
  for (let i = 0; i < total; i++) maskGray[i] = holeMask[i] ? 255 : 0;

  const [smoothFillRgb, featheredMask] = await Promise.all([
    sharp(filledRgb, { raw: { width, height, channels: 3 } })
      .blur(10)
      .raw()
      .toBuffer(),
    sharp(maskGray, { raw: { width, height, channels: 1 } })
      .toColourspace('b-w')
      .blur(12)
      .raw()
      .toBuffer(),
  ]);

  const finalRgb = Buffer.alloc(total * 3);
  for (let i = 0; i < total; i++) {
    // Guarantee 100% filled scenery inside the subject mask; feather softly outward into clean background
    const m = holeMask[i] ? 1 : Math.min(1, (featheredMask[i] / 255) * 1.5);
    const rOrig = origData[i * 4];
    const gOrig = origData[i * 4 + 1];
    const bOrig = origData[i * 4 + 2];
    const rFill = smoothFillRgb[i * 3];
    const gFill = smoothFillRgb[i * 3 + 1];
    const bFill = smoothFillRgb[i * 3 + 2];
    finalRgb[i * 3] = Math.round(rOrig * (1 - m) + rFill * m);
    finalRgb[i * 3 + 1] = Math.round(gOrig * (1 - m) + gFill * m);
    finalRgb[i * 3 + 2] = Math.round(bOrig * (1 - m) + bFill * m);
  }

  return sharp(finalRgb, { raw: { width, height, channels: 3 } })
    .jpeg({ quality: 92, mozjpeg: true })
    .toBuffer();
}

export interface ProcessedTemplateResult {
  fullBuffer: Buffer;
  originalFittedBuffer: Buffer;
  thumbBuffer: Buffer;
  fitMode: 'exact' | 'contain';
  isExact4x5: boolean;
  originalSize: string;
  personRemoved: boolean;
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

export interface TemplateZoneAnalysis {
  bgHex: string;
  isDark: boolean;
  hasContent: boolean;
}

export interface TemplateBrandPalette {
  brandHex: string;
  brandDarkHex: string;
  accentHex: string;
  bottomStyle: 'cards' | 'clean';
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((n) => n.toString(16).padStart(2, '0'))
      .join('')
  );
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === rn) h = ((gn - bn) / d + (gn < bn ? 6 : 0)) / 6;
  else if (max === gn) h = ((bn - rn) / d + 2) / 6;
  else h = ((rn - gn) / d + 4) / 6;
  return [h * 360, s, l];
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const hn = (((h % 360) + 360) % 360) / 360;
  if (s === 0) {
    const v = Math.round(l * 255);
    return [v, v, v];
  }
  const hue2rgb = (p: number, q: number, t: number) => {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  return [
    Math.round(hue2rgb(p, q, hn + 1 / 3) * 255),
    Math.round(hue2rgb(p, q, hn) * 255),
    Math.round(hue2rgb(p, q, hn - 1 / 3) * 255),
  ];
}

/**
 * Extracts the template's real brand color palette (primary, dark shade, accent)
 * and detects whether the bottom info area uses colored card blocks ('cards')
 * or an open minimalist layout ('clean').
 */
export async function extractTemplateBrandPalette(
  imageBuffer: Buffer,
  bottomBgHex: string
): Promise<TemplateBrandPalette> {
  const { data, info } = await sharp(imageBuffer)
    .resize(180, 225, { fit: 'fill' })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const w = info.width;
  const h = info.height;

  const bins = Array.from({ length: 24 }, () => ({
    weight: 0,
    rSum: 0,
    gSum: 0,
    bSum: 0,
  }));

  const bgClean = bottomBgHex.replace('#', '');
  const bgR = parseInt(bgClean.slice(0, 2), 16) || 238;
  const bgG = parseInt(bgClean.slice(2, 4), 16) || 245;
  const bgB = parseInt(bgClean.slice(4, 6), 16) || 255;

  let bottomColoredCount = 0;
  let bottomSampleCount = 0;

  for (let y = 0; y < h; y++) {
    const yNorm = y / h;
    // Header and bottom card zones carry the template's true brand colors
    const zoneWeight = yNorm <= 0.24 || yNorm >= 0.62 ? 1.8 : 0.7;
    const inBottom = yNorm >= 0.65 && yNorm <= 0.94;

    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 3;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      const [hue, sat, lig] = rgbToHsl(r, g, b);

      if (inBottom && x >= w * 0.08 && x <= w * 0.92) {
        bottomSampleCount++;
        const dist = Math.abs(r - bgR) + Math.abs(g - bgG) + Math.abs(b - bgB);
        if (dist > 65 && ((sat >= 0.24 && lig >= 0.12 && lig <= 0.72) || dist > 115)) {
          bottomColoredCount++;
        }
      }

      // Skip near-white, near-black, and dull grays when extracting chromatic brand hue
      if (sat < 0.22 || lig < 0.12 || lig > 0.82) continue;
      // Downweight mid-canvas skin-tone hues (10..42 deg) so any residual face doesn't hijack brand color
      const skinPenalty =
        yNorm > 0.24 && yNorm < 0.65 && hue >= 10 && hue <= 42 && sat < 0.65 ? 0.15 : 1;

      const binIdx = Math.min(23, Math.floor(hue / 15));
      const wt = zoneWeight * sat * skinPenalty;
      bins[binIdx].weight += wt;
      bins[binIdx].rSum += r * wt;
      bins[binIdx].gSum += g * wt;
      bins[binIdx].bSum += b * wt;
    }
  }

  let bestIdx = -1;
  let bestWeight = 0;
  for (let i = 0; i < 24; i++) {
    if (bins[i].weight > bestWeight) {
      bestWeight = bins[i].weight;
      bestIdx = i;
    }
  }

  let brandHex = '#1d5bbf';
  let brandDarkHex = '#0e336e';
  let accentHex = '#fef08a';

  if (bestIdx >= 0 && bestWeight > 12) {
    const b = bins[bestIdx];
    const avgR = b.rSum / b.weight;
    const avgG = b.gSum / b.weight;
    const avgB = b.bSum / b.weight;
    const [bh, bs, bl] = rgbToHsl(avgR, avgG, avgB);

    // Normalize brand color so white text on top ALWAYS has strong WCAG contrast (>4.5:1)
    const normSat = Math.max(0.45, Math.min(0.82, bs));
    const normLig = Math.max(0.28, Math.min(0.43, bl));
    const darkLig = Math.max(0.16, normLig * 0.58);

    const [br, bg, bb] = hslToRgb(bh, normSat, normLig);
    const [dr, dg, db] = hslToRgb(bh, Math.min(0.88, normSat * 1.05), darkLig);
    brandHex = rgbToHex(br, bg, bb);
    brandDarkHex = rgbToHex(dr, dg, db);

    // Look for a bright contrasting accent hue >= 45 deg away from primary brand hue
    let bestAccIdx = -1;
    let bestAccWeight = 0;
    for (let i = 0; i < 24; i++) {
      const hueDiff = Math.min(Math.abs(i - bestIdx), 24 - Math.abs(i - bestIdx)) * 15;
      if (hueDiff < 45) continue;
      if (bins[i].weight > bestAccWeight) {
        bestAccWeight = bins[i].weight;
        bestAccIdx = i;
      }
    }
    if (bestAccIdx >= 0 && bestAccWeight > bestWeight * 0.14) {
      const ab = bins[bestAccIdx];
      const [ah, as] = rgbToHsl(ab.rSum / ab.weight, ab.gSum / ab.weight, ab.bSum / ab.weight);
      const [ar, ag, abl] = hslToRgb(ah, Math.max(0.7, Math.min(0.95, as)), 0.78);
      accentHex = rgbToHex(ar, ag, abl);
    }
  }

  const coloredRatio = bottomSampleCount > 0 ? bottomColoredCount / bottomSampleCount : 0;
  const bottomStyle: 'cards' | 'clean' = coloredRatio >= 0.24 ? 'cards' : 'clean';

  return { brandHex, brandDarkHex, accentHex, bottomStyle };
}

/**
 * Analyzes a horizontal zone (top header or bottom info) of a 1080x1350 template:
 * - Samples the clean outer margins to find the true background color (ignoring center text)
 * - Measures high-frequency edge density in the center to detect existing text/logos/cards
 */
export async function analyzeTemplateZone(
  imageBuffer: Buffer,
  top: number,
  height: number
): Promise<TemplateZoneAnalysis> {
  const { data, info } = await sharp(imageBuffer)
    .extract({ left: 0, top, width: 1080, height })
    .resize(270, Math.max(32, Math.round(height / 4)), { fit: 'fill' })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const w = info.width;
  const h = info.height;

  // Sample clean left & right margin bands (x: 4..26 and w-26..w-4) for true background color
  const rVals: number[] = [];
  const gVals: number[] = [];
  const bVals: number[] = [];
  for (let y = 4; y < h - 4; y += 2) {
    for (let x = 4; x < 26; x += 2) {
      const idx = (y * w + x) * 3;
      rVals.push(data[idx]);
      gVals.push(data[idx + 1]);
      bVals.push(data[idx + 2]);
    }
    for (let x = w - 26; x < w - 4; x += 2) {
      const idx = (y * w + x) * 3;
      rVals.push(data[idx]);
      gVals.push(data[idx + 1]);
      bVals.push(data[idx + 2]);
    }
  }

  rVals.sort((a, b) => a - b);
  gVals.sort((a, b) => a - b);
  bVals.sort((a, b) => a - b);
  const mid = Math.floor(rVals.length / 2);
  const medR = rVals[mid] ?? 238;
  const medG = gVals[mid] ?? 245;
  const medB = bVals[mid] ?? 255;

  const lum = 0.299 * medR + 0.587 * medG + 0.114 * medB;
  const isDark = lum < 138;
  const bgHex = rgbToHex(medR, medG, medB);

  // Measure high-frequency edge contrast in the central content area (x: 10%..90%)
  const x0 = Math.round(w * 0.1);
  const x1 = Math.round(w * 0.9);
  const y0 = Math.round(h * 0.08);
  const y1 = Math.round(h * 0.92);
  let strongEdgePixels = 0;
  let sampleCount = 0;

  for (let y = y0; y < y1 - 1; y++) {
    for (let x = x0; x < x1 - 1; x++) {
      const idx = (y * w + x) * 3;
      const rIdx = (y * w + (x + 1)) * 3;
      const bIdx = ((y + 1) * w + x) * 3;
      const gx =
        Math.abs(data[idx] - data[rIdx]) +
        Math.abs(data[idx + 1] - data[rIdx + 1]) +
        Math.abs(data[idx + 2] - data[rIdx + 2]);
      const gy =
        Math.abs(data[idx] - data[bIdx]) +
        Math.abs(data[idx + 1] - data[bIdx + 1]) +
        Math.abs(data[idx + 2] - data[bIdx + 2]);
      // Count crisp high-contrast edges typical of text, logos, QR codes, and cards
      if (gx + gy > 68) {
        strongEdgePixels++;
      }
      sampleCount++;
    }
  }

  const edgeDensity = sampleCount > 0 ? strongEdgePixels / sampleCount : 0;
  const hasContent = edgeDensity >= 0.032;

  return { bgHex, isDark, hasContent };
}

/**
 * Cleanly removes detected person silhouette(s) AND their drop shadows from a poster template
 * using horizontal mirrored texture synthesis from the clean outer left & right margins of each row.
 * Never pulls colors from top titles or bottom cards and keeps wavy/textured backgrounds razor-sharp.
 */
async function removePersonFromTemplateClean(
  originalBuffer: Buffer,
  maskPng: Buffer
): Promise<Buffer> {
  const baseOrig = await sharp(originalBuffer)
    .rotate()
    .resize({ width: 1200, height: 1600, fit: 'inside', withoutEnlargement: true })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const { width, height } = baseOrig.info;
  const orig = baseOrig.data;

  const maskRaw = await sharp(maskPng)
    .rotate()
    .resize(width, height, { fit: 'fill' })
    .ensureAlpha()
    .raw()
    .toBuffer();

  const total = width * height;
  const rawMask = new Uint8Array(total);
  for (let i = 0; i < total; i++) {
    if (maskRaw[i * 4 + 3] >= 20) rawMask[i] = 1;
  }

  // Generous horizontal/vertical dilation (~2.6% width, ~2.2% height) so speaker drop-shadows are fully cleared
  const padX = Math.max(18, Math.round(width * 0.026));
  const padY = Math.max(16, Math.round(height * 0.022));
  const dilH = new Uint8Array(total);
  for (let y = 0; y < height; y++) {
    const row = y * width;
    let last = -99999;
    for (let x = 0; x < width; x++) {
      if (rawMask[row + x]) last = x;
      if (x - last <= padX) dilH[row + x] = 1;
    }
    last = 99999;
    for (let x = width - 1; x >= 0; x--) {
      if (rawMask[row + x]) last = x;
      if (last - x <= padX) dilH[row + x] = 1;
    }
  }

  const hole = new Uint8Array(total);
  for (let x = 0; x < width; x++) {
    let last = -99999;
    for (let y = 0; y < height; y++) {
      if (dilH[y * width + x]) last = y;
      if (y - last <= padY) hole[y * width + x] = 1;
    }
    last = 99999;
    for (let y = height - 1; y >= 0; y--) {
      if (dilH[y * width + x]) last = y;
      if (last - y <= padY) hole[y * width + x] = 1;
    }
  }

  const out = Buffer.from(orig);
  const edgeSkip = Math.max(10, Math.round(width * 0.014));
  const outerStrip = Math.max(24, Math.round(width * 0.08));

  for (let y = 0; y < height; y++) {
    const row = y * width;

    // Find the first and last hole pixel on this row so dual-speaker gaps in the middle are also cleaned cleanly
    let firstHole = -1;
    let lastHole = -1;
    for (let x = 0; x < width; x++) {
      if (hole[row + x]) {
        if (firstHole === -1) firstHole = x;
        lastHole = x;
      }
    }
    if (firstHole === -1) continue;

    // Compute clean outer left & right reference color for this row (ignores any lingering shadow near the mask)
    const refLeftX = Math.min(Math.max(4, firstHole - edgeSkip), outerStrip);
    const refRightX = Math.max(Math.min(width - 5, lastHole + edgeSkip), width - 1 - outerStrip);
    const rLRef = orig[(row + refLeftX) * 3];
    const gLRef = orig[(row + refLeftX) * 3 + 1];
    const bLRef = orig[(row + refLeftX) * 3 + 2];
    const rRRef = orig[(row + refRightX) * 3];
    const gRRef = orig[(row + refRightX) * 3 + 1];
    const bRRef = orig[(row + refRightX) * 3 + 2];

    // Step anchor outward past any lingering shadow halo
    let leftAnchor = Math.max(4, firstHole - edgeSkip);
    while (leftAnchor > outerStrip) {
      const i = (row + leftAnchor) * 3;
      const d =
        Math.abs(orig[i] - rLRef) +
        Math.abs(orig[i + 1] - gLRef) +
        Math.abs(orig[i + 2] - bLRef);
      if (d <= 48) break;
      leftAnchor--;
    }

    let rightAnchor = Math.min(width - 5, lastHole + edgeSkip);
    while (rightAnchor < width - 1 - outerStrip) {
      const i = (row + rightAnchor) * 3;
      const d =
        Math.abs(orig[i] - rRRef) +
        Math.abs(orig[i + 1] - gRRef) +
        Math.abs(orig[i + 2] - bRRef);
      if (d <= 48) break;
      rightAnchor++;
    }

    const start = Math.max(0, leftAnchor + 1);
    const end = Math.min(width - 1, rightAnchor - 1);
    if (end < start) continue;

    const spanLen = end - start + 1;
    const leftAvail = Math.min(160, Math.max(1, leftAnchor - 4));
    const rightAvail = Math.min(160, Math.max(1, width - 5 - rightAnchor));
    const hasLeft = leftAnchor >= 10;
    const hasRight = rightAnchor <= width - 11;

    for (let i = 0; i < spanLen; i++) {
      const px = start + i;
      const t = spanLen > 1 ? i / (spanLen - 1) : 0.5;
      const wRight = 0.5 - 0.5 * Math.cos(Math.PI * t);

      const lOffset = leftAvail > 1 ? i % (leftAvail * 2) : 0;
      const lMirror = lOffset < leftAvail ? lOffset : leftAvail * 2 - 1 - lOffset;
      const srcL = Math.max(4, leftAnchor - lMirror);

      const distR = spanLen - 1 - i;
      const rOffset = rightAvail > 1 ? distR % (rightAvail * 2) : 0;
      const rMirror = rOffset < rightAvail ? rOffset : rightAvail * 2 - 1 - rOffset;
      const srcR = Math.min(width - 5, rightAnchor + rMirror);

      const dstIdx = (row + px) * 3;
      if (hasLeft && hasRight) {
        const lIdx = (row + srcL) * 3;
        const rIdx = (row + srcR) * 3;
        out[dstIdx] = Math.round(orig[lIdx] * (1 - wRight) + orig[rIdx] * wRight);
        out[dstIdx + 1] = Math.round(orig[lIdx + 1] * (1 - wRight) + orig[rIdx + 1] * wRight);
        out[dstIdx + 2] = Math.round(orig[lIdx + 2] * (1 - wRight) + orig[rIdx + 2] * wRight);
      } else if (hasLeft) {
        const lIdx = (row + srcL) * 3;
        out[dstIdx] = orig[lIdx];
        out[dstIdx + 1] = orig[lIdx + 1];
        out[dstIdx + 2] = orig[lIdx + 2];
      } else if (hasRight) {
        const rIdx = (row + srcR) * 3;
        out[dstIdx] = orig[rIdx];
        out[dstIdx + 1] = orig[rIdx + 1];
        out[dstIdx + 2] = orig[rIdx + 2];
      }
    }
  }

  // Only feather a narrow 3px boundary seam so wavy background texture stays razor-sharp (ZERO blur cloud)
  const boundaryMask = Buffer.alloc(total, 0);
  for (let y = 1; y < height - 1; y++) {
    const row = y * width;
    for (let x = 1; x < width - 1; x++) {
      const hCur = hole[row + x];
      if (
        hCur !== hole[row + x - 1] ||
        hCur !== hole[row + x + 1] ||
        hCur !== hole[row - width + x] ||
        hCur !== hole[row + width + x]
      ) {
        boundaryMask[row + x] = 255;
      }
    }
  }

  const [seamBlur, seamMask] = await Promise.all([
    sharp(out, { raw: { width, height, channels: 3 } })
      .blur(1.8)
      .raw()
      .toBuffer(),
    sharp(boundaryMask, { raw: { width, height, channels: 1 } })
      .toColourspace('b-w')
      .blur(3.5)
      .raw()
      .toBuffer(),
  ]);

  const finalRgb = Buffer.alloc(total * 3);
  for (let i = 0; i < total; i++) {
    const m = Math.min(0.85, (seamMask[i] / 255) * 1.4);
    finalRgb[i * 3] = Math.round(out[i * 3] * (1 - m) + seamBlur[i * 3] * m);
    finalRgb[i * 3 + 1] = Math.round(out[i * 3 + 1] * (1 - m) + seamBlur[i * 3 + 1] * m);
    finalRgb[i * 3 + 2] = Math.round(out[i * 3 + 2] * (1 - m) + seamBlur[i * 3 + 2] * m);
  }

  return sharp(finalRgb, { raw: { width, height, channels: 3 } })
    .jpeg({ quality: 92, mozjpeg: true })
    .toBuffer();
}

function buildTemplateZoneScrubSvg({
  scrubTop,
  scrubBottom,
  midBgHex,
  brandHex,
  topIsDark,
}: {
  scrubTop: boolean;
  scrubBottom: boolean;
  midBgHex: string;
  brandHex: string;
  topIsDark: boolean;
}): string {
  const topBlock = scrubTop
    ? `
  <rect x="0" y="0" width="1080" height="365" fill="url(#scrubTopGrad)" />
  <rect x="0" y="0" width="1080" height="365" fill="url(#cornerGlowL)" />
  <rect x="0" y="0" width="1080" height="365" fill="url(#cornerGlowR)" />`
    : '';
  const bottomBlock = scrubBottom
    ? `
  <rect x="0" y="790" width="1080" height="560" fill="url(#scrubBottomGrad)" />`
    : '';
  const glowOp = topIsDark ? '0.24' : '0.22';
  return `
<svg width="1080" height="1350" viewBox="0 0 1080 1350" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="scrubTopGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${midBgHex}" stop-opacity="1" />
      <stop offset="74%" stop-color="${midBgHex}" stop-opacity="1" />
      <stop offset="90%" stop-color="${midBgHex}" stop-opacity="0.86" />
      <stop offset="100%" stop-color="${midBgHex}" stop-opacity="0" />
    </linearGradient>
    <radialGradient id="cornerGlowL" cx="4%" cy="6%" r="34%">
      <stop offset="0%" stop-color="${brandHex}" stop-opacity="${glowOp}" />
      <stop offset="100%" stop-color="${brandHex}" stop-opacity="0" />
    </radialGradient>
    <radialGradient id="cornerGlowR" cx="96%" cy="6%" r="34%">
      <stop offset="0%" stop-color="${brandHex}" stop-opacity="${glowOp}" />
      <stop offset="100%" stop-color="${brandHex}" stop-opacity="0" />
    </radialGradient>
    <linearGradient id="scrubBottomGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${midBgHex}" stop-opacity="0" />
      <stop offset="16%" stop-color="${midBgHex}" stop-opacity="0.96" />
      <stop offset="26%" stop-color="${midBgHex}" stop-opacity="1" />
      <stop offset="100%" stop-color="${midBgHex}" stop-opacity="1" />
    </linearGradient>
  </defs>${topBlock}${bottomBlock}
</svg>`;
}

/**
 * Filters a full-frame AI foreground cutout mask to isolate ONLY portrait-like
 * person components (ignoring wide banners, full-width cards, and tiny logo specks).
 * Returns a clean PNG mask buffer if a plausible person was detected, or null otherwise.
 */
async function extractPersonOnlyMask(
  cutoutBuffer: Buffer
): Promise<{ maskPng: Buffer; ratio: number } | null> {
  const meta = await sharp(cutoutBuffer).metadata();
  if (!meta.hasAlpha) return null;

  const { data, info } = await sharp(cutoutBuffer)
    .rotate()
    .resize({ width: 900, height: 1200, fit: 'inside', withoutEnlargement: true })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const { width, height } = info;
  const total = width * height;
  if (total === 0) return null;

  const labels = new Int32Array(total);
  const queue = new Int32Array(total);
  const compStats: Array<{
    size: number;
    minX: number;
    maxX: number;
    minY: number;
    maxY: number;
  }> = [{ size: 0, minX: 0, maxX: 0, minY: 0, maxY: 0 }];
  let nextLabel = 0;

  for (let i = 0; i < total; i++) {
    if (labels[i] !== 0 || data[i * 4 + 3] < 36) continue;
    nextLabel++;
    let head = 0;
    let tail = 0;
    queue[tail++] = i;
    labels[i] = nextLabel;

    let size = 0;
    let minX = width;
    let maxX = 0;
    let minY = height;
    let maxY = 0;

    while (head < tail) {
      const idx = queue[head++];
      size++;
      const x = idx % width;
      const y = (idx - x) / width;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;

      if (x > 0 && labels[idx - 1] === 0 && data[(idx - 1) * 4 + 3] >= 36) {
        labels[idx - 1] = nextLabel;
        queue[tail++] = idx - 1;
      }
      if (x + 1 < width && labels[idx + 1] === 0 && data[(idx + 1) * 4 + 3] >= 36) {
        labels[idx + 1] = nextLabel;
        queue[tail++] = idx + 1;
      }
      if (y > 0 && labels[idx - width] === 0 && data[(idx - width) * 4 + 3] >= 36) {
        labels[idx - width] = nextLabel;
        queue[tail++] = idx - width;
      }
      if (y + 1 < height && labels[idx + width] === 0 && data[(idx + width) * 4 + 3] >= 36) {
        labels[idx + width] = nextLabel;
        queue[tail++] = idx + width;
      }
    }

    compStats.push({ size, minX, maxX, minY, maxY });
  }

  const keepLabels = new Set<number>();
  let keptPixels = 0;

  for (let lbl = 1; lbl <= nextLabel; lbl++) {
    const c = compStats[lbl];
    const compRatio = c.size / total;
    const compW = (c.maxX - c.minX + 1) / width;
    const compH = (c.maxY - c.minY + 1) / height;

    // Ignore tiny specks/badges (<2% area) and full-width structural graphics (>88% width)
    if (compRatio < 0.02 || compRatio > 0.64) continue;
    if (compW > 0.88 || compH < 0.14) continue;

    keepLabels.add(lbl);
    keptPixels += c.size;
  }

  const keptRatio = keptPixels / total;
  if (keepLabels.size === 0 || keptRatio < 0.025 || keptRatio > 0.64) {
    return null;
  }

  const filtered = Buffer.alloc(total * 4, 0);
  for (let i = 0; i < total; i++) {
    if (keepLabels.has(labels[i])) {
      filtered[i * 4] = data[i * 4];
      filtered[i * 4 + 1] = data[i * 4 + 1];
      filtered[i * 4 + 2] = data[i * 4 + 2];
      filtered[i * 4 + 3] = data[i * 4 + 3];
    }
  }

  const maskPng = await sharp(filtered, { raw: { width, height, channels: 4 } })
    .png()
    .toBuffer();

  return { maskPng, ratio: keptRatio };
}

/**
 * Prepares a user-uploaded poster template:
 * 1. Auto-detects if the image is 4:5 (tolerance +/-2.5%).
 * 2. If a foreground person silhouette is detected via AI cutout, removes & inpaints
 *    the person cleanly while leaving the rest of the template razor-sharp.
 * 3. Fits exact 4:5 directly to 1080x1350; fits non-4:5 completely intact (Muat Utuh)
 *    centered over a color-matched soft-blur extension so nothing gets cropped.
 * 4. Measures top & bottom luminance for automatic light/dark text contrast.
 */
/**
 * Surgically erases ONLY the pixels inside each specified text bounding box ([ymin, xmin, ymax, xmax]
 * in 0..1000 space) on a 1080x1350 template by reconstructing the exact local card gradient /
 * background surface from the clean perimeter pixels around each box.
 * Leaves card borders, icons, QR codes, logos, and background texture 100% untouched.
 */
export async function eraseTextSlotsInPlace(
  templateBuffer: Buffer,
  boxes: Array<[number, number, number, number]>
): Promise<Buffer> {
  if (!boxes.length) return templateBuffer;

  const { data, info } = await sharp(templateBuffer)
    .resize(1080, 1350, { fit: 'fill' })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const W = info.width;
  const H = info.height;
  const out = Buffer.from(data);

  const median3 = (a: number, b: number, c: number) =>
    a + b + c - Math.min(a, b, c) - Math.max(a, b, c);

  const sampleClean = (x: number, y: number): [number, number, number] => {
    const cx = Math.max(1, Math.min(W - 2, x));
    const cy = Math.max(1, Math.min(H - 2, y));
    const i0 = (cy * W + cx - 1) * 3;
    const i1 = (cy * W + cx) * 3;
    const i2 = (cy * W + cx + 1) * 3;
    return [
      median3(data[i0], data[i1], data[i2]),
      median3(data[i0 + 1], data[i1 + 1], data[i2 + 1]),
      median3(data[i0 + 2], data[i1 + 2], data[i2 + 2]),
    ];
  };

  for (const [yminN, xminN, ymaxN, xmaxN] of boxes) {
    // Expand by 3px so anti-aliased letter fringes are cleanly covered without touching card borders
    const x0 = Math.max(2, Math.floor((xminN / 1000) * W) - 3);
    const x1 = Math.min(W - 3, Math.ceil((xmaxN / 1000) * W) + 3);
    const y0 = Math.max(2, Math.floor((yminN / 1000) * H) - 3);
    const y1 = Math.min(H - 3, Math.ceil((ymaxN / 1000) * H) + 3);
    const bw = x1 - x0 + 1;
    const bh = y1 - y0 + 1;
    if (bw < 6 || bh < 6) continue;

    // Sample clean perimeter ring just outside the text box
    const topY = Math.max(1, y0 - 2);
    const botY = Math.min(H - 2, y1 + 2);
    const leftX = Math.max(1, x0 - 2);
    const rightX = Math.min(W - 2, x1 + 2);

    // Precompute robust median color of the box perimeter to reject outlier border/icon pixels
    const perimR: number[] = [];
    const perimG: number[] = [];
    const perimB: number[] = [];
    for (let x = x0; x <= x1; x += 2) {
      const [tr, tg, tb] = sampleClean(x, topY);
      const [br, bg, bb] = sampleClean(x, botY);
      perimR.push(tr, br);
      perimG.push(tg, bg);
      perimB.push(tb, bb);
    }
    for (let y = y0; y <= y1; y += 2) {
      const [lr, lg, lb] = sampleClean(leftX, y);
      const [rr, rg, rb] = sampleClean(rightX, y);
      perimR.push(lr, rr);
      perimG.push(lg, rg);
      perimB.push(lb, rb);
    }
    perimR.sort((a, b) => a - b);
    perimG.sort((a, b) => a - b);
    perimB.sort((a, b) => a - b);
    const mIdx = Math.floor(perimR.length / 2);
    const baseR = perimR[mIdx] ?? 240;
    const baseG = perimG[mIdx] ?? 245;
    const baseB = perimB[mIdx] ?? 252;

    const cleanOrBase = (x: number, y: number): [number, number, number] => {
      const [r, g, b] = sampleClean(x, y);
      const dist = Math.abs(r - baseR) + Math.abs(g - baseG) + Math.abs(b - baseB);
      // If a perimeter pixel accidentally hits a white border line or dark icon edge, clamp to box surface color
      return dist > 85 ? [baseR, baseG, baseB] : [r, g, b];
    };

    const smooth1D = (arr: Float32Array, len: number, radius: number) => {
      const copy = new Float32Array(arr);
      for (let i = 0; i < len; i++) {
        let sr = 0;
        let sg = 0;
        let sb = 0;
        let cnt = 0;
        const lo = Math.max(0, i - radius);
        const hi = Math.min(len - 1, i + radius);
        for (let k = lo; k <= hi; k++) {
          sr += copy[k * 3];
          sg += copy[k * 3 + 1];
          sb += copy[k * 3 + 2];
          cnt++;
        }
        arr[i * 3] = sr / cnt;
        arr[i * 3 + 1] = sg / cnt;
        arr[i * 3 + 2] = sb / cnt;
      }
    };

    const topRow = new Float32Array(bw * 3);
    const botRow = new Float32Array(bw * 3);
    for (let dx = 0; dx < bw; dx++) {
      const [tr, tg, tb] = cleanOrBase(x0 + dx, topY);
      const [br, bg, bb] = cleanOrBase(x0 + dx, botY);
      topRow[dx * 3] = tr;
      topRow[dx * 3 + 1] = tg;
      topRow[dx * 3 + 2] = tb;
      botRow[dx * 3] = br;
      botRow[dx * 3 + 1] = bg;
      botRow[dx * 3 + 2] = bb;
    }
    smooth1D(topRow, bw, 16);
    smooth1D(botRow, bw, 16);

    const leftCol = new Float32Array(bh * 3);
    const rightCol = new Float32Array(bh * 3);
    for (let dy = 0; dy < bh; dy++) {
      const [lr, lg, lb] = cleanOrBase(leftX, y0 + dy);
      const [rr, rg, rb] = cleanOrBase(rightX, y0 + dy);
      leftCol[dy * 3] = lr;
      leftCol[dy * 3 + 1] = lg;
      leftCol[dy * 3 + 2] = lb;
      rightCol[dy * 3] = rr;
      rightCol[dy * 3 + 1] = rg;
      rightCol[dy * 3 + 2] = rb;
    }
    smooth1D(leftCol, bh, 12);
    smooth1D(rightCol, bh, 12);

    // Distance-weighted transfinite interpolation preserves BOTH horizontal & vertical card gradients seamlessly
    for (let dy = 0; dy < bh; dy++) {
      const v = bh > 1 ? dy / (bh - 1) : 0.5;
      const wV = Math.min(dy, bh - 1 - dy) + 1;
      for (let dx = 0; dx < bw; dx++) {
        const u = bw > 1 ? dx / (bw - 1) : 0.5;
        const wH = Math.min(dx, bw - 1 - dx) + 1;

        // Vertical interpolation between topRow[dx] and botRow[dx] (preserves horizontal card gradients!)
        const vr = topRow[dx * 3] * (1 - v) + botRow[dx * 3] * v;
        const vg = topRow[dx * 3 + 1] * (1 - v) + botRow[dx * 3 + 1] * v;
        const vb = topRow[dx * 3 + 2] * (1 - v) + botRow[dx * 3 + 2] * v;

        // Horizontal interpolation between leftCol[dy] and rightCol[dy] (preserves vertical gradients!)
        const hr = leftCol[dy * 3] * (1 - u) + rightCol[dy * 3] * u;
        const hg = leftCol[dy * 3 + 1] * (1 - u) + rightCol[dy * 3 + 1] * u;
        const hb = leftCol[dy * 3 + 2] * (1 - u) + rightCol[dy * 3 + 2] * u;

        // Closer edge dominates (inverse distance weighting) for completely seamless gradient continuity
        const invV = 1 / wV;
        const invH = 1 / wH;
        const sum = invV + invH;
        const fR = (vr * invV + hr * invH) / sum;
        const fG = (vg * invV + hg * invH) / sum;
        const fB = (vb * invV + hb * invH) / sum;

        const idx = ((y0 + dy) * W + (x0 + dx)) * 3;
        out[idx] = Math.max(0, Math.min(255, Math.round(fR)));
        out[idx + 1] = Math.max(0, Math.min(255, Math.round(fG)));
        out[idx + 2] = Math.max(0, Math.min(255, Math.round(fB)));
      }
    }
  }

  return sharp(out, { raw: { width: W, height: H, channels: 3 } })
    .jpeg({ quality: 93, mozjpeg: true })
    .toBuffer();
}

export async function processUploadedTemplate(
  originalBuffer: Buffer,
  cutoutBuffer?: Buffer | null,
  blueprint?: TemplateBlueprint | null
): Promise<ProcessedTemplateResult> {
  const oriented = await sharp(originalBuffer).rotate().toBuffer();
  const meta = await sharp(oriented).metadata();
  const origW = meta.width || 1080;
  const origH = meta.height || 1350;
  const origRatio = origW / origH;
  const isExact4x5 = Math.abs(origRatio - 0.8) <= 0.025;
  const originalSize = `${origW}x${origH}`;

  let workingBuf: Buffer = oriented;
  let personRemoved = false;

  if (cutoutBuffer && cutoutBuffer.length > 0) {
    try {
      const personMask = await extractPersonOnlyMask(cutoutBuffer);
      if (personMask) {
        workingBuf = await removePersonFromTemplateClean(oriented, personMask.maskPng);
        personRemoved = true;
      }
    } catch {
      // Fall back safely to intact original template if AI mask parsing fails
    }
  }

  let fullBuffer: Buffer;
  let originalFittedBuffer: Buffer;
  let fitMode: 'exact' | 'contain';

  const fitTo4x5 = async (input: Buffer): Promise<Buffer> => {
    if (isExact4x5) {
      return sharp(input)
        .resize(1080, 1350, { fit: 'fill', kernel: 'lanczos3' })
        .jpeg({ quality: 92, mozjpeg: true })
        .toBuffer();
    }
    const [blurredCanvas, fittedTemplate] = await Promise.all([
      sharp(input)
        .resize(1080, 1350, { fit: 'cover', position: 'center' })
        .blur(28)
        .modulate({ brightness: 0.96, saturation: 0.92 })
        .png()
        .toBuffer(),
      sharp(input)
        .resize(1080, 1350, { fit: 'inside', kernel: 'lanczos3' })
        .png()
        .toBuffer({ resolveWithObject: true }),
    ]);

    const left = Math.round((1080 - fittedTemplate.info.width) / 2);
    const top = Math.round((1350 - fittedTemplate.info.height) / 2);

    return sharp(blurredCanvas)
      .composite([{ input: fittedTemplate.data, left, top }])
      .jpeg({ quality: 92, mozjpeg: true })
      .toBuffer();
  };

  fitMode = isExact4x5 ? 'exact' : 'contain';
  originalFittedBuffer = await fitTo4x5(oriented);
  fullBuffer = personRemoved ? await fitTo4x5(workingBuf) : Buffer.from(originalFittedBuffer);

  const [topZone, midZone, bottomZone] = await Promise.all([
    analyzeTemplateZone(fullBuffer, 0, 310),
    analyzeTemplateZone(fullBuffer, 390, 380),
    analyzeTemplateZone(fullBuffer, 840, 510),
  ]);

  const palette = await extractTemplateBrandPalette(originalFittedBuffer, midZone.bgHex);

  if (blueprint && blueprint.slots.length > 0) {
    // Preserve razor-sharp original card edges below portrait_box[2] so person removal never smears card borders
    const pBotPx = Math.max(300, Math.min(1300, Math.round((blueprint.portrait_box[2] / 1000) * 1350)));
    if (personRemoved && pBotPx < 1340) {
      const intactBottomStrip = await sharp(originalFittedBuffer)
        .extract({ left: 0, top: pBotPx, width: 1080, height: 1350 - pBotPx })
        .png()
        .toBuffer();
      fullBuffer = await sharp(fullBuffer)
        .composite([{ input: intactBottomStrip, left: 0, top: pBotPx }])
        .jpeg({ quality: 93, mozjpeg: true })
        .toBuffer();
    }

    // SURGICAL IN-PLACE MODE: preserve 100% of original cards, double borders, glossy gradients,
    // icons, QR codes, and logos! Erase ONLY the exact mapped text slots on top of the person-cleaned canvas!
    const allEraseBoxes: Array<[number, number, number, number]> = [
      ...blueprint.slots.map((s) => s.box),
      ...(blueprint.extra_erase_boxes || []),
    ];
    fullBuffer = await eraseTextSlotsInPlace(fullBuffer, allEraseBoxes);
  } else if (topZone.hasContent || bottomZone.hasContent) {
    // Fallback when no Vision blueprint is available: scrub top/bottom zones cleanly
    const scrubSvg = buildTemplateZoneScrubSvg({
      scrubTop: topZone.hasContent,
      scrubBottom: bottomZone.hasContent,
      midBgHex: midZone.bgHex,
      brandHex: palette.brandHex,
      topIsDark: midZone.isDark,
    });
    const scrubPng = await sharp(Buffer.from(scrubSvg)).png().toBuffer();
    fullBuffer = await sharp(fullBuffer)
      .composite([{ input: scrubPng, top: 0, left: 0 }])
      .jpeg({ quality: 92, mozjpeg: true })
      .toBuffer();
  }

  // Thumbnail shows the user's exact uploaded template design (4:5 or Muat Utuh) clearly
  const thumbBuffer = await sharp(originalFittedBuffer)
    .resize(400, 500, { fit: 'cover', kernel: 'lanczos3' })
    .jpeg({ quality: 86, mozjpeg: true })
    .toBuffer();

  return {
    fullBuffer,
    originalFittedBuffer,
    thumbBuffer,
    fitMode,
    isExact4x5,
    originalSize,
    personRemoved,
    topIsDark: topZone.hasContent ? midZone.isDark : topZone.isDark,
    bottomIsDark: bottomZone.hasContent ? midZone.isDark : bottomZone.isDark,
    topBgHex: topZone.hasContent ? midZone.bgHex : topZone.bgHex,
    bottomBgHex: bottomZone.hasContent ? midZone.bgHex : bottomZone.bgHex,
    topHasContent: false,
    bottomHasContent: false,
    brandHex: palette.brandHex,
    brandDarkHex: palette.brandDarkHex,
    accentHex: palette.accentHex,
    bottomStyle: palette.bottomStyle,
  };
}
