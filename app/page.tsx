'use client';

import { useEffect, useState } from 'react';

interface ImageLog {
  id: string;
  post_date: string;
  image_prompt: string;
  image_url: string | null;
  status: string;
  created_at: string;
}

const TOPIC_PRESETS = [
  'Tips bisnis digital dan pemasaran online',
  'Strategi promosi UMKM agar makin dikenal',
  'Panduan membangun brand yang dipercaya pelanggan',
  'Optimasi konten media sosial untuk meningkatkan penjualan',
  'Ide layanan kreatif untuk bisnis lokal di era digital',
  'Pentingnya website profesional untuk pertumbuhan usaha',
  'Tips melayani pelanggan online dengan cepat dan ramah',
  'Cara memanfaatkan tren digital untuk menjangkau pasar baru',
];

const STYLE_PRESETS = [
  'Modern minimalist editorial illustration, clean lighting, high contrast',
  'Isometric 3D clay render, soft studio lighting, sleek pastel palette',
  'Vibrant flat vector illustration, bold geometric shapes, crisp composition',
  'Premium commercial studio photography aesthetic, soft shadows, clean background',
  'Warm modern magazine collage style, subtle grain texture, balanced layout',
  'Sleek futuristic glassmorphism aesthetic, subtle blue and teal glow, minimalist',
  'Clean Scandinavian lifestyle illustration, airy composition, natural tones',
  'Bold minimalist poster art, sharp focal object, negative space',
];

function pickDifferent(list: string[], current: string): string {
  const options = list.filter((item) => item !== current);
  const pool = options.length > 0 ? options : list;
  return pool[Math.floor(Math.random() * pool.length)];
}

export default function HomePage() {
  const [contentTopic, setContentTopic] = useState('Tips bisnis digital dan pemasaran online');
  const [imageStyle, setImageStyle] = useState(
    'Modern minimalist editorial illustration, clean lighting, high contrast'
  );
  const [autoGenerateEnabled, setAutoGenerateEnabled] = useState(true);
  const [statusMsg, setStatusMsg] = useState('');
  const [loading, setLoading] = useState(false);
  const [images, setImages] = useState<ImageLog[]>([]);
  const [latestPreview, setLatestPreview] = useState<{
    date: string;
    imageUrl: string | null;
    imageDataUrl: string;
    prompt: string;
  } | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    const [cfgRes, logsRes] = await Promise.all([
      fetch('/api/config'),
      fetch('/api/logs'),
    ]);

    if (cfgRes.ok) {
      const { config } = await cfgRes.json();
      if (config) {
        if (config.content_topic) setContentTopic(config.content_topic);
        if (config.image_style) setImageStyle(config.image_style);
        setAutoGenerateEnabled(Boolean(config.auto_post_enabled));
      }
    }

    if (logsRes.ok) {
      const { logs } = await logsRes.json();
      setImages((logs || []).filter((l: ImageLog) => Boolean(l.image_url)));
    }
  }

  async function handleSaveConfig(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setStatusMsg('');
    try {
      const res = await fetch('/api/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content_topic: contentTopic,
          image_style: imageStyle,
          auto_post_enabled: autoGenerateEnabled,
        }),
      });
      const data = await res.json();
      setStatusMsg(res.ok ? 'Pengaturan visual berhasil disimpan.' : data.error || 'Gagal menyimpan.');
    } finally {
      setLoading(false);
    }
  }

  async function handleGenerateImage() {
    setLoading(true);
    setStatusMsg('Sedang generate gambar baru (gratis via Pollinations.ai)...');
    try {
      const res = await fetch('/api/generate-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content_topic: contentTopic,
          image_style: imageStyle,
          enforce_daily_limit: false,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatusMsg(`Gagal generate gambar: ${data.error}`);
        return;
      }
      setLatestPreview({
        date: data.date,
        imageUrl: data.imageUrl,
        imageDataUrl: data.imageDataUrl,
        prompt: data.imagePrompt,
      });
      setStatusMsg('Gambar berhasil dibuat dan disimpan ke Supabase Storage!');
      await loadData();
    } finally {
      setLoading(false);
    }
  }

  async function handleCopy(text: string, label: string) {
    try {
      await navigator.clipboard.writeText(text);
      setStatusMsg(`${label} berhasil disalin!`);
    } catch {
      setStatusMsg(`Gagal menyalin ${label}.`);
    }
  }

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 p-6 md:p-10">
      <div className="max-w-4xl mx-auto space-y-6">
        <header className="border-b border-slate-800 pb-4">
          <h1 className="text-2xl font-bold">Auto-Generate Image Studio</h1>
          <p className="text-sm text-slate-400">
            Mesin generate image otomatis 1x/hari siap diintegrasikan ke sistem auto-post.
          </p>
        </header>

        {statusMsg && (
          <div className="rounded-lg border border-blue-800 bg-blue-950/60 px-4 py-3 text-sm text-blue-200">
            {statusMsg}
          </div>
        )}

        <form
          onSubmit={handleSaveConfig}
          className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-semibold">1. Pengaturan Visual Gambar</h2>
            <button
              type="button"
              onClick={() => {
                setContentTopic((prev) => pickDifferent(TOPIC_PRESETS, prev));
                setImageStyle((prev) => pickDifferent(STYLE_PRESETS, prev));
                setStatusMsg('Topik & gaya visual berhasil diacak!');
              }}
              className="rounded-lg border border-indigo-700/80 text-indigo-200 hover:bg-indigo-950/60 px-3 py-1.5 text-xs font-semibold"
            >
              Acak Topik &amp; Gaya
            </button>
          </div>
          <label className="block space-y-1 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-slate-300">Topik / Objek Gambar</span>
              <button
                type="button"
                onClick={() => setContentTopic((prev) => pickDifferent(TOPIC_PRESETS, prev))}
                className="text-xs text-blue-400 hover:text-blue-300"
              >
                Acak Topik
              </button>
            </div>
            <input
              type="text"
              value={contentTopic}
              onChange={(e) => setContentTopic(e.target.value)}
              placeholder="Contoh: Tips bisnis digital dan pemasaran online"
              className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-sm"
            />
          </label>
          <label className="block space-y-1 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-slate-300">Gaya Visual (Style Prompt)</span>
              <button
                type="button"
                onClick={() => setImageStyle((prev) => pickDifferent(STYLE_PRESETS, prev))}
                className="text-xs text-blue-400 hover:text-blue-300"
              >
                Acak Gaya
              </button>
            </div>
            <input
              type="text"
              value={imageStyle}
              onChange={(e) => setImageStyle(e.target.value)}
              placeholder="Contoh: Modern minimalist editorial illustration, clean lighting"
              className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-sm"
            />
          </label>
          <label className="flex items-center gap-2 text-sm text-slate-300">
            <input
              type="checkbox"
              checked={autoGenerateEnabled}
              onChange={(e) => setAutoGenerateEnabled(e.target.checked)}
            />
            Aktifkan Auto-Generate Terjadwal (maks. 1 gambar/hari jam 09:00 WIB)
          </label>
          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="submit"
              disabled={loading}
              className="rounded-lg bg-blue-600 hover:bg-blue-500 px-4 py-2 text-sm font-semibold disabled:opacity-50"
            >
              Simpan Pengaturan
            </button>
            <button
              type="button"
              onClick={handleGenerateImage}
              disabled={loading}
              className="rounded-lg bg-emerald-600 hover:bg-emerald-500 px-4 py-2 text-sm font-semibold disabled:opacity-50"
            >
              Generate Gambar Sekarang
            </button>
          </div>
        </form>

        {latestPreview && (
          <section className="bg-slate-900 border border-emerald-800/70 rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Hasil Generate Terbaru · {latestPreview.date}</h2>
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-950 text-emerald-300 border border-emerald-800">
                Tersimpan
              </span>
            </div>
            <div className="flex flex-col md:flex-row gap-5">
              <img
                src={latestPreview.imageDataUrl}
                alt="Hasil generate terbaru"
                className="w-full md:w-64 h-64 rounded-lg object-cover border border-slate-800 shrink-0"
              />
              <div className="flex flex-col justify-between gap-4 flex-1 text-sm">
                <p className="text-slate-300">{latestPreview.prompt}</p>
                <div className="flex flex-wrap gap-2">
                  {latestPreview.imageUrl && (
                    <button
                      type="button"
                      onClick={() => handleCopy(latestPreview.imageUrl!, 'URL gambar')}
                      className="rounded-lg border border-slate-700 hover:bg-slate-800 px-3 py-1.5 text-xs font-semibold"
                    >
                      Copy URL Gambar
                    </button>
                  )}
                  <a
                    href={latestPreview.imageUrl || latestPreview.imageDataUrl}
                    download={`generated-${latestPreview.date}.jpg`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-lg bg-slate-800 hover:bg-slate-700 px-3 py-1.5 text-xs font-semibold"
                  >
                    Download Gambar
                  </a>
                </div>
              </div>
            </div>
          </section>
        )}

        <section className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-4">
          <h2 className="text-lg font-semibold">2. Galeri &amp; Riwayat Gambar</h2>
          {images.length === 0 ? (
            <p className="text-sm text-slate-400">Belum ada gambar yang di-generate.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {images.map((img) => (
                <div
                  key={img.id}
                  className="border border-slate-800 rounded-lg overflow-hidden bg-slate-950/60 flex flex-col"
                >
                  <img
                    src={img.image_url!}
                    alt={`Gambar ${img.post_date}`}
                    className="w-full aspect-square object-cover"
                  />
                  <div className="p-3 space-y-2 text-xs flex-1 flex flex-col justify-between">
                    <div>
                      <p className="font-semibold text-slate-200">{img.post_date}</p>
                      <p className="text-slate-400 line-clamp-2 mt-0.5">{img.image_prompt}</p>
                    </div>
                    <div className="flex gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => handleCopy(img.image_url!, 'URL gambar')}
                        className="flex-1 rounded border border-slate-700 hover:bg-slate-800 py-1"
                      >
                        Copy URL
                      </button>
                      <a
                        href={img.image_url!}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex-1 text-center rounded bg-slate-800 hover:bg-slate-700 py-1"
                      >
                        Buka
                      </a>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
