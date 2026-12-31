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

function runWorkerBackgroundRemoval(
  inputBlob: Blob,
  onProgress?: CutoutProgressCallback,
  signal?: AbortSignal
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException('Upload dibatalkan.', 'AbortError'));
      return;
    }

    const worker = new Worker(new URL('./bgRemovalWorker.ts', import.meta.url), {
      type: 'module',
    });

    const cleanup = () => {
      signal?.removeEventListener('abort', handleAbort);
      worker.terminate();
    };

    const handleAbort = () => {
      cleanup();
      reject(new DOMException('Upload dibatalkan.', 'AbortError'));
    };

    signal?.addEventListener('abort', handleAbort, { once: true });

    worker.onmessage = (
      event: MessageEvent<
        | { type: 'progress'; label: string; percent: number | null }
        | { type: 'done'; blob: Blob }
        | { type: 'error'; message: string }
      >
    ) => {
      const msg = event.data;
      if (msg.type === 'progress') {
        onProgress?.(msg.label, msg.percent);
      } else if (msg.type === 'done') {
        cleanup();
        resolve(msg.blob);
      } else if (msg.type === 'error') {
        cleanup();
        reject(new Error(msg.message));
      }
    };

    worker.onerror = (err) => {
      cleanup();
      reject(new Error(err.message || 'Worker AI gagal dijalankan.'));
    };

    worker.postMessage({ blob: inputBlob });
  });
}

export async function removePhotoBackgroundClient(
  file: File,
  onProgress?: CutoutProgressCallback,
  signal?: AbortSignal
): Promise<{ blob: Blob; originalBlob: Blob | null; skippedAi: boolean }> {
  const alreadyCutout = await detectTransparentBackground(file);
  if (alreadyCutout) {
    try {
      const canvas = await decodeToCanvas(file, 1280);
      const capped = await canvasToBlob(canvas, 'image/png', 1);
      return { blob: capped || file, originalBlob: null, skippedAi: true };
    } catch {
      return { blob: file, originalBlob: null, skippedAi: true };
    }
  }

  if (signal?.aborted) {
    throw new DOMException('Upload dibatalkan.', 'AbortError');
  }

  onProgress?.('Menyiapkan foto...', 5);
  const normalizedCanvas = await decodeToCanvas(file, 1280);
  const [preparedPng, normalizedOrigJpg] = await Promise.all([
    canvasToBlob(normalizedCanvas, 'image/png', 1),
    canvasToBlob(normalizedCanvas, 'image/jpeg', 0.88),
  ]);

  const aiInput = preparedPng || file;

  onProgress?.('Memuat model AI pemotong background...', 10);

  let resultBlob: Blob;
  if (typeof Worker !== 'undefined') {
    resultBlob = await runWorkerBackgroundRemoval(aiInput, onProgress, signal);
  } else {
    const { removeBackground } = await import('@imgly/background-removal');
    resultBlob = await removeBackground(aiInput, {
      model: 'isnet_fp16',
      device: 'cpu',
      rescale: true,
      output: { format: 'image/png', quality: 1 },
    });
  }

  return {
    blob: resultBlob,
    originalBlob: normalizedOrigJpg || file,
    skippedAi: false,
  };
}

/**
 * Prepares a user-uploaded custom poster template in the browser:
 * - Normalizes the original template cleanly (preserving exact aspect ratio for server 4:5 check)
 * - Runs the free client-side AI model in a Web Worker to detect any foreground person silhouette
 *   so the server can erase & inpaint the old person while keeping the template background intact.
 */
export async function prepareTemplateUploadClient(
  file: File,
  onProgress?: CutoutProgressCallback,
  signal?: AbortSignal
): Promise<{ originalBlob: Blob; cutoutBlob: Blob | null }> {
  if (signal?.aborted) {
    throw new DOMException('Upload dibatalkan.', 'AbortError');
  }

  onProgress?.('Membaca ukuran & rasio template...', 10);
  const origCanvas = await decodeToCanvas(file, 1350);
  const isTransparent = await detectTransparentBackground(file);
  const originalBlob =
    (await canvasToBlob(origCanvas, isTransparent ? 'image/png' : 'image/jpeg', 0.92)) || file;

  if (isTransparent) {
    return { originalBlob, cutoutBlob: null };
  }

  try {
    const aiCanvas = await decodeToCanvas(file, 900);
    const aiInput = await canvasToBlob(aiCanvas, 'image/png', 1);
    if (!aiInput) return { originalBlob, cutoutBlob: null };

    onProgress?.('Mendeteksi objek orang di template...', 25);

    let cutoutBlob: Blob;
    if (typeof Worker !== 'undefined') {
      cutoutBlob = await runWorkerBackgroundRemoval(aiInput, onProgress, signal);
    } else {
      const { removeBackground } = await import('@imgly/background-removal');
      cutoutBlob = await removeBackground(aiInput, {
        model: 'isnet_fp16',
        device: 'cpu',
        rescale: true,
        output: { format: 'image/png', quality: 1 },
      });
    }

    return { originalBlob, cutoutBlob };
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') throw err;
    // Degrade gracefully: keep full original template if AI detection is unavailable
    return { originalBlob, cutoutBlob: null };
  }
}
