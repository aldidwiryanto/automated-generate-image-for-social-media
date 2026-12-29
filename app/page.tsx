'use client';

import { useEffect, useState } from 'react';
import { getSupabaseClient } from '@/lib/supabase';

interface PostLog {
  id: string;
  post_date: string;
  city: string;
  caption: string;
  image_url: string | null;
  status: 'published' | 'failed';
  error_message: string | null;
  created_at: string;
}

export default function HomePage() {
  const [token, setToken] = useState<string | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [authMsg, setAuthMsg] = useState('');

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

  useEffect(() => {
    const supabase = getSupabaseClient();
    supabase.auth.getSession().then(({ data }) => {
      const accessToken = data.session?.access_token || null;
      setToken(accessToken);
      if (accessToken) {
        loadDashboard(accessToken);
      }
    });
  }, []);

  async function loadDashboard(accessToken: string) {
    const headers = { Authorization: `Bearer ${accessToken}` };
    const [cfgRes, logsRes] = await Promise.all([
      fetch('/api/config', { headers }),
      fetch('/api/logs', { headers }),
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

  async function handleAuth(e: React.FormEvent) {
    e.preventDefault();
    setAuthMsg('');
    const supabase = getSupabaseClient();
    const fn =
      authMode === 'login'
        ? supabase.auth.signInWithPassword({ email, password })
        : supabase.auth.signUp({ email, password });

    const { data, error } = await fn;
    if (error) {
      setAuthMsg(error.message);
      return;
    }

    if (data.session?.access_token) {
      setToken(data.session.access_token);
      loadDashboard(data.session.access_token);
    } else {
      setAuthMsg('Pendaftaran berhasil. Silakan cek email atau langsung masuk.');
    }
  }

  async function handleLogout() {
    const supabase = getSupabaseClient();
    await supabase.auth.signOut();
    setToken(null);
  }

  async function handleSaveConfig(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    setLoading(true);
    setStatusMsg('');
    try {
      const res = await fetch('/api/config', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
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
    if (!token) return;
    setLoading(true);
    setStatusMsg('');
    try {
      const res = await fetch('/api/test-connection', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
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

  async function handlePostNow() {
    if (!token) return;
    setLoading(true);
    setStatusMsg('Sedang generate caption & 1 gambar, lalu publish ke Instagram...');
    try {
      const res = await fetch('/api/post-now', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) {
        setStatusMsg(`Gagal: ${data.error}`);
      } else if (data.skipped) {
        setStatusMsg(data.message);
      } else {
        setStatusMsg(`Berhasil dipublish untuk kota ${data.city}!`);
      }
      await loadDashboard(token);
    } finally {
      setLoading(false);
    }
  }

  if (!token) {
    return (
      <main className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-6">
        <form onSubmit={handleAuth} className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-4">
          <h1 className="text-xl font-bold">Auto-Post Sosmed &amp; Image Studio</h1>
          <p className="text-sm text-slate-400">Masuk untuk mengatur koneksi Meta Developers, topik konten, dan jadwal otomatis 1x/hari.</p>
          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-sm"
          />
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-sm"
          />
          <button
            type="submit"
            className="w-full rounded-lg bg-blue-600 hover:bg-blue-500 py-2 text-sm font-semibold"
          >
            {authMode === 'login' ? 'Masuk' : 'Daftar Akun'}
          </button>
          <button
            type="button"
            onClick={() => setAuthMode(authMode === 'login' ? 'register' : 'login')}
            className="w-full text-xs text-slate-400 hover:text-slate-200"
          >
            {authMode === 'login' ? 'Belum punya akun? Daftar' : 'Sudah punya akun? Masuk'}
          </button>
          {authMsg && <p className="text-xs text-amber-400">{authMsg}</p>}
        </form>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 p-6 md:p-10">
      <div className="max-w-4xl mx-auto space-y-6">
        <header className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div>
            <h1 className="text-2xl font-bold">Auto-Post Sosmed &amp; Image Studio</h1>
            <p className="text-sm text-slate-400">Generate 1 gambar &amp; 1 caption otomatis per hari dengan rotasi kota.</p>
          </div>
          <button onClick={handleLogout} className="rounded-lg border border-slate-700 px-3 py-1.5 text-sm hover:bg-slate-800">
            Keluar
          </button>
        </header>

        {statusMsg && (
          <div className="rounded-lg border border-blue-800 bg-blue-950/60 px-4 py-3 text-sm text-blue-200">
            {statusMsg}
          </div>
        )}

        <form onSubmit={handleSaveConfig} className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-5">
          <h2 className="text-lg font-semibold">1. Kredensial Akses (Tanpa Coding)</h2>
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
              onClick={handleTestMeta}
              disabled={loading}
              className="rounded-lg border border-slate-700 hover:bg-slate-800 px-4 py-2 text-sm font-semibold disabled:opacity-50"
            >
              Test Koneksi Meta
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

        <section className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-4">
          <h2 className="text-lg font-semibold">Riwayat Auto-Post (Limit 1 Gambar/Hari)</h2>
          {logs.length === 0 ? (
            <p className="text-sm text-slate-400">Belum ada riwayat posting.</p>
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
                  <div className="space-y-1 text-sm flex-1">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-slate-200">{log.city} · {log.post_date}</span>
                      <span className={`text-xs px-2 py-0.5 rounded-full ${log.status === 'published' ? 'bg-emerald-950 text-emerald-300 border border-emerald-800' : 'bg-rose-950 text-rose-300 border border-rose-800'}`}>
                        {log.status === 'published' ? 'Terpublish' : 'Gagal'}
                      </span>
                    </div>
                    <p className="text-slate-300 whitespace-pre-line">{log.caption}</p>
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
