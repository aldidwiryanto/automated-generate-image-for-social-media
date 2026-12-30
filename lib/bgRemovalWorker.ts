import { removeBackground } from '@imgly/background-removal';

interface WorkerRequest {
  blob: Blob;
}

self.onmessage = async (event: MessageEvent<WorkerRequest>) => {
  try {
    const { blob } = event.data;
    const resultBlob = await removeBackground(blob, {
      model: 'isnet_fp16',
      device: 'cpu',
      rescale: true,
      output: {
        format: 'image/png',
        quality: 1,
      },
      progress: (key, current, total) => {
        const pct = total > 0 ? Math.min(99, Math.round((current / total) * 100)) : null;
        if (key.startsWith('fetch:')) {
          self.postMessage({
            type: 'progress',
            label: pct !== null ? `Mengunduh model AI (${pct}%)...` : 'Mengunduh model AI...',
            percent: pct,
          });
        } else if (key.startsWith('compute:')) {
          self.postMessage({
            type: 'progress',
            label: 'AI sedang memotong background dengan rapi...',
            percent: pct,
          });
        }
      },
    });

    self.postMessage({ type: 'done', blob: resultBlob });
  } catch (err) {
    self.postMessage({
      type: 'error',
      message: err instanceof Error ? err.message : 'Gagal memotong background di browser.',
    });
  }
};
