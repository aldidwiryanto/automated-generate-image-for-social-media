'use client';

export type CutoutProgressCallback = (label: string, percent: number | null) => void;

async function decodeToCanvas(source: Blob, maxSide: number): Promise<HTMLCanvasElement> {
  const bitmap = await createImageBitmap(source);
  try {
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas browser tidak tersedia.');
    ctx.drawImage(bitmap, 0, 0, width, height);
    return canvas;
  } finally {
    bitmap.close();
  }
}

async function canvasToBlob(
  canvas: HTMLCanvasElement,
  type: string,
  quality: number
): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

async function detectTransparentBackground(file: File): Promise<boolean> {
  if (file.type === 'image/jpeg' || file.type === 'image/jpg') return false;
  try {
    const canvas = await decodeToCanvas(file, 240);
    const ctx = canvas.getContext('2d');
    if (!ctx) return false;
    const { width, height } = canvas;
    const { data } = ctx.getImageData(0, 0, width, height);

    const cornerCoords = [
      [2, 2],
      [Math.max(0, width - 3), 2],
      [2, Math.max(0, height - 3)],
      [Math.max(0, width - 3), Math.max(0, height - 3)],
    ];
    let transparentCorners = 0;
    for (const [cx, cy] of cornerCoords) {
      const a = data[(cy * width + cx) * 4 + 3];
      if (a < 30) transparentCorners++;
    }
    if (transparentCorners < 2) return false;

    let transparentPixels = 0;
    const total = width * height;
    for (let i = 3; i < data.length; i += 4) {
      if (data[i] < 128) transparentPixels++;
    }
    return transparentPixels / total >= 0.1;
  } catch {
    return false;
  }
}

export async function removePhotoBackgroundClient(
  file: File,
  onProgress?: CutoutProgressCallback
): Promise<{ blob: Blob; originalBlob: Blob | null; skippedAi: boolean }> {
  const alreadyCutout = await detectTransparentBackground(file);
  if (alreadyCutout) {
    // Cap huge already-transparent PNGs so upload always stays safely under Vercel's 4.5 MB limit
    try {
      const canvas = await decodeToCanvas(file, 1280);
      const capped = await canvasToBlob(canvas, 'image/png', 1);
      return { blob: capped || file, originalBlob: null, skippedAi: true };
    } catch {
      return { blob: file, originalBlob: null, skippedAi: true };
    }
  }

  onProgress?.('Menyiapkan foto...', 5);
  // Decode once so cutout mask and original backdrop share exact pixel dimensions & orientation
  const normalizedCanvas = await decodeToCanvas(file, 1280);
  const [preparedPng, normalizedOrigJpg] = await Promise.all([
    canvasToBlob(normalizedCanvas, 'image/png', 1),
    canvasToBlob(normalizedCanvas, 'image/jpeg', 0.88),
  ]);

  const aiInput = preparedPng || file;

  onProgress?.('Memuat model AI pemotong background...', 10);
  const { removeBackground } = await import('@imgly/background-removal');

  const resultBlob = await removeBackground(aiInput, {
    model: 'isnet_fp16',
    device: 'cpu',
    rescale: true,
    output: {
      format: 'image/png',
      quality: 1,
    },
    progress: (key, current, total) => {
      if (!onProgress) return;
      const pct = total > 0 ? Math.min(99, Math.round((current / total) * 100)) : null;
      if (key.startsWith('fetch:')) {
        onProgress(
          pct !== null ? `Mengunduh model AI (${pct}%)...` : 'Mengunduh model AI...',
          pct
        );
      } else if (key.startsWith('compute:')) {
        onProgress('AI sedang memotong background dengan rapi...', pct);
      }
    },
  });

  return {
    blob: resultBlob,
    originalBlob: normalizedOrigJpg || file,
    skippedAi: false,
  };
}
