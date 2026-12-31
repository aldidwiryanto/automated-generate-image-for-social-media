'use client';

import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import {
  AnimatedEyeButton,
  GlideTabs,
  HoldToConfirmButton,
  LiquidHeartButton,
  MagneticButton,
  OriginAwareMenu,
  ProgressMorphButton,
  type ProgressMorphStatus,
  SearchExpand,
  SkeletonImage,
  SquashToggle,
  VelocityTiltHourSlider,
} from '@/components/UiMotion';
import {
  prepareTemplateUploadClient,
  removePhotoBackgroundClient,
} from '@/lib/clientBackgroundRemoval';
import {
  CAPTION_PRESETS,
  DAILY_IMAGE_LIMIT,
  DEFAULT_CITIES,
  DEFAULT_POSTER_META,
  LEGACY_DEFAULT_SPEAKER_1,
  POSTER_FIELD_PRESETS,
  POSTER_RANDOM_FIELDS,
  type CustomPosterTemplate,
  type PosterMeta,
  type PosterRandomField,
  type PosterTemplateId,
  STYLE_PRESETS,
  TOPIC_PRESETS,
  applyCityHashtag,
  pickDifferent,
  pickRandom,
} from '@/lib/presets';
import { getSupabaseClient } from '@/lib/supabase';

interface ImageLog {
  id: string;
  post_date: string;
  city?: string;
  caption?: string;
  image_prompt: string;
  image_url: string | null;
  status: string;
  created_at: string;
}

function getTodayDateWIB(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

function formatTimeWIB(iso?: string): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const hhmm = new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
    .format(date)
    .replace('.', ':');
  return `${hhmm} WIB`;
}

export default function HomePage() {
  const [authReady, setAuthReady] = useState(false);
  const [configLoaded, setConfigLoaded] = useState(false);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | null>(null);

  // Login UI state
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [authLoading, setAuthLoading] = useState(false);
  const [authMsg, setAuthMsg] = useState('');
  const [authKind, setAuthKind] = useState<'ok' | 'err' | 'info'>('err');

  // Dashboard state
  const [contentTopic, setContentTopic] = useState(TOPIC_PRESETS[0]);
  const [imageStyle, setImageStyle] = useState(STYLE_PRESETS[0]);
  const [autoGenerateEnabled, setAutoGenerateEnabled] = useState(true);
  const [scheduleHour, setScheduleHour] = useState(9);
  const [posterMeta, setPosterMeta] = useState<PosterMeta>(DEFAULT_POSTER_META);
  const [metaToken, setMetaToken] = useState('');
  const [igUserId, setIgUserId] = useState('');
  const [geminiKey, setGeminiKey] = useState('');
  const [igCaption, setIgCaption] = useState(CAPTION_PRESETS[0]);
  const [statusMsg, setStatusMsg] = useState('');
  const [statusKind, setStatusKind] = useState<'ok' | 'info' | 'err'>('info');
  const [loading, setLoading] = useState(false);
  const [genProgressStatus, setGenProgressStatus] = useState<ProgressMorphStatus>('idle');
  const genDoneTimerRef = useRef<number | null>(null);
  const [gallerySearch, setGallerySearch] = useState('');
  const [galleryFilter, setGalleryFilter] = useState<'all' | 'favorites'>('all');
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const [uploadingSpeaker, setUploadingSpeaker] = useState(false);
  const [speakerUploadNote, setSpeakerUploadNote] = useState('');
  const [uploadingSpeaker2, setUploadingSpeaker2] = useState(false);
  const [speaker2UploadNote, setSpeaker2UploadNote] = useState('');
  const [uploadingTemplate, setUploadingTemplate] = useState(false);
  const [templateUploadNote, setTemplateUploadNote] = useState('');
  const [spinningField, setSpinningField] = useState<PosterRandomField | null>(null);
  const configLoadedRef = useRef(false);
  const lastSavedSnapshotRef = useRef('');
  const posterMetaRef = useRef<PosterMeta>(DEFAULT_POSTER_META);
  const uploadRunIdRef = useRef(0);
  const uploadAbortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    posterMetaRef.current = posterMeta;
  }, [posterMeta]);
  const [images, setImages] = useState<ImageLog[]>([]);
  const [isDark, setIsDark] = useState(false);
  const [todayWIB, setTodayWIB] = useState('');
  const [latestPreview, setLatestPreview] = useState<{
    date: string;
    city?: string;
    caption: string;
    imageUrl: string | null;
    imageDataUrl: string;
    prompt: string;
  } | null>(null);

  useEffect(() => {
    setTodayWIB(getTodayDateWIB());
    const savedTheme = localStorage.getItem('studio-theme');
    const dark = savedTheme === 'dark';
    setIsDark(dark);
    document.documentElement.classList.toggle('dark', dark);
    try {
      const savedFavs = JSON.parse(localStorage.getItem('studio-favorite-images') || '[]');
      if (Array.isArray(savedFavs)) {
        setFavoriteIds(savedFavs.filter((item): item is string => typeof item === 'string'));
      }
    } catch {
      // ignore corrupted localStorage value
    }

    const supabase = getSupabaseClient();

    const params = new URLSearchParams(window.location.search);
    const urlError = params.get('error_description') || params.get('error');
    if (urlError) {
      setAuthKind('err');
      setAuthMsg(`Login Google gagal: ${decodeURIComponent(urlError)}`);
      window.history.replaceState({}, '', window.location.pathname);
    }

    const cleanTrailingHash = () => {
      if (window.location.href.endsWith('#')) {
        window.history.replaceState({}, '', window.location.pathname + window.location.search);
      }
    };

    const code = params.get('code');
    const initSession = async () => {
      if (code) {
        const { data, error } = await supabase.auth.exchangeCodeForSession(code);
        window.history.replaceState({}, '', window.location.pathname);
        if (error) {
          setAuthKind('err');
          setAuthMsg(`Login Google gagal: ${error.message}`);
          setAuthReady(true);
          return;
        }
        const token = data.session?.access_token || null;
        setAccessToken(token);
        setUserEmail(data.session?.user?.email || null);
        setAuthReady(true);
        if (token) await loadData(token);
        return;
      }

      const { data } = await supabase.auth.getSession();
      cleanTrailingHash();
      const token = data.session?.access_token || null;
      setAccessToken(token);
      setUserEmail(data.session?.user?.email || null);
      setAuthReady(true);
      if (token) {
        await loadData(token);
      }
    };

    initSession();

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      cleanTrailingHash();
      const token = session?.access_token || null;
      setAccessToken(token);
      setUserEmail(session?.user?.email || null);
      if (token) {
        loadData(token);
      }
    });

    return () => {
      listener.subscription.unsubscribe();
      if (genDoneTimerRef.current) window.clearTimeout(genDoneTimerRef.current);
    };
  }, []);

  function toggleFavorite(id: string) {
    setFavoriteIds((prev) => {
      const next = prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id];
      try {
        localStorage.setItem('studio-favorite-images', JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
  }

  function toggleTheme(e?: React.MouseEvent<HTMLButtonElement>) {
    const next = !isDark;
    const applyTheme = () => {
      flushSync(() => {
        setIsDark(next);
      });
      document.documentElement.classList.toggle('dark', next);
      localStorage.setItem('studio-theme', next ? 'dark' : 'light');
    };

    const doc = document as Document & {
      startViewTransition?: (cb: () => void) => {
        ready: Promise<void>;
        finished: Promise<void>;
      };
    };

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (!doc.startViewTransition || prefersReduced || !e?.currentTarget) {
      applyTheme();
      return;
    }

    const rect = e.currentTarget.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const endRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );

    document.documentElement.classList.add('theme-transitioning');
    const transition = doc.startViewTransition(() => {
      applyTheme();
    });

    transition.ready
      .then(() => {
        document.documentElement.animate(
          {
            clipPath: [
              `circle(0px at ${x}px ${y}px)`,
              `circle(${endRadius}px at ${x}px ${y}px)`,
            ],
          },
          {
            duration: 580,
            easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
            pseudoElement: '::view-transition-new(root)',
          }
        );
      })
      .catch(() => {
        // Fallback safely if transition is interrupted
      });

    transition.finished
      .catch(() => {
        // Ignore abort on rapid re-toggle
      })
      .finally(() => {
        document.documentElement.classList.remove('theme-transitioning');
      });
  }

  function authHeaders(tokenOverride?: string | null): HeadersInit {
    const token = tokenOverride ?? accessToken;
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;
    return headers;
  }

  function notify(msg: string, kind: 'ok' | 'info' | 'err' = 'info') {
    setStatusMsg(msg);
    setStatusKind(kind);
  }

  async function loadData(tokenOverride?: string | null) {
    const headers = authHeaders(tokenOverride);
    const [cfgRes, logsRes] = await Promise.all([
      fetch('/api/config', { headers }),
      fetch('/api/logs', { headers }),
    ]);

    if (cfgRes.ok) {
      const { config } = await cfgRes.json();
      if (config) {
        const nextTopic = pickDifferent(TOPIC_PRESETS, config.content_topic || '');
        const nextStyle = pickDifferent(STYLE_PRESETS, config.image_style || '');
        const nextGemini = config.gemini_api_key || '';
        const nextAuto = Boolean(config.auto_post_enabled);
        const nextHour =
          config.schedule_hour !== undefined && config.schedule_hour !== null
            ? Number(config.schedule_hour)
            : 9;
        let nextMeta: PosterMeta = DEFAULT_POSTER_META;
        if (config.poster_meta && typeof config.poster_meta === 'object') {
          nextMeta = { ...DEFAULT_POSTER_META, ...config.poster_meta };
          if (!nextMeta.narasumber_1 || nextMeta.narasumber_1.trim() === LEGACY_DEFAULT_SPEAKER_1) {
            nextMeta.narasumber_1 = DEFAULT_POSTER_META.narasumber_1;
          }
          if (nextMeta.random_fields) {
            const randomized: PosterMeta = { ...nextMeta };
            for (const field of POSTER_RANDOM_FIELDS) {
              if (nextMeta.random_fields[field]) {
                randomized[field] = pickDifferent(
                  POSTER_FIELD_PRESETS[field],
                  String(nextMeta[field] || '')
                );
              }
            }
            nextMeta = randomized;
          }
        }

        setContentTopic(nextTopic);
        setImageStyle(nextStyle);
        const cityList = String(config.cities || DEFAULT_CITIES.join(', '))
          .split(',')
          .map((c) => c.trim())
          .filter(Boolean);
        const activeCity = pickRandom(cityList.length > 0 ? cityList : DEFAULT_CITIES);
        if (nextMeta.caption_mode === 'manual' && (nextMeta.default_caption || '').trim()) {
          setIgCaption(applyCityHashtag(nextMeta.default_caption!, activeCity));
        } else {
          setIgCaption((prev) => pickDifferent(CAPTION_PRESETS, prev));
        }
        if (config.meta_access_token) setMetaToken(config.meta_access_token);
        if (config.ig_user_id) setIgUserId(config.ig_user_id);
        if (config.gemini_api_key) setGeminiKey(config.gemini_api_key);
        setScheduleHour(nextHour);
        setPosterMeta(nextMeta);
        setAutoGenerateEnabled(nextAuto);

        lastSavedSnapshotRef.current = JSON.stringify({
          content_topic: nextTopic,
          image_style: nextStyle,
          gemini_api_key: nextGemini,
          auto_post_enabled: nextAuto,
          schedule_hour: nextHour,
          poster_meta: nextMeta,
        });
      }
      configLoadedRef.current = true;
    }

    if (logsRes.ok) {
      const { logs } = await logsRes.json();
      setImages((logs || []).filter((l: ImageLog) => Boolean(l.image_url)));
    }

    setConfigLoaded(true);
  }

  async function handleAuthSubmit(e: React.FormEvent) {
    e.preventDefault();
    setAuthLoading(true);
    setAuthMsg('');
    try {
      const supabase = getSupabaseClient();
      if (authMode === 'login') {
        const { data, error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) {
          setAuthKind('err');
          setAuthMsg(error.message);
          return;
        }
        if (data.session?.access_token) {
          setAccessToken(data.session.access_token);
          setUserEmail(data.session.user?.email || null);
          await loadData(data.session.access_token);
        }
      } else {
        const { data, error } = await supabase.auth.signUp({ email, password });
        if (error) {
          setAuthKind('err');
          setAuthMsg(error.message);
          return;
        }
        if (data.session?.access_token) {
          setAccessToken(data.session.access_token);
          setUserEmail(data.session.user?.email || null);
          await loadData(data.session.access_token);
        } else {
          setAuthKind('ok');
          setAuthMsg('Pendaftaran berhasil! Silakan cek email untuk verifikasi atau langsung masuk.');
        }
      }
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleGoogleLogin() {
    setAuthLoading(true);
    setAuthMsg('');
    try {
      const supabase = getSupabaseClient();
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: window.location.origin },
      });
      if (error) {
        setAuthKind('err');
        setAuthMsg(`Login Google gagal: ${error.message}`);
      }
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleForgotPassword() {
    if (!email.trim()) {
      setAuthKind('info');
      setAuthMsg('Masukkan alamat email terlebih dahulu untuk reset kata sandi.');
      return;
    }
    setAuthLoading(true);
    setAuthMsg('');
    try {
      const supabase = getSupabaseClient();
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim());
      if (error) {
        setAuthKind('err');
        setAuthMsg(error.message);
      } else {
        setAuthKind('ok');
        setAuthMsg('Tautan reset kata sandi telah dikirim ke email Anda.');
      }
    } finally {
      setAuthLoading(false);
    }
  }

  useEffect(() => {
    if (!accessToken || !configLoadedRef.current) return;

    const payload = {
      content_topic: contentTopic,
      image_style: imageStyle,
      gemini_api_key: geminiKey,
      auto_post_enabled: autoGenerateEnabled,
      schedule_hour: scheduleHour,
      poster_meta: posterMeta,
    };
    const snapshot = JSON.stringify(payload);
    if (snapshot === lastSavedSnapshotRef.current) return;

    const timer = window.setTimeout(async () => {
      try {
        const res = await fetch('/api/config', {
          method: 'POST',
          headers: authHeaders(),
          body: snapshot,
        });
        if (res.ok) {
          lastSavedSnapshotRef.current = snapshot;
        }
      } catch {
        // Silent retry on next change
      }
    }, 700);

    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accessToken, contentTopic, imageStyle, geminiKey, autoGenerateEnabled, scheduleHour, posterMeta]);

  async function handleLogout() {
    const supabase = getSupabaseClient();
    await supabase.auth.signOut();
    configLoadedRef.current = false;
    setConfigLoaded(false);
    lastSavedSnapshotRef.current = '';
    setAccessToken(null);
    setUserEmail(null);
    setImages([]);
    setLatestPreview(null);
    setStatusMsg('');
  }

  function handleRandomizePosterField(field: PosterRandomField) {
    setSpinningField(field);
    window.setTimeout(() => {
      setSpinningField((curr) => (curr === field ? null : curr));
    }, 420);

    setPosterMeta((prev) => {
      const nextValue = pickDifferent(POSTER_FIELD_PRESETS[field], String(prev[field] || ''));
      const next: PosterMeta = {
        ...prev,
        [field]: nextValue,
        random_fields: { ...(prev.random_fields || {}), [field]: true },
      };
      posterMetaRef.current = next;
      return next;
    });
  }

  function handleEditPosterField(field: PosterRandomField, value: string) {
    setPosterMeta((prev) => {
      const next: PosterMeta = {
        ...prev,
        [field]: value,
        random_fields: { ...(prev.random_fields || {}), [field]: false },
      };
      posterMetaRef.current = next;
      return next;
    });
  }

  function renderPosterFieldInput({
    field,
    label,
    placeholder,
    className = '',
  }: {
    field: PosterRandomField;
    label: string;
    placeholder?: string;
    className?: string;
  }) {
    const inputId = `poster-field-${field}`;
    const value = String(posterMeta[field] ?? DEFAULT_POSTER_META[field] ?? '');
    const isSpinning = spinningField === field;
    return (
      <div className={`space-y-1 text-xs ${className}`}>
        <label htmlFor={inputId} className="block font-medium text-zinc-700 dark:text-zinc-300">
          {label}
        </label>
        <div className="relative">
          <input
            id={inputId}
            type="text"
            value={value}
            onChange={(e) => handleEditPosterField(field, e.target.value)}
            placeholder={placeholder}
            className="w-full rounded-md border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 pl-3 pr-9 py-2 text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 transition-colors"
          />
          <button
            type="button"
            onClick={() => handleRandomizePosterField(field)}
            aria-label={`Acak ${label}`}
            title={`Acak ${label}`}
            className="absolute right-1.5 top-1/2 -translate-y-1/2 inline-flex h-6 w-6 items-center justify-center rounded text-zinc-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            <svg
              className={`h-3.5 w-3.5 transition-transform duration-300 ${isSpinning ? 'rotate-180' : ''}`}
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M21 12a9 9 0 1 1-2.64-6.36" />
              <polyline points="21 3 21 9 15 9" />
            </svg>
          </button>
        </div>
      </div>
    );
  }

  function handleSelectBackgroundMode(mode: 'ai' | 'photo') {
    setPosterMeta((prev) => {
      const next = { ...prev, background_mode: mode };
      posterMetaRef.current = next;
      return next;
    });
  }

  function handleSelectSpeakerCount(count: 1 | 2) {
    setPosterMeta((prev) => {
      const next: PosterMeta = { ...prev, jumlah_narasumber: count };
      posterMetaRef.current = next;
      return next;
    });
  }

  async function handleUploadSpeaker2Photo(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setUploadingSpeaker2(true);
    setSpeaker2UploadNote('Memproses foto narasumber 2...');
    try {
      const { blob: cutoutBlob } = await removePhotoBackgroundClient(file, (label) => {
        setSpeaker2UploadNote(label);
      });

      const fileName = `${file.name.replace(/\.[^.]+$/, '')}-cutout2.png`;
      setSpeaker2UploadNote('Merapikan tepi foto narasumber 2...');
      const formData = new FormData();
      formData.append('file', cutoutBlob, fileName);

      const headers: Record<string, string> = {};
      if (accessToken) headers.Authorization = `Bearer ${accessToken}`;

      const res = await fetch('/api/upload-speaker', {
        method: 'POST',
        headers,
        body: formData,
      });
      const data = await res.json().catch(() => ({
        error: `Server mengembalikan status HTTP ${res.status}.`,
      }));
      if (!res.ok || !data.url) {
        notify(data.error || 'Gagal mengunggah foto narasumber 2.', 'err');
        return;
      }

      const latestMeta = posterMetaRef.current;
      const updatedMeta: PosterMeta = {
        ...latestMeta,
        jumlah_narasumber: 2,
        foto_narasumber_2: data.url,
      };
      posterMetaRef.current = updatedMeta;
      setPosterMeta(updatedMeta);

      const savePayload = {
        content_topic: contentTopic,
        image_style: imageStyle,
        gemini_api_key: geminiKey,
        auto_post_enabled: autoGenerateEnabled,
        schedule_hour: scheduleHour,
        poster_meta: updatedMeta,
      };
      const saveSnapshot = JSON.stringify(savePayload);
      const saveRes = await fetch('/api/config', {
        method: 'POST',
        headers: authHeaders(),
        body: saveSnapshot,
      });
      if (saveRes.ok) {
        lastSavedSnapshotRef.current = saveSnapshot;
      }

      notify('Foto narasumber 2 berhasil dipotong AI dan tersimpan otomatis.', 'ok');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Gagal memproses foto narasumber 2.';
      notify(`Gagal memotong/mengunggah foto narasumber 2: ${message}`, 'err');
    } finally {
      setUploadingSpeaker2(false);
      setSpeaker2UploadNote('');
    }
  }

  function handleSelectTemplate(templateId: PosterTemplateId) {
    setPosterMeta((prev) => {
      const next = { ...prev, template_id: templateId };
      posterMetaRef.current = next;
      return next;
    });
  }

  function handleDeleteCustomTemplate(id: string) {
    setPosterMeta((prev) => {
      const remaining = (prev.custom_templates || []).filter((t) => t.id !== id);
      const nextTemplateId: PosterTemplateId =
        prev.template_id === `custom:${id}` ? 'classic' : prev.template_id || 'classic';
      const next: PosterMeta = {
        ...prev,
        custom_templates: remaining,
        template_id: nextTemplateId,
      };
      posterMetaRef.current = next;
      return next;
    });
  }

  async function handleUploadTemplate(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setUploadingTemplate(true);
    setTemplateUploadNote('Membaca ukuran & rasio template...');
    try {
      const { originalBlob, cutoutBlob } = await prepareTemplateUploadClient(file, (label) => {
        setTemplateUploadNote(label);
      });

      setTemplateUploadNote('Memetakan posisi kartu, teks & membersihkan template...');
      const formData = new FormData();
      const origExt = originalBlob.type === 'image/png' ? 'png' : 'jpg';
      const baseName = file.name.replace(/\.[^.]+$/, '');
      formData.append('original', originalBlob, `${baseName}.${origExt}`);
      if (cutoutBlob) {
        formData.append('cutout', cutoutBlob, `${baseName}-mask.png`);
      }
      formData.append('name', baseName);
      if (geminiKey.trim()) {
        formData.append('gemini_api_key', geminiKey.trim());
      }

      const headers: Record<string, string> = {};
      if (accessToken) headers.Authorization = `Bearer ${accessToken}`;

      const res = await fetch('/api/upload-template', {
        method: 'POST',
        headers,
        body: formData,
      });

      const data = await res.json().catch(() => ({
        error: `Server mengembalikan status HTTP ${res.status}.`,
      }));
      if (!res.ok || !data.template) {
        notify(data.error || 'Gagal mengunggah template poster.', 'err');
        return;
      }

      const newTemplate = data.template as CustomPosterTemplate;
      const latestMeta = posterMetaRef.current;
      const existingCustom = Array.isArray(latestMeta.custom_templates)
        ? latestMeta.custom_templates
        : [];
      const updatedMeta: PosterMeta = {
        ...latestMeta,
        custom_templates: [...existingCustom, newTemplate].slice(-12),
        template_id: `custom:${newTemplate.id}`,
      };
      posterMetaRef.current = updatedMeta;
      setPosterMeta(updatedMeta);

      // Persist immediately so a quick refresh keeps the newly uploaded template
      const savePayload = {
        content_topic: contentTopic,
        image_style: imageStyle,
        gemini_api_key: geminiKey,
        auto_post_enabled: autoGenerateEnabled,
        schedule_hour: scheduleHour,
        poster_meta: updatedMeta,
      };
      const saveSnapshot = JSON.stringify(savePayload);
      const saveRes = await fetch('/api/config', {
        method: 'POST',
        headers: authHeaders(),
        body: saveSnapshot,
      });
      if (saveRes.ok) {
        lastSavedSnapshotRef.current = saveSnapshot;
      }

      const ratioMsg = data.isExact4x5
        ? `Rasio ${data.originalSize} pas 4:5.`
        : `Ukuran ${data.originalSize} bukan 4:5, otomatis diatur Muat Utuh tanpa memotong desain.`;
      const mapMsg = data.blueprintMapped
        ? ' Tata letak, kartu, border, dan logo asli template berhasil dipetakan utuh!'
        : data.personRemoved
        ? ' Foto orang lama di template sudah dibersihkan otomatis.'
        : '';
      notify(`Template "${newTemplate.name}" tersimpan di daftar Template Poster. ${ratioMsg}${mapMsg}`, 'ok');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Gagal memproses template poster.';
      notify(`Gagal mengunggah template: ${message}`, 'err');
    } finally {
      setUploadingTemplate(false);
      setTemplateUploadNote('');
    }
  }

  async function handleUploadSpeakerPhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    uploadAbortRef.current?.abort();
    const runId = ++uploadRunIdRef.current;
    const controller = new AbortController();
    uploadAbortRef.current = controller;

    setUploadingSpeaker(true);
    setSpeakerUploadNote('Memproses foto...');
    notify(
      'AI sedang memisahkan objek orang & menghapus orang dari latar aslinya (tunggu sebentar)...',
      'info'
    );
    try {
      const { blob: cutoutBlob, originalBlob, skippedAi } = await removePhotoBackgroundClient(
        file,
        (label) => {
          if (uploadRunIdRef.current === runId) setSpeakerUploadNote(label);
        },
        controller.signal
      );
      if (uploadRunIdRef.current !== runId) return;

      const fileName = `${file.name.replace(/\.[^.]+$/, '')}-cutout.png`;
      const origName = `${file.name.replace(/\.[^.]+$/, '')}-orig.jpg`;

      setSpeakerUploadNote('Merapikan tepi foto & membersihkan latar asli...');
      const formData = new FormData();
      formData.append('file', cutoutBlob, fileName);
      if (!skippedAi && originalBlob) {
        formData.append('original', originalBlob, origName);
      }
      const headers: Record<string, string> = {};
      if (accessToken) headers.Authorization = `Bearer ${accessToken}`;

      const res = await fetch('/api/upload-speaker', {
        method: 'POST',
        headers,
        body: formData,
        signal: controller.signal,
      });
      if (uploadRunIdRef.current !== runId) return;

      const data = await res.json().catch(() => ({
        error: `Server mengembalikan status HTTP ${res.status}.`,
      }));
      if (!res.ok) {
        notify(data.error || 'Gagal mengunggah foto narasumber.', 'err');
        return;
      }

      const nextBgUrl = data.backgroundUrl || '';
      const latestMeta = posterMetaRef.current;
      const updatedMeta: PosterMeta = {
        ...latestMeta,
        foto_narasumber: data.url,
        foto_background_asli: nextBgUrl,
        background_mode:
          latestMeta.background_mode === 'photo' && !nextBgUrl
            ? 'ai'
            : (latestMeta.background_mode || 'ai'),
      };
      posterMetaRef.current = updatedMeta;
      setPosterMeta(updatedMeta);

      // Persist immediately so a quick refresh never loses the uploaded speaker cutout & clean backdrop
      const savePayload = {
        content_topic: contentTopic,
        image_style: imageStyle,
        gemini_api_key: geminiKey,
        auto_post_enabled: autoGenerateEnabled,
        schedule_hour: scheduleHour,
        poster_meta: updatedMeta,
      };
      const saveSnapshot = JSON.stringify(savePayload);
      const saveRes = await fetch('/api/config', {
        method: 'POST',
        headers: authHeaders(),
        body: saveSnapshot,
      });
      if (saveRes.ok) {
        lastSavedSnapshotRef.current = saveSnapshot;
      }

      notify(
        nextBgUrl
          ? 'Potongan orang & latar bersih (tanpa orang dobel) selesai dan tersimpan otomatis.'
          : 'Foto narasumber diperbarui dan langsung tersimpan otomatis.',
        'ok'
      );
    } catch (err) {
      if (uploadRunIdRef.current !== runId) return;
      if (err instanceof Error && err.name === 'AbortError') return;
      const message = err instanceof Error ? err.message : 'Gagal memproses foto narasumber.';
      notify(`Gagal memotong/mengunggah foto: ${message}`, 'err');
    } finally {
      if (uploadRunIdRef.current === runId) {
        setUploadingSpeaker(false);
        setSpeakerUploadNote('');
      }
    }
  }

  async function handleSaveConfig(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setStatusMsg('');
    try {
      const res = await fetch('/api/config', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          content_topic: contentTopic,
          image_style: imageStyle,
          gemini_api_key: geminiKey,
          auto_post_enabled: autoGenerateEnabled,
          schedule_hour: scheduleHour,
          poster_meta: posterMeta,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        lastSavedSnapshotRef.current = JSON.stringify({
          content_topic: contentTopic,
          image_style: imageStyle,
          gemini_api_key: geminiKey,
          auto_post_enabled: autoGenerateEnabled,
          schedule_hour: scheduleHour,
          poster_meta: posterMeta,
        });
        notify('Pengaturan visual berhasil disimpan.', 'ok');
      } else {
        notify(data.error || 'Gagal menyimpan pengaturan.', 'err');
      }
    } finally {
      setLoading(false);
    }
  }

  async function refreshLogs(tokenOverride?: string | null) {
    const logsRes = await fetch('/api/logs', { headers: authHeaders(tokenOverride) });
    if (logsRes.ok) {
      const { logs } = await logsRes.json();
      setImages((logs || []).filter((l: ImageLog) => Boolean(l.image_url)));
    }
  }

  async function handleGenerateImage() {
    if (genDoneTimerRef.current) {
      window.clearTimeout(genDoneTimerRef.current);
      genDoneTimerRef.current = null;
    }
    setLoading(true);
    setGenProgressStatus('running');
    notify('Sedang generate poster baru...', 'info');
    try {
      const res = await fetch('/api/generate-image', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          content_topic: contentTopic,
          image_style: imageStyle,
          gemini_api_key: geminiKey,
          poster_meta: posterMeta,
          enforce_daily_limit: false,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setGenProgressStatus('idle');
        notify(`Gagal generate gambar: ${data.error}`, 'err');
        return;
      }
      setLatestPreview({
        date: data.date,
        city: data.city,
        caption: data.caption || igCaption,
        imageUrl: data.imageUrl,
        imageDataUrl: data.imageDataUrl,
        prompt: data.imagePrompt,
      });
      if (data.caption) setIgCaption(data.caption);
      if (data.notice) {
        notify(`Poster dibuat. ${data.notice}`, 'info');
      } else {
        notify('Poster & caption berhasil dibuat!', 'ok');
      }
      setGenProgressStatus('done');
      genDoneTimerRef.current = window.setTimeout(() => {
        setGenProgressStatus('idle');
      }, 1700);
      await refreshLogs();
    } catch {
      setGenProgressStatus('idle');
      notify('Gagal generate gambar karena kesalahan jaringan.', 'err');
    } finally {
      setLoading(false);
    }
  }

  async function handleSaveIgConfig() {
    setLoading(true);
    setStatusMsg('');
    try {
      const res = await fetch('/api/config', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          meta_access_token: metaToken,
          ig_user_id: igUserId,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        notify('Koneksi Instagram berhasil disimpan.', 'ok');
      } else {
        notify(data.error || 'Gagal menyimpan koneksi Instagram.', 'err');
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleDetectIg() {
    if (!metaToken.trim()) {
      notify('Tempel Meta Access Token terlebih dahulu.', 'info');
      return;
    }
    setLoading(true);
    notify('Mencari Instagram Business Account ID...', 'info');
    try {
      const res = await fetch('/api/detect-ig', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ meta_access_token: metaToken }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        notify(`Deteksi gagal: ${data.error}`, 'err');
        return;
      }
      const first = data.accounts[0];
      setIgUserId(first.igUserId);
      notify(
        `Ditemukan: ${first.igUserId}${first.username ? ` (@${first.username})` : ''} dari Page "${first.pageName}". Klik Simpan Koneksi.`,
        'ok'
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleTestIg() {
    if (!metaToken.trim() || !igUserId.trim()) {
      notify('Meta Access Token dan Instagram Business ID wajib diisi.', 'info');
      return;
    }
    setLoading(true);
    notify('Menguji koneksi Instagram...', 'info');
    try {
      const res = await fetch('/api/test-connection', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ meta_access_token: metaToken, ig_user_id: igUserId }),
      });
      const data = await res.json();
      if (data.ok) {
        notify(`Terhubung ke Instagram @${data.username || data.id}!`, 'ok');
      } else {
        notify(`Koneksi gagal: ${data.error}`, 'err');
      }
    } finally {
      setLoading(false);
    }
  }

  async function handlePublishToIg(imageUrl: string, logId?: string, captionOverride?: string) {
    setLoading(true);
    notify('Memposting gambar ke Instagram...', 'info');
    try {
      const res = await fetch('/api/publish-image', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          imageUrl,
          caption: captionOverride && captionOverride !== '-' ? captionOverride : igCaption,
          logId,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(`Gagal posting ke IG: ${data.error}`, 'err');
        return;
      }
      notify('Berhasil diposting ke Instagram!', 'ok');
      if ((posterMeta.caption_mode || 'random') === 'random') {
        setIgCaption((prev) => pickDifferent(CAPTION_PRESETS, prev));
      } else if ((posterMeta.default_caption || '').trim()) {
        setIgCaption(applyCityHashtag(posterMeta.default_caption!, pickRandom(DEFAULT_CITIES)));
      }
      await refreshLogs();
    } finally {
      setLoading(false);
    }
  }

  async function handleDeleteImage(id: string, skipConfirm = false) {
    if (!skipConfirm && !confirm('Hapus gambar ini dari galeri dan storage?')) return;
    setLoading(true);
    setStatusMsg('');
    try {
      const res = await fetch(`/api/logs/${id}`, {
        method: 'DELETE',
        headers: authHeaders(),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(`Gagal menghapus: ${data.error}`, 'err');
        return;
      }
      setFavoriteIds((prev) => {
        if (!prev.includes(id)) return prev;
        const next = prev.filter((item) => item !== id);
        try {
          localStorage.setItem('studio-favorite-images', JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });
      notify('Gambar berhasil dihapus.', 'ok');
      await refreshLogs();
    } finally {
      setLoading(false);
    }
  }

  async function handleCopy(text: string, label: string) {
    try {
      await navigator.clipboard.writeText(text);
      notify(`${label} berhasil disalin!`, 'ok');
    } catch {
      notify(`Gagal menyalin ${label}.`, 'err');
    }
  }

  const themeToggleButton = (
    <button
      type="button"
      onClick={(e) => toggleTheme(e)}
      aria-label={isDark ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'}
      title={isDark ? 'Mode terang' : 'Mode gelap'}
      className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white/90 dark:bg-zinc-900/90 backdrop-blur-sm shadow-xs text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 active:scale-95 transition-all cursor-pointer"
    >
      <span className="relative h-4 w-4">
        <svg
          className={`theme-icon-swap absolute inset-0 h-4 w-4 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            isDark
              ? 'opacity-100 scale-100 rotate-0'
              : 'opacity-0 scale-50 rotate-90 pointer-events-none'
          }`}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden={!isDark}
        >
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
        </svg>
        <svg
          className={`theme-icon-swap absolute inset-0 h-4 w-4 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            isDark
              ? 'opacity-0 scale-50 -rotate-90 pointer-events-none'
              : 'opacity-100 scale-100 rotate-0'
          }`}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden={isDark}
        >
          <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
        </svg>
      </span>
    </button>
  );

  if (!authReady || (accessToken && !configLoaded)) {
    return (
      <main className="min-h-screen bg-[#fafafa] dark:bg-[#09090b] flex items-center justify-center">
        <div className="h-6 w-6 rounded-full border-2 border-zinc-300 dark:border-zinc-700 border-t-blue-600 animate-spin" />
      </main>
    );
  }

  if (!accessToken) {
    return (
      <main className="relative min-h-screen bg-[#fafafa] dark:bg-[#09090b] text-zinc-900 dark:text-zinc-100 flex flex-col items-center justify-center px-5 py-12 transition-colors">
        <div className="fixed top-5 right-5 z-40">{themeToggleButton}</div>

        <div className="w-full max-w-[420px] space-y-6">
          {/* Brand Header */}
          <div className="flex flex-col items-center text-center space-y-3">
            <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] shadow-xs">
              <svg className="h-5 w-5 text-zinc-900 dark:text-zinc-100" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 3l1.9 5.8a2 2 0 0 0 1.3 1.3L21 12l-5.8 1.9a2 2 0 0 0-1.3 1.3L12 21l-1.9-5.8a2 2 0 0 0-1.3-1.3L3 12l5.8-1.9a2 2 0 0 0 1.3-1.3L12 3z" />
              </svg>
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
                Auto-Generate Image Studio
              </h1>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                Masuk untuk mengelola jadwal dan kuota generate gambar otomatis.
              </p>
            </div>
          </div>

          {/* Auth Card */}
          <div className="bg-white dark:bg-[#111113] border border-zinc-200 dark:border-zinc-800/90 rounded-2xl p-6 space-y-5 shadow-xs">
            {/* Segmented Tabs with Smooth Tab Pill Glide */}
            <GlideTabs
              fullWidth
              size="sm"
              value={authMode}
              onChange={(mode) => {
                setAuthMode(mode);
                setAuthMsg('');
              }}
              options={[
                { value: 'login', label: 'Masuk' },
                { value: 'register', label: 'Daftar' },
              ]}
            />

            <div className="relative overflow-hidden">
              <div
                key={authMode}
                className="transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] animate-[authFade_480ms_cubic-bezier(0.22,1,0.36,1)]"
              >
                <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-50">
                  {authMode === 'login' ? 'Masuk ke akun' : 'Buat akun baru'}
                </h2>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                  {authMode === 'login'
                    ? 'Gunakan email tim yang terdaftar di workspace Anda.'
                    : 'Daftarkan email Anda untuk mulai menggunakan studio.'}
                </p>
              </div>
            </div>

            {authMsg && (
              <div
                className={`rounded-lg border px-3 py-2 text-xs ${
                  authKind === 'ok'
                    ? 'border-emerald-200 dark:border-emerald-900/70 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
                    : authKind === 'info'
                    ? 'border-blue-200 dark:border-blue-900/70 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300'
                    : 'border-rose-200 dark:border-rose-900/70 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300'
                }`}
              >
                {authMsg}
              </div>
            )}

            <form onSubmit={handleAuthSubmit} className="space-y-4">
              <label className="block space-y-1.5 text-sm">
                <span className="text-xs font-medium text-zinc-800 dark:text-zinc-200">Email</span>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="studio@perusahaan.id"
                  className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 px-3.5 py-2.5 text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 transition-colors"
                />
              </label>

              <div className="block space-y-1.5 text-sm">
                <div className="flex items-center justify-between">
                  <label htmlFor="auth-password" className="text-xs font-medium text-zinc-800 dark:text-zinc-200">
                    Kata Sandi
                  </label>
                  <span
                    className={`transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      authMode === 'login'
                        ? 'opacity-100 translate-x-0 pointer-events-auto'
                        : 'opacity-0 translate-x-2 pointer-events-none'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={handleForgotPassword}
                      className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                    >
                      Lupa kata sandi?
                    </button>
                  </span>
                </div>
                <div className="relative">
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••••"
                    className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 pl-3.5 pr-10 py-2.5 text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 transition-colors"
                  />
                  <AnimatedEyeButton
                    visible={showPassword}
                    onToggle={() => setShowPassword((prev) => !prev)}
                    durationMs={700}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1"
                  />
                </div>
              </div>

              <div
                className={`grid transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  authMode === 'login'
                    ? 'grid-rows-[1fr] opacity-100'
                    : 'grid-rows-[0fr] opacity-0 -mt-2 pointer-events-none'
                }`}
              >
                <div className="overflow-hidden">
                  <label className="flex items-center gap-2 text-xs text-zinc-600 dark:text-zinc-400 cursor-pointer py-0.5">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="h-3.5 w-3.5 rounded border-zinc-300 dark:border-zinc-700 accent-blue-600"
                    />
                    <span>Ingat sesi saya selama 30 hari</span>
                  </label>
                </div>
              </div>

              <MagneticButton
                type="submit"
                disabled={authLoading}
                strength={5}
                innerStrength={8}
                className="w-full inline-flex items-center justify-center rounded-lg bg-blue-600 hover:bg-blue-700 text-white py-2.5 text-sm font-semibold transition-colors disabled:opacity-50"
              >
                {authLoading
                  ? 'Memproses...'
                  : authMode === 'login'
                  ? 'Masuk'
                  : 'Daftar'}
              </MagneticButton>
            </form>

            {/* Divider */}
            <div className="relative flex items-center py-0.5">
              <div className="flex-grow border-t border-zinc-200 dark:border-zinc-800" />
              <span className="shrink-0 mx-3 text-[11px] text-zinc-400 dark:text-zinc-500">atau</span>
              <div className="flex-grow border-t border-zinc-200 dark:border-zinc-800" />
            </div>

            <MagneticButton
              type="button"
              onClick={handleGoogleLogin}
              disabled={authLoading}
              strength={4}
              innerStrength={7}
              className="w-full inline-flex items-center justify-center rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 hover:bg-zinc-100 hover:border-zinc-300 hover:shadow-sm dark:hover:bg-zinc-900 dark:hover:border-zinc-500 py-2.5 text-xs font-semibold text-zinc-800 dark:text-zinc-200 transition-colors disabled:opacity-50"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
                <path fill="#34A853" d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z" />
                <path fill="#FBBC05" d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 0 0 0 10.76l3.98-3.09z" />
                <path fill="#EA4335" d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
              </svg>
              <span>Masuk dengan Akun Google</span>
            </MagneticButton>
          </div>
        </div>
      </main>
    );
  }

  const todayCount = todayWIB ? images.filter((img) => img.post_date === todayWIB).length : 0;
  const favoriteSet = new Set(favoriteIds);
  const favoriteCount = images.filter((img) => favoriteSet.has(img.id)).length;
  const normalizedGalleryQuery = gallerySearch.trim().toLowerCase();
  const filteredImages = images.filter((img) => {
    if (galleryFilter === 'favorites' && !favoriteSet.has(img.id)) return false;
    if (!normalizedGalleryQuery) return true;
    const haystack = [
      img.caption || '',
      img.image_prompt || '',
      img.post_date || '',
      img.city || '',
      formatTimeWIB(img.created_at),
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(normalizedGalleryQuery);
  });

  return (
    <main className="relative min-h-screen bg-[#fafafa] dark:bg-[#09090b] text-zinc-900 dark:text-zinc-100 transition-colors">
      <div className="fixed top-5 right-5 z-40">{themeToggleButton}</div>
      <div className="max-w-4xl mx-auto px-5 pt-16 pb-8 lg:py-10 space-y-6">
        {/* Header */}
        <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-zinc-200 dark:border-zinc-800 pb-5">
          <div>
            <h1 className="text-xl md:text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
              Auto-Generate Image Studio
            </h1>
            <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
              Mesin generate image otomatis siap diintegrasikan ke sistem auto-post.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="inline-flex items-center gap-2 rounded-full border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-200 tabular-nums">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              Hari ini: {todayCount} / {DAILY_IMAGE_LIMIT}
            </span>
            <button
              type="button"
              onClick={handleLogout}
              title={userEmail ? `Keluar (${userEmail})` : 'Keluar'}
              className="inline-flex h-8 items-center justify-center rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-2.5 text-xs font-medium text-zinc-600 dark:text-zinc-300 hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200 dark:hover:bg-rose-950/50 dark:hover:text-rose-300 dark:hover:border-rose-900/60 transition-colors cursor-pointer"
            >
              Keluar
            </button>
          </div>
        </header>

        {/* Contextual Status Banner */}
        {statusMsg && (
          <div
            className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-2.5 text-sm ${
              statusKind === 'ok'
                ? 'border-emerald-200 dark:border-emerald-900/70 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200'
                : statusKind === 'err'
                ? 'border-rose-200 dark:border-rose-900/70 bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-200'
                : 'border-blue-200 dark:border-blue-900/70 bg-blue-50 dark:bg-blue-950/40 text-blue-800 dark:text-blue-200'
            }`}
          >
            <div className="flex items-center gap-2.5">
              {statusKind === 'ok' ? (
                <svg className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10" />
                  <path d="m9 12 2 2 4-4" />
                </svg>
              ) : (
                <span className={`h-2 w-2 rounded-full shrink-0 ${statusKind === 'err' ? 'bg-rose-500' : 'bg-blue-500'}`} />
              )}
              <span>{statusMsg}</span>
            </div>
            <button
              type="button"
              onClick={() => setStatusMsg('')}
              aria-label="Tutup notifikasi"
              className="text-current/60 hover:text-current transition-colors"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M18 6 6 18M6 6l12 12" />
              </svg>
            </button>
          </div>
        )}

        {/* 1. Koneksi Instagram Bisnis */}
        <section className="bg-white dark:bg-[#111113] border border-zinc-200 dark:border-zinc-800/90 rounded-xl p-6 space-y-4">
          <div>
            <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-50">
              1. Koneksi Instagram Bisnis
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              Hubungkan Meta Access Token untuk memposting poster langsung ke akun Instagram Bisnis Anda.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block space-y-1.5 text-sm sm:col-span-2">
              <span className="font-medium text-zinc-800 dark:text-zinc-200 text-xs">
                Meta Developers Access Token
              </span>
              <input
                type="password"
                value={metaToken}
                onChange={(e) => setMetaToken(e.target.value)}
                placeholder="EAA..."
                className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 px-3.5 py-2.5 text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 transition-colors"
              />
            </label>
            <div className="block space-y-1.5 text-sm sm:col-span-2">
              <div className="flex items-center justify-between">
                <label htmlFor="ig-user-id" className="font-medium text-zinc-800 dark:text-zinc-200 text-xs">
                  Instagram Business Account ID
                </label>
                <button
                  type="button"
                  onClick={handleDetectIg}
                  disabled={loading}
                  className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline disabled:opacity-50 cursor-pointer"
                >
                  Ambil Otomatis
                </button>
              </div>
              <input
                id="ig-user-id"
                type="text"
                value={igUserId}
                onChange={(e) => setIgUserId(e.target.value)}
                placeholder="17841400..."
                className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 px-3.5 py-2.5 text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 transition-colors"
              />
            </div>
            <div className="block space-y-1.5 text-sm sm:col-span-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <label htmlFor="ig-caption" className="font-medium text-zinc-800 dark:text-zinc-200 text-xs">
                    Caption Default (Saat Post ke Instagram)
                  </label>
                  <span
                    className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${
                      posterMeta.caption_mode === 'manual'
                        ? 'border-blue-200 dark:border-blue-900/70 bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300'
                        : 'border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-900 text-zinc-500 dark:text-zinc-400'
                    }`}
                  >
                    {posterMeta.caption_mode === 'manual' ? 'Mode Manual' : 'Mode Acak'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const nextCaption = pickDifferent(CAPTION_PRESETS, igCaption);
                    setIgCaption(nextCaption);
                    setPosterMeta((prev) => ({
                      ...prev,
                      default_caption: '',
                      caption_mode: 'random',
                    }));
                  }}
                  className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 cursor-pointer"
                >
                  <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M2 18h1.4c1.3 0 2.5-.6 3.3-1.7l6.1-8.6c.7-1.1 2-1.7 3.3-1.7H22" />
                    <path d="m18 2 4 4-4 4" />
                    <path d="M2 6h1.9c1.5 0 2.9.9 3.6 2.2" />
                    <path d="M22 18h-5.9c-1.3 0-2.6-.7-3.3-1.8l-.5-.8" />
                    <path d="m18 14 4 4-4 4" />
                  </svg>
                  Acak Caption
                </button>
              </div>
              <textarea
                id="ig-caption"
                rows={7}
                value={igCaption}
                onChange={(e) => {
                  const val = e.target.value;
                  setIgCaption(val);
                  setPosterMeta((prev) => ({
                    ...prev,
                    default_caption: val,
                    caption_mode: val.trim() ? 'manual' : 'random',
                  }));
                }}
                className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 px-3.5 py-2.5 text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 transition-colors leading-relaxed resize-y"
              />
            </div>
          </div>
          <div className="flex flex-wrap gap-2.5 pt-1">
            <MagneticButton
              type="button"
              onClick={handleSaveIgConfig}
              disabled={loading}
              strength={5}
              innerStrength={8}
              className="inline-flex items-center rounded-lg bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 text-xs font-semibold transition-colors disabled:opacity-50"
            >
              Simpan
            </MagneticButton>
            <button
              type="button"
              onClick={handleTestIg}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 hover:bg-zinc-50 dark:hover:bg-zinc-800 px-4 py-2 text-xs font-semibold text-zinc-700 dark:text-zinc-200 transition-colors cursor-pointer disabled:opacity-50"
            >
              Test Koneksi Meta
            </button>
          </div>
        </section>

        {/* 2. Pengaturan Visual Gambar */}
        <form
          onSubmit={handleSaveConfig}
          className="bg-white dark:bg-[#111113] border border-zinc-200 dark:border-zinc-800/90 rounded-xl p-6 space-y-5"
        >
          <div>
            <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-50">
              2. Pengaturan Visual Gambar
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              Tentukan objek utama, arahan gaya visual, dan jadwal otomatis harian.
            </p>
          </div>

          <div className="space-y-4">
            <div className="block space-y-1.5 text-sm">
              <div className="flex items-center justify-between">
                <label htmlFor="content-topic" className="font-medium text-zinc-800 dark:text-zinc-200 text-xs">
                  Topik / Objek Gambar
                </label>
                <button
                  type="button"
                  onClick={() => {
                    const nextTopic = pickDifferent(TOPIC_PRESETS, contentTopic);
                    setContentTopic(nextTopic);
                  }}
                  className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 cursor-pointer"
                >
                  <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M2 18h1.4c1.3 0 2.5-.6 3.3-1.7l6.1-8.6c.7-1.1 2-1.7 3.3-1.7H22" />
                    <path d="m18 2 4 4-4 4" />
                    <path d="M2 6h1.9c1.5 0 2.9.9 3.6 2.2" />
                    <path d="M22 18h-5.9c-1.3 0-2.6-.7-3.3-1.8l-.5-.8" />
                    <path d="m18 14 4 4-4 4" />
                  </svg>
                  Acak Topik
                </button>
              </div>
              <input
                id="content-topic"
                type="text"
                value={contentTopic}
                onChange={(e) => setContentTopic(e.target.value)}
                placeholder="Contoh: Tips bisnis digital dan pemasaran online"
                className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 px-3.5 py-2.5 text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 transition-colors"
              />
            </div>

            <div className="block space-y-1.5 text-sm">
              <div className="flex items-center justify-between">
                <label htmlFor="image-style" className="font-medium text-zinc-800 dark:text-zinc-200 text-xs">
                  Gaya Visual (Style Prompt)
                </label>
                <button
                  type="button"
                  onClick={() => setImageStyle((prev) => pickDifferent(STYLE_PRESETS, prev))}
                  className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 cursor-pointer"
                >
                  <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 3a9 9 0 0 0 0 18c1.1 0 2-.9 2-2v-.5c0-.5.2-1 .6-1.4.4-.4.9-.6 1.4-.6h2c2.2 0 4-1.8 4-4 0-5-4.5-9.5-10-9.5Z" />
                    <circle cx="8" cy="10" r="1" />
                    <circle cx="12" cy="7.5" r="1" />
                    <circle cx="16.5" cy="10" r="1" />
                  </svg>
                  Acak Gaya
                </button>
              </div>
              <input
                id="image-style"
                type="text"
                value={imageStyle}
                onChange={(e) => setImageStyle(e.target.value)}
                placeholder="Contoh: Modern minimalist editorial illustration, clean lighting"
                className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 px-3.5 py-2.5 text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 transition-colors"
              />
            </div>

            <label className="block space-y-1.5 text-sm">
              <span className="font-medium text-zinc-800 dark:text-zinc-200 text-xs">
                Google Gemini API Key (untuk caption AI &amp; kloning template kustom sama persis)
              </span>
              <input
                type="password"
                value={geminiKey}
                onChange={(e) => setGeminiKey(e.target.value)}
                placeholder="AIza... (kosongkan jika pakai caption otomatis bawaan)"
                className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 px-3.5 py-2.5 text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 transition-colors"
              />
            </label>

            {/* Detail Teks Poster & Foto Narasumber */}
            <details open className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/50 p-4">
              <summary className="cursor-pointer text-xs font-semibold text-zinc-800 dark:text-zinc-200 select-none">
                Detail Poster &amp; Narasumber (Foto, Judul, Jadwal, Benefit, Kontak)
              </summary>
              <div className="grid gap-3 sm:grid-cols-2 mt-4">
                <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/80 px-3.5 py-2.5">
                  <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Jumlah Narasumber
                  </span>
                  <GlideTabs
                    value={(posterMeta.jumlah_narasumber || 1) as 1 | 2}
                    onChange={(count) => handleSelectSpeakerCount(count)}
                    options={[
                      { value: 1, label: '1 Orang' },
                      { value: 2, label: '2 Orang' },
                    ]}
                  />
                </div>

                <div className="sm:col-span-2 flex flex-col sm:flex-row sm:items-center gap-4 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/80 p-4">
                  {!posterMeta.foto_narasumber || posterMeta.foto_narasumber === 'none' ? (
                    <div className="mx-auto sm:mx-0 w-44 sm:w-52 aspect-[4/5] rounded-xl border border-dashed border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950/60 flex flex-col items-center justify-center text-center px-3 shrink-0">
                      <svg className="h-7 w-7 text-zinc-400 dark:text-zinc-500 mb-1.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                        <rect width="18" height="18" x="3" y="3" rx="2" ry="2" />
                        <circle cx="9" cy="9" r="2" />
                        <path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21" />
                      </svg>
                      <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                        Belum ada foto
                      </span>
                    </div>
                  ) : (
                    <a
                      href={posterMeta.foto_narasumber}
                      target="_blank"
                      rel="noopener noreferrer"
                      title="Klik untuk melihat foto ukuran penuh"
                      className="relative mx-auto sm:mx-0 w-44 sm:w-52 aspect-[4/5] rounded-xl border border-sky-200/80 dark:border-zinc-700 bg-gradient-to-b from-sky-50 to-blue-100/70 dark:from-zinc-800 dark:to-zinc-900 overflow-hidden flex items-end justify-center shrink-0 pt-2 hover:border-blue-400 dark:hover:border-blue-500 transition-colors cursor-zoom-in"
                    >
                      {posterMeta.background_mode === 'photo' && posterMeta.foto_background_asli && (
                        <img
                          src={posterMeta.foto_background_asli}
                          alt=""
                          aria-hidden="true"
                          className="absolute inset-0 h-full w-full object-cover blur-[3px] scale-105 opacity-95"
                        />
                      )}
                      <img
                        src={posterMeta.foto_narasumber}
                        alt="Foto narasumber"
                        className="relative z-10 max-h-full max-w-full object-contain drop-shadow-[0_6px_12px_rgba(11,37,84,0.28)]"
                      />
                    </a>
                  )}
                  <div className="flex-1 space-y-3">
                    <label className="block space-y-1 text-xs">
                      <span className="font-medium text-zinc-700 dark:text-zinc-300">
                        {posterMeta.jumlah_narasumber === 2
                          ? 'Narasumber 1 (Nama | Jabatan)'
                          : 'Narasumber (Nama | Jabatan)'}
                      </span>
                      <input
                        type="text"
                        value={posterMeta.narasumber_1}
                        onChange={(e) => setPosterMeta({ ...posterMeta, narasumber_1: e.target.value })}
                        placeholder="Nama | Jabatan"
                        className="w-full rounded-md border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 px-3 py-2 text-xs"
                      />
                    </label>
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="inline-flex items-center gap-1.5 rounded-md border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 hover:bg-zinc-100 dark:hover:bg-zinc-800 active:scale-[0.98] px-2.5 py-1.5 text-[11px] font-medium text-zinc-700 dark:text-zinc-200 cursor-pointer transition-all">
                        <input
                          type="file"
                          accept="image/png,image/webp,image/jpeg"
                          onChange={handleUploadSpeakerPhoto}
                          disabled={uploadingSpeaker || loading}
                          className="sr-only"
                        />
                        {uploadingSpeaker ? 'Memproses AI...' : 'Upload / Ganti Foto'}
                      </label>
                      {posterMeta.foto_narasumber && posterMeta.foto_narasumber !== 'none' && (
                        <button
                          type="button"
                          onClick={() => {
                            const next: PosterMeta = {
                              ...posterMeta,
                              foto_narasumber: 'none',
                              foto_background_asli: '',
                              background_mode: 'ai',
                            };
                            posterMetaRef.current = next;
                            setPosterMeta(next);
                          }}
                          className="rounded-md border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/60 hover:bg-rose-100 dark:hover:bg-rose-950/90 active:scale-[0.98] px-2.5 py-1.5 text-[11px] font-medium text-rose-700 dark:text-rose-300 transition-all"
                        >
                          Hapus Foto
                        </button>
                      )}
                    </div>
                    <div className="space-y-1.5">
                      <span className="block text-[11px] font-medium text-zinc-700 dark:text-zinc-300">
                        Background Poster
                      </span>
                      <GlideTabs
                        value={(posterMeta.background_mode || 'ai') as 'ai' | 'photo'}
                        onChange={(mode) => handleSelectBackgroundMode(mode)}
                        options={[
                          { value: 'ai', label: 'Background AI' },
                          { value: 'photo', label: 'Foto Asli (Bokeh)' },
                        ]}
                      />
                      {posterMeta.background_mode === 'photo' && !posterMeta.foto_background_asli && (
                        <p className="text-[11px] text-amber-600 dark:text-amber-400">
                          Upload foto biasa yang masih punya latar agar background aslinya bisa dijadikan bokeh.
                        </p>
                      )}
                      {(posterMeta.template_id || '').startsWith('custom:') && (
                        <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                          Template kustom aktif menggunakan latar asli dari template yang diunggah.
                        </p>
                      )}
                    </div>
                    {uploadingSpeaker && speakerUploadNote && (
                      <p className="text-[11px] font-medium text-blue-600 dark:text-blue-400">
                        {speakerUploadNote}
                      </p>
                    )}
                  </div>
                </div>

                {/* Narasumber 2 (Opsional, muncul saat pilih 2 Orang) */}
                {posterMeta.jumlah_narasumber === 2 && (
                  <div className="sm:col-span-2 flex flex-col sm:flex-row sm:items-center gap-4 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/80 p-4">
                    {!posterMeta.foto_narasumber_2 || posterMeta.foto_narasumber_2 === 'none' ? (
                      <div className="mx-auto sm:mx-0 w-36 sm:w-44 aspect-[4/5] rounded-xl border border-dashed border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950/60 flex flex-col items-center justify-center text-center px-3 shrink-0">
                        <svg className="h-6 w-6 text-zinc-400 dark:text-zinc-500 mb-1.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                          <rect width="18" height="18" x="3" y="3" rx="2" ry="2" />
                          <circle cx="9" cy="9" r="2" />
                          <path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21" />
                        </svg>
                        <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                          Foto Narasumber 2
                        </span>
                      </div>
                    ) : (
                      <a
                        href={posterMeta.foto_narasumber_2}
                        target="_blank"
                        rel="noopener noreferrer"
                        title="Klik untuk melihat foto narasumber 2 ukuran penuh"
                        className="relative mx-auto sm:mx-0 w-36 sm:w-44 aspect-[4/5] rounded-xl border border-sky-200/80 dark:border-zinc-700 bg-gradient-to-b from-sky-50 to-blue-100/70 dark:from-zinc-800 dark:to-zinc-900 overflow-hidden flex items-end justify-center shrink-0 pt-2 hover:border-blue-400 dark:hover:border-blue-500 transition-colors cursor-zoom-in"
                      >
                        <img
                          src={posterMeta.foto_narasumber_2}
                          alt="Foto narasumber 2"
                          className="relative z-10 max-h-full max-w-full object-contain drop-shadow-[0_6px_12px_rgba(11,37,84,0.28)]"
                        />
                      </a>
                    )}
                    <div className="flex-1 space-y-3">
                      <label className="block space-y-1 text-xs">
                        <span className="font-medium text-zinc-700 dark:text-zinc-300">
                          Narasumber 2 (Nama | Jabatan, Opsional)
                        </span>
                        <input
                          type="text"
                          value={posterMeta.narasumber_2 || ''}
                          onChange={(e) => setPosterMeta({ ...posterMeta, narasumber_2: e.target.value })}
                          placeholder="Nama | Jabatan"
                          className="w-full rounded-md border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 px-3 py-2 text-xs"
                        />
                      </label>
                      <div className="flex flex-wrap items-center gap-2">
                        <label className="inline-flex items-center gap-1.5 rounded-md border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 hover:bg-zinc-100 dark:hover:bg-zinc-800 active:scale-[0.98] px-2.5 py-1.5 text-[11px] font-medium text-zinc-700 dark:text-zinc-200 cursor-pointer transition-all">
                          <input
                            type="file"
                            accept="image/png,image/webp,image/jpeg"
                            onChange={handleUploadSpeaker2Photo}
                            disabled={uploadingSpeaker2 || loading}
                            className="sr-only"
                          />
                          {uploadingSpeaker2 ? 'Memproses AI...' : 'Upload / Ganti Foto'}
                        </label>
                        {posterMeta.foto_narasumber_2 && posterMeta.foto_narasumber_2 !== 'none' && (
                          <button
                            type="button"
                            onClick={() => {
                              const next: PosterMeta = {
                                ...posterMeta,
                                foto_narasumber_2: 'none',
                              };
                              posterMetaRef.current = next;
                              setPosterMeta(next);
                            }}
                            className="rounded-md border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/60 hover:bg-rose-100 dark:hover:bg-rose-950/90 active:scale-[0.98] px-2.5 py-1.5 text-[11px] font-medium text-rose-700 dark:text-rose-300 transition-all"
                          >
                            Hapus Foto
                          </button>
                        )}
                      </div>
                      {uploadingSpeaker2 && speaker2UploadNote && (
                        <p className="text-[11px] font-medium text-blue-600 dark:text-blue-400">
                          {speaker2UploadNote}
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {/* Pilihan Template Poster */}
                <div className="sm:col-span-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/80 p-3.5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                        Template Poster
                      </span>
                      <span className="text-[11px] text-zinc-400 dark:text-zinc-500">
                        Pilih template bawaan atau unggah template sendiri
                      </span>
                    </div>
                    <label
                      className={`inline-flex items-center gap-1.5 rounded-md border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 hover:bg-zinc-100 dark:hover:bg-zinc-800 active:scale-[0.98] px-2.5 py-1.5 text-[11px] font-semibold text-zinc-700 dark:text-zinc-200 transition-all ${
                        uploadingTemplate || loading ? 'opacity-60 pointer-events-none' : 'cursor-pointer'
                      }`}
                    >
                      <input
                        type="file"
                        accept="image/png,image/webp,image/jpeg"
                        onChange={handleUploadTemplate}
                        disabled={uploadingTemplate || loading}
                        className="sr-only"
                      />
                      <svg className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                        <polyline points="17 8 12 3 7 8" />
                        <line x1="12" y1="3" x2="12" y2="15" />
                      </svg>
                      {uploadingTemplate ? 'Memproses Template...' : 'Upload Template'}
                    </label>
                  </div>

                  {uploadingTemplate && templateUploadNote && (
                    <p className="text-[11px] font-medium text-blue-600 dark:text-blue-400">
                      {templateUploadNote}
                    </p>
                  )}

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {(
                      [
                        {
                          id: 'classic' as const,
                          name: 'Kartu Biru',
                          desc: 'Kartu jadwal & info biru',
                          thumb: '/templates/classic.jpg',
                        },
                        {
                          id: 'minimal' as const,
                          name: 'Minimalis Terang',
                          desc: 'Bersih tanpa kotak',
                          thumb: '/templates/minimal.jpg',
                        },
                        {
                          id: 'diagonal' as const,
                          name: 'Gelombang Biru',
                          desc: 'Judul kiri & panel miring',
                          thumb: '/templates/diagonal.jpg',
                        },
                      ] as const
                    ).map((tpl) => {
                      const active = (posterMeta.template_id || 'classic') === tpl.id;
                      return (
                        <button
                          key={tpl.id}
                          type="button"
                          onClick={() => handleSelectTemplate(tpl.id)}
                          aria-pressed={active}
                          className={`group flex flex-col items-start gap-2 rounded-lg border p-2 text-left transition-all active:scale-[0.98] cursor-pointer ${
                            active
                              ? 'border-blue-600 dark:border-blue-500 bg-blue-50/70 dark:bg-blue-950/40 ring-1 ring-blue-600/20 dark:ring-blue-500/30'
                              : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-950/60 hover:border-zinc-300 dark:hover:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-900'
                          }`}
                        >
                          <SkeletonImage
                            src={tpl.thumb}
                            alt={`Pratinjau template ${tpl.name}`}
                            containerClassName="w-full aspect-[4/5] rounded-md border border-zinc-200/80 dark:border-zinc-800 bg-[#edf4ff] dark:bg-zinc-900"
                            imgClassName="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                          />
                          <div className="w-full space-y-0.5 px-0.5">
                            <div className="flex items-center justify-between gap-1">
                              <span
                                className={`text-[11px] font-semibold leading-tight truncate ${
                                  active
                                    ? 'text-blue-700 dark:text-blue-300'
                                    : 'text-zinc-800 dark:text-zinc-200'
                                }`}
                              >
                                {tpl.name}
                              </span>
                              {active && (
                                <span className="h-2 w-2 rounded-full bg-blue-600 dark:bg-blue-400 shrink-0" />
                              )}
                            </div>
                            <p className="text-[10px] leading-snug text-zinc-500 dark:text-zinc-400">
                              {tpl.desc}
                            </p>
                          </div>
                        </button>
                      );
                    })}

                    {/* Template Kustom yang Sudah Diunggah User */}
                    {(posterMeta.custom_templates || []).map((ct) => {
                      const tplId = `custom:${ct.id}` as PosterTemplateId;
                      const active = posterMeta.template_id === tplId;
                      return (
                        <div key={ct.id} className="relative">
                          <button
                            type="button"
                            onClick={() => handleSelectTemplate(tplId)}
                            aria-pressed={active}
                            className={`group w-full h-full flex flex-col items-start gap-2 rounded-lg border p-2 text-left transition-all active:scale-[0.98] cursor-pointer ${
                              active
                                ? 'border-blue-600 dark:border-blue-500 bg-blue-50/70 dark:bg-blue-950/40 ring-1 ring-blue-600/20 dark:ring-blue-500/30'
                                : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-950/60 hover:border-zinc-300 dark:hover:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-900'
                            }`}
                          >
                            <div className="relative w-full aspect-[4/5] rounded-md border border-zinc-200/80 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-900 overflow-hidden">
                              <SkeletonImage
                                src={ct.preview_url || ct.image_url}
                                alt={`Template ${ct.name}`}
                                containerClassName="h-full w-full"
                                imgClassName="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                              />
                              <span className="absolute bottom-1.5 left-1.5 z-10 rounded bg-zinc-950/70 px-1.5 py-0.5 text-[9px] font-semibold text-white backdrop-blur-xs">
                                {ct.fit_mode === 'contain' ? 'Muat Utuh' : '4:5'}
                              </span>
                            </div>
                            <div className="w-full space-y-0.5 px-0.5">
                              <div className="flex items-center justify-between gap-1">
                                <span
                                  className={`text-[11px] font-semibold leading-tight truncate ${
                                    active
                                      ? 'text-blue-700 dark:text-blue-300'
                                      : 'text-zinc-800 dark:text-zinc-200'
                                  }`}
                                >
                                  {ct.name}
                                </span>
                                {active && (
                                  <span className="h-2 w-2 rounded-full bg-blue-600 dark:bg-blue-400 shrink-0" />
                                )}
                              </div>
                              <p className="text-[10px] leading-snug text-zinc-500 dark:text-zinc-400 truncate">
                                {ct.person_removed ? 'Template kustom · AI bersih' : 'Template kustom'}
                              </p>
                            </div>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteCustomTemplate(ct.id)}
                            aria-label={`Hapus template ${ct.name}`}
                            title="Hapus template ini"
                            className="absolute top-3 right-3 z-10 inline-flex h-5 w-5 items-center justify-center rounded-full bg-zinc-950/70 text-white hover:bg-rose-600 transition-colors cursor-pointer"
                          >
                            <svg className="h-3 w-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M18 6 6 18M6 6l12 12" />
                            </svg>
                          </button>
                        </div>
                      );
                    })}

                    {/* Mode Acak */}
                    {(() => {
                      const active = posterMeta.template_id === 'random';
                      const totalPool = 3 + (posterMeta.custom_templates?.length || 0);
                      return (
                        <button
                          type="button"
                          onClick={() => handleSelectTemplate('random')}
                          aria-pressed={active}
                          className={`group flex flex-col items-start gap-2 rounded-lg border p-2 text-left transition-all active:scale-[0.98] cursor-pointer ${
                            active
                              ? 'border-blue-600 dark:border-blue-500 bg-blue-50/70 dark:bg-blue-950/40 ring-1 ring-blue-600/20 dark:ring-blue-500/30'
                              : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-950/60 hover:border-zinc-300 dark:hover:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-900'
                          }`}
                        >
                          <div className="relative w-full aspect-[4/5] rounded-md border border-zinc-200/80 dark:border-zinc-800 bg-gradient-to-br from-blue-50 via-white to-sky-100/80 dark:from-zinc-900 dark:via-zinc-900 dark:to-blue-950/40 overflow-hidden flex items-center justify-center">
                            <img
                              src="/templates/classic.jpg"
                              alt=""
                              aria-hidden="true"
                              className="absolute w-[56%] aspect-[4/5] rounded shadow-sm border border-white/80 object-cover -rotate-12 -translate-x-5 translate-y-1 opacity-85"
                            />
                            <img
                              src="/templates/diagonal.jpg"
                              alt=""
                              aria-hidden="true"
                              className="absolute w-[56%] aspect-[4/5] rounded shadow-sm border border-white/80 object-cover rotate-12 translate-x-5 translate-y-1 opacity-85"
                            />
                            <img
                              src="/templates/minimal.jpg"
                              alt=""
                              aria-hidden="true"
                              className="relative z-10 w-[58%] aspect-[4/5] rounded shadow-md border border-white object-cover"
                            />
                            <div className="absolute inset-0 z-20 flex items-center justify-center bg-zinc-950/15">
                              <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/95 dark:bg-zinc-900/95 text-blue-600 dark:text-blue-400 shadow-sm">
                                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                                  <path d="M2 18h1.4c1.3 0 2.5-.6 3.3-1.7l6.1-8.6c.7-1.1 2-1.7 3.3-1.7H22" />
                                  <path d="m18 2 4 4-4 4" />
                                  <path d="M2 6h1.9c1.5 0 2.9.9 3.6 2.2" />
                                  <path d="M22 18h-5.9c-1.3 0-2.6-.7-3.3-1.8l-.5-.8" />
                                  <path d="m18 14 4 4-4 4" />
                                </svg>
                              </span>
                            </div>
                          </div>
                          <div className="w-full space-y-0.5 px-0.5">
                            <div className="flex items-center justify-between gap-1">
                              <span
                                className={`text-[11px] font-semibold leading-tight ${
                                  active
                                    ? 'text-blue-700 dark:text-blue-300'
                                    : 'text-zinc-800 dark:text-zinc-200'
                                }`}
                              >
                                Acak ({totalPool} Template)
                              </span>
                              {active && (
                                <span className="h-2 w-2 rounded-full bg-blue-600 dark:bg-blue-400 shrink-0" />
                              )}
                            </div>
                            <p className="text-[10px] leading-snug text-zinc-500 dark:text-zinc-400">
                              Ganti otomatis tiap poster
                            </p>
                          </div>
                        </button>
                      );
                    })()}
                  </div>
                </div>

                {renderPosterFieldInput({
                  field: 'label_atas',
                  label: 'Label Atas',
                  placeholder: 'PROGRAM PELATIHAN & WORKSHOP',
                  className: 'sm:col-span-2',
                })}
                {renderPosterFieldInput({ field: 'judul_acara', label: 'Judul Acara (Besar)' })}
                {renderPosterFieldInput({ field: 'subjudul', label: 'Subjudul' })}
                {renderPosterFieldInput({ field: 'tanggal', label: 'Tanggal' })}
                {renderPosterFieldInput({ field: 'jam', label: 'Waktu / Jam' })}
                {renderPosterFieldInput({ field: 'lokasi', label: 'Lokasi' })}
                {renderPosterFieldInput({ field: 'kontak', label: 'Contact Person' })}
                {renderPosterFieldInput({
                  field: 'benefit',
                  label: 'Benefit Peserta (pisahkan koma)',
                  className: 'sm:col-span-2',
                })}
                {renderPosterFieldInput({
                  field: 'syarat',
                  label: 'Syarat / Info Pendaftaran (pisahkan koma)',
                  className: 'sm:col-span-2',
                })}
                {renderPosterFieldInput({
                  field: 'penyelenggara',
                  label: 'Footer Penyelenggara',
                  className: 'sm:col-span-2',
                })}
              </div>
            </details>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/60 px-3.5 py-3">
              <SquashToggle
                checked={autoGenerateEnabled}
                onChange={setAutoGenerateEnabled}
                label="Aktifkan Auto-Post Instagram Otomatis (1x sehari)"
              />
              <VelocityTiltHourSlider
                value={scheduleHour}
                onChange={setScheduleHour}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <MagneticButton
              type="submit"
              disabled={loading}
              strength={5}
              innerStrength={8}
              className="inline-flex items-center h-[34px] rounded-lg bg-blue-600 hover:bg-blue-700 text-white px-4 text-xs font-semibold transition-colors disabled:opacity-50"
            >
              <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
                <polyline points="17 21 17 13 7 13 7 21" />
                <polyline points="7 3 7 8 15 8" />
              </svg>
              <span>Simpan Pengaturan</span>
            </MagneticButton>
            <ProgressMorphButton
              status={genProgressStatus}
              disabled={loading}
              onClick={handleGenerateImage}
              idleLabel="Generate Gambar Sekarang"
            />
          </div>
        </form>

        {/* Hasil Generate Terbaru */}
        {latestPreview && (
          <section className="bg-white dark:bg-[#111113] border border-zinc-200 dark:border-zinc-800/90 rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-50">
                Hasil Generate Terbaru
              </h2>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 dark:border-emerald-900/70 bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-300">
                <svg className="h-3 w-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="m20 6-11 11-5-5" />
                </svg>
                Tersimpan
              </span>
            </div>
            <div className="flex flex-col sm:flex-row gap-5">
              <SkeletonImage
                src={latestPreview.imageDataUrl}
                alt="Hasil generate terbaru"
                loading="eager"
                containerClassName="w-full sm:w-48 aspect-[4/5] rounded-lg border border-zinc-200 dark:border-zinc-800 shrink-0"
                imgClassName="object-cover"
              />
              <div className="flex flex-col justify-between gap-4 flex-1">
                <div className="space-y-1.5">
                  <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400 tabular-nums">
                    {latestPreview.date}{latestPreview.city ? ` · ${latestPreview.city}` : ''}
                  </p>
                  <p className="text-sm text-zinc-700 dark:text-zinc-200 leading-relaxed whitespace-pre-line">
                    {latestPreview.caption}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleCopy(latestPreview.caption, 'Caption')}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 hover:bg-zinc-50 dark:hover:bg-zinc-800 px-3 py-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-200 transition-colors cursor-pointer"
                  >
                    Copy Caption
                  </button>
                  {latestPreview.imageUrl && (
                    <button
                      type="button"
                      onClick={() => handleCopy(latestPreview.imageUrl!, 'URL gambar')}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 hover:bg-zinc-50 dark:hover:bg-zinc-800 px-3 py-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-200 transition-colors cursor-pointer"
                    >
                      <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
                        <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
                      </svg>
                      Copy URL Gambar
                    </button>
                  )}
                  {latestPreview.imageUrl && (
                    <MagneticButton
                      type="button"
                      onClick={() => handlePublishToIg(latestPreview.imageUrl!, undefined, latestPreview.caption)}
                      disabled={loading}
                      strength={5}
                      innerStrength={8}
                      className="inline-flex items-center rounded-lg bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-zinc-950 px-3 py-1.5 text-xs font-semibold transition-colors disabled:opacity-50"
                    >
                      Post ke Instagram
                    </MagneticButton>
                  )}
                  <a
                    href={latestPreview.imageUrl || latestPreview.imageDataUrl}
                    download={`generated-${latestPreview.date}.jpg`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 hover:bg-zinc-50 dark:hover:bg-zinc-800 px-3 py-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-200 transition-colors"
                  >
                    <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                      <polyline points="7 10 12 15 17 10" />
                      <line x1="12" x2="12" y1="15" y2="3" />
                    </svg>
                    Download Gambar
                  </a>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* 3. Galeri & Riwayat Gambar */}
        <section className="space-y-4 pt-1">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-50">
                3. Galeri &amp; Riwayat Gambar
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                Riwayat poster 4:5 yang siap disalin tautannya atau diposting ke Instagram.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {images.length > 0 && (
                <>
                  <GlideTabs
                    value={galleryFilter}
                    onChange={setGalleryFilter}
                    options={[
                      { value: 'all', label: `Semua (${images.length})` },
                      {
                        value: 'favorites',
                        label: favoriteCount > 0 ? `Favorit (${favoriteCount})` : 'Favorit',
                      },
                    ]}
                  />
                  <SearchExpand
                    value={gallerySearch}
                    onChange={setGallerySearch}
                    placeholder="Cari caption / tanggal..."
                  />
                </>
              )}
              {images.length === 0 && (
                <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400 tabular-nums shrink-0">
                  0 gambar
                </span>
              )}
            </div>
          </div>

          {images.length === 0 ? (
            <div className="bg-white dark:bg-[#111113] border border-dashed border-zinc-300 dark:border-zinc-700 rounded-xl p-10 text-center">
              <p className="text-sm text-zinc-500 dark:text-zinc-400">
                Belum ada gambar yang di-generate. Klik <strong className="text-zinc-700 dark:text-zinc-200">Generate Gambar Sekarang</strong> untuk membuat gambar pertama.
              </p>
            </div>
          ) : filteredImages.length === 0 ? (
            <div className="bg-white dark:bg-[#111113] border border-dashed border-zinc-300 dark:border-zinc-700 rounded-xl p-8 text-center space-y-2.5">
              <p className="text-sm text-zinc-500 dark:text-zinc-400">
                {galleryFilter === 'favorites' && !normalizedGalleryQuery
                  ? 'Belum ada poster favorit. Klik ikon hati pada kartu poster untuk menyimpannya di sini.'
                  : 'Tidak ada poster yang cocok dengan pencarian Anda.'}
              </p>
              <button
                type="button"
                onClick={() => {
                  setGallerySearch('');
                  setGalleryFilter('all');
                }}
                className="inline-flex items-center rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 px-3 py-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-200 transition-colors cursor-pointer"
              >
                Tampilkan semua poster
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {filteredImages.map((img) => {
                const isLiked = favoriteSet.has(img.id);
                const cardCaption =
                  img.caption && img.caption !== '-' ? img.caption : img.image_prompt;
                return (
                  <article
                    key={img.id}
                    className="bg-white dark:bg-[#111113] border border-zinc-200 dark:border-zinc-800/90 rounded-xl p-3 flex flex-col gap-3 transition-shadow duration-200 hover:shadow-[0_8px_24px_-14px_rgba(0,0,0,0.22)]"
                  >
                    <div className="relative">
                      <SkeletonImage
                        src={img.image_url!}
                        alt={`Gambar ${img.post_date}`}
                        containerClassName="w-full aspect-[4/5] rounded-lg border border-zinc-100 dark:border-zinc-800"
                        imgClassName="object-cover"
                      />
                      <LiquidHeartButton
                        liked={isLiked}
                        onToggle={() => toggleFavorite(img.id)}
                        className="absolute top-2 right-2 z-10"
                      />
                    </div>
                    <div className="space-y-1 flex-1 px-0.5">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400 tabular-nums">
                          {img.post_date}
                          {formatTimeWIB(img.created_at) ? ` · ${formatTimeWIB(img.created_at)}` : ''}
                        </p>
                        {img.status === 'published' && (
                          <span className="rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-900/60 px-2 py-0.5 text-[10px] font-medium text-emerald-700 dark:text-emerald-300">
                            Terpost
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-zinc-700 dark:text-zinc-300 line-clamp-2 leading-relaxed">
                        {cardCaption}
                      </p>
                    </div>
                    <div className="pt-1">
                      <MagneticButton
                        type="button"
                        onClick={() => handlePublishToIg(img.image_url!, img.id, img.caption)}
                        disabled={loading}
                        strength={4}
                        innerStrength={7}
                        className="w-full inline-flex items-center justify-center rounded-md bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-500 dark:hover:bg-emerald-400 py-1.5 text-[11px] font-semibold text-white dark:text-zinc-950 transition-colors disabled:opacity-50"
                      >
                        Post ke Instagram
                      </MagneticButton>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleCopy(img.image_url!, 'URL gambar')}
                        className="flex-1 rounded-md border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 hover:bg-zinc-50 dark:hover:bg-zinc-800 active:scale-[0.98] py-1.5 text-[11px] font-medium text-zinc-700 dark:text-zinc-200 transition-all cursor-pointer"
                      >
                        Copy URL
                      </button>
                      <HoldToConfirmButton
                        onConfirm={() => handleDeleteImage(img.id, true)}
                        disabled={loading}
                        idleLabel="Hapus"
                        holdingLabel="Tahan..."
                        cancelledLabel="Dibatalkan"
                        durationMs={1200}
                        className="flex-1 rounded-md border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/60 hover:bg-rose-100 dark:hover:bg-rose-950/90 py-1.5 text-[11px] font-medium text-rose-700 dark:text-rose-300"
                      />
                      <OriginAwareMenu
                        placement="bottom-right"
                        ariaLabel="Opsi poster lainnya"
                        triggerClassName="h-[29px] w-8 shrink-0"
                        items={[
                          {
                            label: 'Copy Caption',
                            onClick: () => handleCopy(cardCaption, 'Caption'),
                            icon: (
                              <svg className="h-3.5 w-3.5 text-zinc-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
                                <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
                              </svg>
                            ),
                          },
                          {
                            label: 'Buka Tab Baru',
                            href: img.image_url!,
                            icon: (
                              <svg className="h-3.5 w-3.5 text-zinc-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                                <polyline points="15 3 21 3 21 9" />
                                <line x1="10" x2="21" y1="14" y2="3" />
                              </svg>
                            ),
                          },
                          {
                            label: 'Download Poster',
                            href: img.image_url!,
                            download: `poster-${img.post_date}.jpg`,
                            icon: (
                              <svg className="h-3.5 w-3.5 text-zinc-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                                <polyline points="7 10 12 15 17 10" />
                                <line x1="12" x2="12" y1="15" y2="3" />
                              </svg>
                            ),
                          },
                        ]}
                      />
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
