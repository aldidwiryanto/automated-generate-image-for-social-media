'use client';

export type CutoutProgressCallback = (label: string, percent: number | null) => void;

async function decodeToCanvas(file: File, maxSide: number): Promise<HTMLCanvasElement> {
  const bitmap = await createImageBitmap(file);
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

async function prepareImageForAi(file: File): Promise<Blob> {
  try {
    const canvas = await decodeToCanvas(file, 1600);
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/png', 1)
    );
    return blob || file;
  } catch {
    return file;
  }
}

export async function removePhotoBackgroundClient(
  file: File,
  onProgress?: CutoutProgressCallback
): Promise<{ blob: Blob; skippedAi: boolean }> {
  const alreadyCutout = await detectTransparentBackground(file);
  if (alreadyCutout) {
    return { blob: file, skippedAi: true };
  }

  onProgress?.('Menyiapkan foto...', 5);
  const preparedBlob = await prepareImageForAi(file);

  onProgress?.('Memuat model AI pemotong background...', 10);
  const { removeBackground } = await import('@imgly/background-removal');

  const resultBlob = await removeBackground(preparedBlob, {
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

  return { blob: resultBlob, skippedAi: false };
}
