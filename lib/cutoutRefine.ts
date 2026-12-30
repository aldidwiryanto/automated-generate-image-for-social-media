import sharp from 'sharp';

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
 * Erases the subject silhouette from the original photo using the full-frame
 * AI cutout alpha mask, filling the region by smoothly interpolating nearby
 * unmasked background pixels horizontally. Eliminates the "ghost person" halo
 * behind the enlarged foreground cutout in Foto Asli (Bokeh) mode.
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

  // If the cutout has no transparency (e.g. user cancelled AI crop), return normalized original as-is
  if (!cutoutMeta.hasAlpha) {
    return sharp(origData, { raw: { width, height, channels: 4 } })
      .removeAlpha()
      .jpeg({ quality: 90, mozjpeg: true })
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
    if (maskBuf[i * 4 + 3] >= 20) {
      rawMask[i] = 1;
      maskedCount++;
    }
  }

  // No real mask or entire image is foreground -> skip inpainting
  if (maskedCount === 0 || maskedCount > total * 0.92) {
    return sharp(origData, { raw: { width, height, channels: 4 } })
      .removeAlpha()
      .jpeg({ quality: 90, mozjpeg: true })
      .toBuffer();
  }

  // Dilate mask horizontally & vertically (fast separable passes) to wipe hair/clothing edge halos
  const dilateH = new Uint8Array(total);
  const padX = Math.max(10, Math.round(width * 0.018));
  for (let y = 0; y < height; y++) {
    const rowOffset = y * width;
    let last = -99999;
    for (let x = 0; x < width; x++) {
      if (rawMask[rowOffset + x]) last = x;
      if (x - last <= padX) dilateH[rowOffset + x] = 1;
    }
    last = 99999;
    for (let x = width - 1; x >= 0; x--) {
      if (rawMask[rowOffset + x]) last = x;
      if (last - x <= padX) dilateH[rowOffset + x] = 1;
    }
  }

  const mask = new Uint8Array(total);
  const padY = Math.max(8, Math.round(height * 0.012));
  for (let x = 0; x < width; x++) {
    let last = -99999;
    for (let y = 0; y < height; y++) {
      if (dilateH[y * width + x]) last = y;
      if (y - last <= padY) mask[y * width + x] = 1;
    }
    last = 99999;
    for (let y = height - 1; y >= 0; y--) {
      if (dilateH[y * width + x]) last = y;
      if (last - y <= padY) mask[y * width + x] = 1;
    }
  }

  // Fill every masked row segment by blending nearest left & right background colors
  const filled = Buffer.from(origData);
  const leftBgX = new Int32Array(width);
  const rightBgX = new Int32Array(width);

  for (let y = 0; y < height; y++) {
    const rowOffset = y * width;
    let lastLeft = -1;
    for (let x = 0; x < width; x++) {
      if (!mask[rowOffset + x]) lastLeft = x;
      leftBgX[x] = lastLeft;
    }
    let lastRight = -1;
    for (let x = width - 1; x >= 0; x--) {
      if (!mask[rowOffset + x]) lastRight = x;
      rightBgX[x] = lastRight;
    }

    for (let x = 0; x < width; x++) {
      if (!mask[rowOffset + x]) continue;
      const lx = leftBgX[x];
      const rx = rightBgX[x];
      const dst = (rowOffset + x) * 4;

      if (lx !== -1 && rx !== -1) {
        const lIdx = (rowOffset + lx) * 4;
        const rIdx = (rowOffset + rx) * 4;
        const t = (x - lx) / (rx - lx);
        filled[dst] = Math.round(origData[lIdx] * (1 - t) + origData[rIdx] * t);
        filled[dst + 1] = Math.round(origData[lIdx + 1] * (1 - t) + origData[rIdx + 1] * t);
        filled[dst + 2] = Math.round(origData[lIdx + 2] * (1 - t) + origData[rIdx + 2] * t);
      } else if (lx !== -1) {
        const lIdx = (rowOffset + lx) * 4;
        filled[dst] = origData[lIdx];
        filled[dst + 1] = origData[lIdx + 1];
        filled[dst + 2] = origData[lIdx + 2];
      } else if (rx !== -1) {
        const rIdx = (rowOffset + rx) * 4;
        filled[dst] = origData[rIdx];
        filled[dst + 1] = origData[rIdx + 1];
        filled[dst + 2] = origData[rIdx + 2];
      }
      filled[dst + 3] = 255;
    }
  }

  // Soft pass smooths vertical row seams before final poster bokeh
  return sharp(filled, { raw: { width, height, channels: 4 } })
    .removeAlpha()
    .blur(10)
    .jpeg({ quality: 90, mozjpeg: true })
    .toBuffer();
}
