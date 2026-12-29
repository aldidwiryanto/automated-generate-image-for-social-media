'use client';

import { useEffect, useState } from 'react';

interface PostLog {
  id: string;
  post_date: string;
  city: string;
  caption: string;
  image_url: string | null;
  status: 'published' | 'failed' | 'draft';
  error_message: string | null;
  created_at: string;
}

export default function HomePage() {
  const [metaToken, setMetaToken] = useState('');
  const [igUserId, setIgUserId] = useState('');
  const [geminiKey, setGeminiKey] = useState('');
  const [contentTopic, setContentTopic] = useState('Tips bisnis digital dan pemasaran online');
  const [imageStyle, setImageStyle] = useState('Modern minimalist editorial illustration, clean lighting');
  const [cities, setCities] = useState('Mataram, Mamuju, Denpasar, Makassar, Surabaya');
  const [autoPostEnabled, setAutoPostEnabled] = useState(true);

  const [statusMsg, setStatusMsg] = useState('');
  const [loading, setLoading] = useState(false);
  const [logs, setLogs] = useState<PostLog[]>([]);
  const [preview, setPreview] = useState<{ city: string; caption: string; imageDataUrl: string } | null>(null);

  useEffect(() => {
    loadDashboard();
  }, []);

  async function loadDashboard() {
    const [cfgRes, logsRes] = await Promise.all([
      fetch('/api/config'),
      fetch('/api/logs'),
    ]);

    if (cfgRes.ok) {
      const { config } = await cfgRes.json();
      if (config) {
        setMetaToken(config.meta_access_token || '');
        setIgUserId(config.ig_user_id || '');
        setGeminiKey(config.gemini_api_key || '');
        setContentTopic(config.content_topic || '');
        setImageStyle(config.image_style || '');
        setCities(config.cities || '');
        setAutoPostEnabled(Boolean(config.auto_post_enabled));
      }
    }

    if (logsRes.ok) {
      const { logs: data } = await logsRes.json();
      setLogs(data || []);
    }
  }

  async function handleSaveConfig(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setStatusMsg('');
    try {
      const res = await fetch('/api/config', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          meta_access_token: metaToken,
          ig_user_id: igUserId,
          gemini_api_key: geminiKey,
          content_topic: contentTopic,
          image_style: imageStyle,
          cities,
          auto_post_enabled: autoPostEnabled,
        }),
      });
      const data = await res.json();
      setStatusMsg(res.ok ? 'Pengaturan berhasil disimpan.' : data.error || 'Gagal menyimpan.');
    } finally {
      setLoading(false);
    }
  }

  async function handleTestMeta() {
    setLoading(true);
    setStatusMsg('');
    try {
      const res = await fetch('/api/test-connection', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ meta_access_token: metaToken, ig_user_id: igUserId }),
      });
      const data = await res.json();
      setStatusMsg(
        data.ok
          ? `Terhubung ke Instagram @${data.username || data.id}!`
          : `Koneksi gagal: ${data.error}`
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleDetectIg() {
    setLoading(true);
    setStatusMsg('Mencari Instagram Business Account ID dari token Meta...');
    try {
      const res = await fetch('/api/detect-ig', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ meta_access_token: metaToken }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setStatusMsg(`Deteksi gagal: ${data.error}`);
        return;
      }
      const first = data.accounts[0];
      setIgUserId(first.igUserId);
      setStatusMsg(
        `Berhasil menemukan ID Instagram: ${first.igUserId}${first.username ? ` (@${first.username})` : ''} dari Page "${first.pageName}". Klik Simpan Pengaturan untuk menyimpan.`
      );
    } finally {
      setLoading(false);
    }
  }

  async function handlePreviewGenerate() {
    setLoading(true);
    setPreview(null);
    setStatusMsg('Sedang generate preview 1 caption & 1 gambar dari Google Gemini...');
    try {
      const res = await fetch('/api/preview-generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          gemini_api_key: geminiKey,
          content_topic: contentTopic,
          image_style: imageStyle,
          cities,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatusMsg(`Preview gagal: ${data.error}`);
        return;
      }
      setPreview({
        city: data.city,
        caption: data.caption,
        imageDataUrl: data.imageDataUrl,
      });
      setStatusMsg(`Preview berhasil dibuat & disimpan sebagai Draft untuk kota ${data.city}!`);
      await loadDashboard();
    } finally {
      setLoading(false);
    }
  }

  async function handleCopyCaption(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setStatusMsg('Caption berhasil disalin ke clipboard!');
    } catch {
      setStatusMsg('Gagal menyalin caption. Silakan blok dan salin manual.');
    }
  }

  function handleDownloadImage(src: string, filename: string) {
    const a = document.createElement('a');
    a.href = src;
    a.download = filename;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  async function handlePostNow() {
    setLoading(true);
    setStatusMsg('Sedang generate caption & 1 gambar, lalu publish ke Instagram...');
    try {
      const res = await fetch('/api/post-now', {
        method: 'POST',
      });
      const data = await res.json();
      if (!res.ok) {
        setStatusMsg(`Gagal: ${data.error}`);
      } else if (data.skipped) {
        setStatusMsg(data.message);
      } else {
        setStatusMsg(`Berhasil dipublish untuk kota ${data.city}!`);
      }
      await loadDashboard();
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 p-6 md:p-10">
      <div className="max-w-4xl mx-auto space-y-6">
        <header className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div>
            <h1 className="text-2xl font-bold">Auto-Post Sosmed &amp; Image Studio</h1>
            <p className="text-sm text-slate-400">Generate 1 gambar &amp; 1 caption otomatis per hari dengan rotasi kota.</p>
          </div>
        </header>

        {statusMsg && (
          <div className="rounded-lg border border-blue-800 bg-blue-950/60 px-4 py-3 text-sm text-blue-200">
            {statusMsg}
          </div>
        )}

        <form onSubmit={handleSaveConfig} className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-5">
          <h2 className="text-lg font-semibold">1. Kredensial Akses</h2>
          <div className="grid gap-4 md:grid-cols-2">
            <label className="block space-y-1 text-sm md:col-span-2">
              <span className="text-slate-300">Meta Developers Access Token</span>
              <input
                type="password"
                value={metaToken}
                onChange={(e) => setMetaToken(e.target.value)}
                placeholder="EAAG..."
                className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-sm"
              />
            </label>
            <label className="block space-y-1 text-sm">
              <span className="text-slate-300">Instagram Business Account ID</span>
              <input
                type="text"
                value={igUserId}
                onChange={(e) => setIgUserId(e.target.value)}
                placeholder="17841400..."
                className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-sm"
              />
            </label>
            <label className="block space-y-1 text-sm">
              <span className="text-slate-300">Google Gemini API Key (Gratis)</span>
              <input
                type="password"
                value={geminiKey}
                onChange={(e) => setGeminiKey(e.target.value)}
                placeholder="AIza..."
                className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-sm"
              />
            </label>
          </div>

          <h2 className="text-lg font-semibold pt-2">2. Pengaturan Konten &amp; Gambar</h2>
          <div className="grid gap-4">
            <label className="block space-y-1 text-sm">
              <span className="text-slate-300">Topik Konten</span>
              <input
                type="text"
                value={contentTopic}
                onChange={(e) => setContentTopic(e.target.value)}
                className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-sm"
              />
            </label>
            <label className="block space-y-1 text-sm">
              <span className="text-slate-300">Gaya Visual Gambar</span>
              <input
                type="text"
                value={imageStyle}
                onChange={(e) => setImageStyle(e.target.value)}
                className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-sm"
              />
            </label>
            <label className="block space-y-1 text-sm">
              <span className="text-slate-300">Daftar Kota Bergantian (pisahkan dengan koma)</span>
              <input
                type="text"
                value={cities}
                onChange={(e) => setCities(e.target.value)}
                className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-sm"
              />
            </label>
            <label className="flex items-center gap-2 text-sm text-slate-300">
              <input
                type="checkbox"
                checked={autoPostEnabled}
                onChange={(e) => setAutoPostEnabled(e.target.checked)}
              />
              Aktifkan Auto-Post Terjadwal (1x/hari jam 09:00 WIB)
            </label>
          </div>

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
              onClick={handleDetectIg}
              disabled={loading}
              className="rounded-lg border border-blue-700 text-blue-200 hover:bg-blue-950/60 px-4 py-2 text-sm font-semibold disabled:opacity-50"
            >
              Ambil ID Instagram Otomatis
            </button>
            <button
              type="button"
              onClick={handleTestMeta}
              disabled={loading}
              className="rounded-lg border border-slate-700 hover:bg-slate-800 px-4 py-2 text-sm font-semibold disabled:opacity-50"
            >
              Test Koneksi Meta
            </button>
            <button
              type="button"
              onClick={handlePreviewGenerate}
              disabled={loading}
              className="rounded-lg bg-indigo-600 hover:bg-indigo-500 px-4 py-2 text-sm font-semibold disabled:opacity-50"
            >
              Preview Generate (Tanpa Post IG)
            </button>
            <button
              type="button"
              onClick={handlePostNow}
              disabled={loading}
              className="rounded-lg bg-emerald-600 hover:bg-emerald-500 px-4 py-2 text-sm font-semibold disabled:opacity-50"
            >
              Generate &amp; Post Sekarang
            </button>
          </div>
        </form>

        {preview && (
          <section className="bg-slate-900 border border-indigo-800/70 rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-semibold">Hasil Preview Generate · {preview.city}</h2>
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-indigo-950 text-indigo-300 border border-indigo-800">
                Draft / Preview
              </span>
            </div>
            <div className="flex flex-col md:flex-row gap-5">
              <img
                src={preview.imageDataUrl}
                alt={`Preview ${preview.city}`}
                className="w-full md:w-64 h-64 rounded-lg object-cover border border-slate-800 shrink-0"
              />
              <div className="flex flex-col justify-between gap-4 flex-1">
                <p className="text-sm text-slate-200 whitespace-pre-line">{preview.caption}</p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleCopyCaption(preview.caption)}
                    className="rounded-lg border border-slate-700 hover:bg-slate-800 px-3 py-1.5 text-xs font-semibold"
                  >
                    Copy Caption
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleDownloadImage(
                        preview.imageDataUrl,
                        `konten-${preview.city.toLowerCase().replace(/\s+/g, '-')}.jpg`
                      )
                    }
                    className="rounded-lg bg-slate-800 hover:bg-slate-700 px-3 py-1.5 text-xs font-semibold"
                  >
                    Download Gambar
                  </button>
                </div>
              </div>
            </div>
          </section>
        )}

        <section className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-4">
          <h2 className="text-lg font-semibold">Riwayat Generate &amp; Auto-Post</h2>
          {logs.length === 0 ? (
            <p className="text-sm text-slate-400">Belum ada riwayat generate atau posting.</p>
          ) : (
            <div className="space-y-3">
              {logs.map((log) => (
                <div key={log.id} className="flex flex-col md:flex-row gap-4 border border-slate-800 rounded-lg p-4 bg-slate-950/60">
                  {log.image_url && (
                    <img
                      src={log.image_url}
                      alt={log.city}
                      className="w-24 h-24 rounded-lg object-cover border border-slate-800 shrink-0"
                    />
                  )}
                  <div className="space-y-2 text-sm flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-slate-200">{log.city} · {log.post_date}</span>
                      <span
                        className={`text-xs px-2 py-0.5 rounded-full border ${
                          log.status === 'published'
                            ? 'bg-emerald-950 text-emerald-300 border-emerald-800'
                            : log.status === 'draft'
                            ? 'bg-indigo-950 text-indigo-300 border-indigo-800'
                            : 'bg-rose-950 text-rose-300 border-rose-800'
                        }`}
                      >
                        {log.status === 'published' ? 'Terpublish' : log.status === 'draft' ? 'Draft' : 'Gagal'}
                      </span>
                    </div>
                    <p className="text-slate-300 whitespace-pre-line">{log.caption}</p>
                    <div className="flex flex-wrap gap-2 pt-1">
                      {log.caption && log.caption !== '-' && (
                        <button
                          type="button"
                          onClick={() => handleCopyCaption(log.caption)}
                          className="rounded border border-slate-700 hover:bg-slate-800 px-2.5 py-1 text-xs"
                        >
                          Copy Caption
                        </button>
                      )}
                      {log.image_url && (
                        <a
                          href={log.image_url}
                          download={`konten-${log.city.toLowerCase().replace(/\s+/g, '-')}-${log.post_date}.jpg`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="rounded border border-slate-700 hover:bg-slate-800 px-2.5 py-1 text-xs"
                        >
                          Buka / Download Gambar
                        </a>
                      )}
                    </div>
                    {log.error_message && <p className="text-xs text-rose-400">{log.error_message}</p>}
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
