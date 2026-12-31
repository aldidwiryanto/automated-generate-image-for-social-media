'use client';

import React, {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';

function prefersReducedMotionNow(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReduced(mq.matches);
    sync();
    mq.addEventListener?.('change', sync);
    return () => mq.removeEventListener?.('change', sync);
  }, []);

  return reduced;
}

function isCoarsePointer(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(pointer: coarse)').matches;
}

/* ============================================================================
 * 01. Toggle Squash
 * Thumb stretches horizontally (scaleX 1.22 / scaleY 0.86) while crossing track
 * and settles back into a crisp circle.
 * ========================================================================== */
interface SquashToggleProps {
  checked: boolean;
  onChange: (next: boolean) => void;
  disabled?: boolean;
  label?: string;
  id?: string;
}

export function SquashToggle({
  checked,
  onChange,
  disabled = false,
  label,
  id,
}: SquashToggleProps) {
  const reducedMotion = useReducedMotion();
  const [stretching, setStretching] = useState(false);
  const [pressing, setPressing] = useState(false);
  const stretchTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (stretchTimerRef.current) window.clearTimeout(stretchTimerRef.current);
    };
  }, []);

  const triggerToggle = () => {
    if (disabled) return;
    if (!reducedMotion) {
      setStretching(true);
      if (stretchTimerRef.current) window.clearTimeout(stretchTimerRef.current);
      stretchTimerRef.current = window.setTimeout(() => setStretching(false), 185);
    }
    onChange(!checked);
  };

  const isSquashed = !reducedMotion && (pressing || stretching);
  const thumbTransform = `translate3d(${checked ? 20 : 0}px, 0, 0) scaleX(${
    isSquashed ? 1.24 : 1
  }) scaleY(${isSquashed ? 0.86 : 1})`;

  return (
    <div className="inline-flex items-center gap-2.5">
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        disabled={disabled}
        onClick={triggerToggle}
        onPointerDown={() => !disabled && setPressing(true)}
        onPointerUp={() => setPressing(false)}
        onPointerLeave={() => setPressing(false)}
        onPointerCancel={() => setPressing(false)}
        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
          checked
            ? 'bg-blue-600 dark:bg-blue-500 shadow-[inset_0_1px_2px_rgba(0,0,0,0.16)]'
            : 'bg-zinc-300 dark:bg-zinc-700 shadow-[inset_0_1px_2px_rgba(0,0,0,0.12)]'
        }`}
      >
        <span
          aria-hidden="true"
          style={{
            transform: thumbTransform,
            transformOrigin: checked ? 'right center' : 'left center',
            transition: reducedMotion
              ? 'none'
              : 'transform 280ms cubic-bezier(0.34, 1.38, 0.64, 1)',
          }}
          className="pointer-events-none block h-5 w-5 rounded-full bg-white shadow-[0_1px_3px_rgba(0,0,0,0.24)] will-change-transform"
        />
      </button>
      {label && (
        <button
          type="button"
          onClick={triggerToggle}
          disabled={disabled}
          className="text-left text-xs text-zinc-700 dark:text-zinc-300 cursor-pointer select-none disabled:opacity-50"
        >
          {label}
        </button>
      )}
    </div>
  );
}

/* ============================================================================
 * 02. Hold to Confirm
 * Destructive button with 1.2s horizontal scaleX(0 -> 1) fill from left edge.
 * Early release cancels immediately and springs back to 0. Supports Space/Enter.
 * ========================================================================== */
interface HoldToConfirmButtonProps {
  onConfirm: () => void | Promise<void>;
  idleLabel?: string;
  holdingLabel?: string;
  cancelledLabel?: string;
  durationMs?: number;
  disabled?: boolean;
  className?: string;
  title?: string;
}

export function HoldToConfirmButton({
  onConfirm,
  idleLabel = 'Hapus',
  holdingLabel = 'Tahan...',
  cancelledLabel = 'Dibatalkan',
  durationMs = 1200,
  disabled = false,
  className = '',
  title = 'Tahan 1,2 detik untuk menghapus',
}: HoldToConfirmButtonProps) {
  const reducedMotion = useReducedMotion();
  const [progress, setProgress] = useState(0);
  const [holding, setHolding] = useState(false);
  const [cancelled, setCancelled] = useState(false);
  const [cancelHint, setCancelHint] = useState(cancelledLabel);

  const rafRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(0);
  const confirmedRef = useRef(false);
  const holdingRef = useRef(false);
  const cancelNoticeTimerRef = useRef<number | null>(null);

  const stopLoop = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      stopLoop();
      if (cancelNoticeTimerRef.current) window.clearTimeout(cancelNoticeTimerRef.current);
    };
  }, [stopLoop]);

  const startHold = useCallback(() => {
    if (disabled || holdingRef.current) return;
    holdingRef.current = true;
    confirmedRef.current = false;
    setHolding(true);
    setCancelled(false);
    if (cancelNoticeTimerRef.current) window.clearTimeout(cancelNoticeTimerRef.current);

    startTimeRef.current = performance.now();

    const tick = (now: number) => {
      if (!holdingRef.current) return;
      const elapsed = now - startTimeRef.current;
      const ratio = Math.min(1, elapsed / durationMs);
      setProgress(ratio);

      if (ratio >= 1) {
        holdingRef.current = false;
        confirmedRef.current = true;
        setHolding(false);
        stopLoop();
        void onConfirm();
        window.setTimeout(() => setProgress(0), 220);
        return;
      }

      rafRef.current = window.requestAnimationFrame(tick);
    };

    rafRef.current = window.requestAnimationFrame(tick);
  }, [disabled, durationMs, onConfirm, stopLoop]);

  const cancelHold = useCallback(() => {
    if (!holdingRef.current) return;
    const elapsed = performance.now() - startTimeRef.current;
    holdingRef.current = false;
    setHolding(false);
    stopLoop();
    setProgress(0);

    if (!confirmedRef.current) {
      setCancelHint(elapsed < 220 ? 'Tahan 1,2d' : cancelledLabel);
      setCancelled(true);
      if (cancelNoticeTimerRef.current) window.clearTimeout(cancelNoticeTimerRef.current);
      cancelNoticeTimerRef.current = window.setTimeout(() => setCancelled(false), 850);
    }
  }, [cancelledLabel, stopLoop]);

  return (
    <button
      type="button"
      disabled={disabled}
      title={title}
      onPointerDown={(e) => {
        if (e.button !== 0 && e.pointerType === 'mouse') return;
        e.currentTarget.setPointerCapture?.(e.pointerId);
        startHold();
      }}
      onPointerUp={cancelHold}
      onPointerLeave={cancelHold}
      onPointerCancel={cancelHold}
      onKeyDown={(e) => {
        if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
          e.preventDefault();
          startHold();
        }
      }}
      onKeyUp={(e) => {
        if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault();
          cancelHold();
        }
      }}
      onBlur={cancelHold}
      className={`relative overflow-hidden select-none touch-none transition-transform duration-150 active:scale-[0.98] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${className}`}
    >
      <span
        aria-hidden="true"
        style={{
          transform: `scaleX(${progress})`,
          transformOrigin: 'left center',
          transition: holding
            ? 'none'
            : reducedMotion
            ? 'none'
            : 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
        className="pointer-events-none absolute inset-0 bg-rose-600/90 dark:bg-rose-500/85 will-change-transform"
      />
      <span
        className={`relative z-10 inline-flex items-center justify-center gap-1 transition-colors duration-150 ${
          progress > 0.45 ? 'text-white' : ''
        }`}
      >
        {holding ? holdingLabel : cancelled ? cancelHint : idleLabel}
      </span>
    </button>
  );
}

/* ============================================================================
 * 03. Magnetic Button
 * Smooth rAF damped spring pulling outer button and inner content subtly toward
 * pointer, then springing cleanly back to (0, 0) on leave.
 * ========================================================================== */
interface MagneticButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  strength?: number;
  innerStrength?: number;
  children: React.ReactNode;
}

export function MagneticButton({
  strength = 6,
  innerStrength = 9,
  className = '',
  disabled,
  children,
  onPointerMove,
  onPointerLeave,
  ...props
}: MagneticButtonProps) {
  const btnRef = useRef<HTMLButtonElement | null>(null);
  const innerRef = useRef<HTMLSpanElement | null>(null);
  const rafRef = useRef<number | null>(null);

  const stateRef = useRef({
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    tx: 0,
    ty: 0,
    lastTs: 0,
  });

  const stopAnim = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  useEffect(() => {
    return stopAnim;
  }, [stopAnim]);

  const runSpring = useCallback(() => {
    if (rafRef.current !== null) return;
    stateRef.current.lastTs = performance.now();

    const step = (now: number) => {
      const s = stateRef.current;
      const dt = Math.min((now - s.lastTs) / 1000, 0.032) || 0.016;
      s.lastTs = now;

      const stiffness = 420;
      const damping = 28;

      const ax = (s.tx - s.x) * stiffness - s.vx * damping;
      const ay = (s.ty - s.y) * stiffness - s.vy * damping;

      s.vx += ax * dt;
      s.vy += ay * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;

      const outerRatio = strength;
      const innerRatio = innerStrength - strength;

      if (btnRef.current) {
        btnRef.current.style.transform = `translate3d(${(s.x * outerRatio).toFixed(2)}px, ${(
          s.y * outerRatio
        ).toFixed(2)}px, 0)`;
      }
      if (innerRef.current) {
        innerRef.current.style.transform = `translate3d(${(s.x * innerRatio).toFixed(2)}px, ${(
          s.y * innerRatio
        ).toFixed(2)}px, 0)`;
      }

      const settled =
        Math.abs(s.tx - s.x) < 0.002 &&
        Math.abs(s.ty - s.y) < 0.002 &&
        Math.abs(s.vx) < 0.005 &&
        Math.abs(s.vy) < 0.005;

      if (settled) {
        s.x = s.tx;
        s.y = s.ty;
        s.vx = 0;
        s.vy = 0;
        if (btnRef.current && s.tx === 0 && s.ty === 0) {
          btnRef.current.style.transform = '';
        }
        if (innerRef.current && s.tx === 0 && s.ty === 0) {
          innerRef.current.style.transform = '';
        }
        rafRef.current = null;
        return;
      }

      rafRef.current = window.requestAnimationFrame(step);
    };

    rafRef.current = window.requestAnimationFrame(step);
  }, [innerStrength, strength]);

  const handleMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    onPointerMove?.(e);
    if (disabled || prefersReducedMotionNow() || isCoarsePointer()) return;
    const el = btnRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    stateRef.current.tx = Math.max(-1, Math.min(1, nx));
    stateRef.current.ty = Math.max(-1, Math.min(1, ny));
    runSpring();
  };

  const handleLeave = (e: React.PointerEvent<HTMLButtonElement>) => {
    onPointerLeave?.(e);
    stateRef.current.tx = 0;
    stateRef.current.ty = 0;
    runSpring();
  };

  return (
    <button
      ref={btnRef}
      disabled={disabled}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      className={`cursor-pointer will-change-transform active:scale-[0.98] ${className}`}
      {...props}
    >
      <span
        ref={innerRef}
        className="inline-flex items-center justify-center gap-2 will-change-transform pointer-events-none"
      >
        {children}
      </span>
    </button>
  );
}

/* ============================================================================
 * 04. Tab Pill Glide
 * Measures active tab offsetLeft & offsetWidth and glides a crisp indicator
 * pill smoothly with cubic-bezier(0.22, 1, 0.36, 1).
 * ========================================================================== */
export interface GlideTabOption<T extends string | number> {
  value: T;
  label: React.ReactNode;
}

interface GlideTabsProps<T extends string | number> {
  options: GlideTabOption<T>[];
  value: T;
  onChange: (value: T) => void;
  fullWidth?: boolean;
  size?: 'xs' | 'sm';
  className?: string;
}

export function GlideTabs<T extends string | number>({
  options,
  value,
  onChange,
  fullWidth = false,
  size = 'xs',
  className = '',
}: GlideTabsProps<T>) {
  const reducedMotion = useReducedMotion();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const buttonRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const [pill, setPill] = useState<{ left: number; width: number; ready: boolean }>({
    left: 0,
    width: 0,
    ready: false,
  });
  const [animatePill, setAnimatePill] = useState(false);

  const activeIndex = options.findIndex((o) => o.value === value);

  const measure = useCallback(() => {
    const activeBtn = buttonRefs.current[activeIndex];
    if (!activeBtn) return;
    const nextLeft = activeBtn.offsetLeft;
    const nextWidth = activeBtn.offsetWidth;
    setPill((prev) =>
      prev.ready && prev.left === nextLeft && prev.width === nextWidth
        ? prev
        : { left: nextLeft, width: nextWidth, ready: true }
    );
  }, [activeIndex]);

  useLayoutEffect(() => {
    measure();
  }, [measure, options.length]);

  useEffect(() => {
    if (!pill.ready) return;
    const id = window.requestAnimationFrame(() => setAnimatePill(true));
    return () => window.cancelAnimationFrame(id);
  }, [pill.ready]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => measure());
    ro.observe(el);
    for (const btn of buttonRefs.current) {
      if (btn) ro.observe(btn);
    }
    return () => ro.disconnect();
  }, [measure, options.length]);

  const padClass = size === 'sm' ? 'py-1.5 px-3 text-xs' : 'py-1 px-3 text-[11px]';

  return (
    <div
      ref={containerRef}
      role="tablist"
      className={`relative ${
        fullWidth ? 'grid w-full' : 'inline-flex'
      } items-center rounded-lg bg-zinc-100 dark:bg-zinc-950 p-1 border border-zinc-200/80 dark:border-zinc-800 ${className}`}
      style={
        fullWidth
          ? { gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }
          : undefined
      }
    >
      <span
        aria-hidden="true"
        style={{
          width: `${pill.width}px`,
          transform: `translate3d(${pill.left}px, 0, 0)`,
          opacity: pill.ready ? 1 : 0,
          transition:
            animatePill && !reducedMotion
              ? 'transform 340ms cubic-bezier(0.22, 1, 0.36, 1), width 340ms cubic-bezier(0.22, 1, 0.36, 1)'
              : 'none',
        }}
        className="pointer-events-none absolute top-1 bottom-1 left-0 rounded-md bg-white dark:bg-zinc-800 border border-zinc-200/50 dark:border-zinc-700/80 shadow-xs will-change-transform"
      />
      {options.map((opt, idx) => {
        const active = opt.value === value;
        return (
          <button
            key={String(opt.value)}
            ref={(el) => {
              buttonRefs.current[idx] = el;
            }}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(opt.value)}
            className={`relative z-10 rounded-md font-semibold transition-colors duration-250 cursor-pointer whitespace-nowrap ${padClass} ${
              active
                ? 'text-zinc-900 dark:text-zinc-50'
                : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200'
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

/* ============================================================================
 * 05. Skeleton Handoff
 * Shimmer skeleton locked to identical dimensions with smooth clip-path &
 * opacity wipe when the live image loads (zero layout shift).
 * ========================================================================== */
interface SkeletonImageProps {
  src: string;
  alt: string;
  containerClassName?: string;
  imgClassName?: string;
  loading?: 'eager' | 'lazy';
}

export function SkeletonImage({
  src,
  alt,
  containerClassName = '',
  imgClassName = '',
  loading = 'lazy',
}: SkeletonImageProps) {
  const reducedMotion = useReducedMotion();
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setLoaded(false);
    const el = imgRef.current;
    if (el && el.complete && el.naturalWidth > 0) {
      setLoaded(true);
    }
  }, [src]);

  return (
    <div className={`relative overflow-hidden ${containerClassName}`}>
      <div
        aria-hidden="true"
        className={`ui-skeleton-shimmer absolute inset-0 transition-opacity duration-400 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          loaded ? 'opacity-0 pointer-events-none' : 'opacity-100'
        }`}
      />
      <img
        ref={imgRef}
        src={src}
        alt={alt}
        loading={loading}
        onLoad={() => setLoaded(true)}
        onError={() => setLoaded(true)}
        style={{
          opacity: loaded ? 1 : 0,
          clipPath: loaded ? 'inset(0% 0% 0% 0%)' : 'inset(0% 0% 7% 0%)',
          transform: loaded ? 'scale(1)' : 'scale(1.018)',
          transition: reducedMotion
            ? 'opacity 150ms ease'
            : 'opacity 380ms cubic-bezier(0.22, 1, 0.36, 1), clip-path 440ms cubic-bezier(0.22, 1, 0.36, 1), transform 440ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
        className={`h-full w-full will-change-[opacity,transform,clip-path] ${imgClassName}`}
      />
    </div>
  );
}

/* ============================================================================
 * 06. Button to Progress
 * Action button morphs into an inline slim progress bar showing live percent,
 * then settles into a compact check-icon success pill before restoring cleanly.
 * ========================================================================== */
export type ProgressMorphStatus = 'idle' | 'running' | 'done';

interface ProgressMorphButtonProps {
  status: ProgressMorphStatus;
  disabled?: boolean;
  onClick: () => void;
  idleLabel: string;
  runningLabel?: string;
  doneLabel?: string;
}

export function ProgressMorphButton({
  status,
  disabled = false,
  onClick,
  idleLabel,
  runningLabel = 'Membuat poster...',
  doneLabel = 'Poster siap!',
}: ProgressMorphButtonProps) {
  const reducedMotion = useReducedMotion();
  const [pct, setPct] = useState(0);

  useEffect(() => {
    if (status === 'idle') {
      setPct(0);
      return;
    }
    if (status === 'done') {
      setPct(100);
      return;
    }

    setPct(8);
    const started = performance.now();
    const timer = window.setInterval(() => {
      const elapsedSec = (performance.now() - started) / 1000;
      // Smooth asymptotic progress up to 92% while server renders
      const next = Math.min(92, Math.round(8 + 84 * (1 - Math.exp(-elapsedSec / 4.2))));
      setPct(next);
    }, 140);

    return () => window.clearInterval(timer);
  }, [status]);

  const isRunning = status === 'running';
  const isDone = status === 'done';

  return (
    <div
      className={`relative inline-flex items-center justify-center transition-all duration-350 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        isRunning
          ? 'overflow-hidden h-[34px] w-[238px] rounded-full border border-emerald-200 dark:border-emerald-800/80 bg-emerald-50/90 dark:bg-emerald-950/50 px-3.5'
          : isDone
          ? 'overflow-hidden h-[34px] w-[140px] rounded-full border border-emerald-300 dark:border-emerald-700 bg-emerald-600 dark:bg-emerald-500 text-white dark:text-zinc-950 shadow-xs'
          : 'overflow-visible h-[34px] w-auto rounded-lg'
      }`}
    >
      {isRunning ? (
        <div
          role="progressbar"
          aria-valuenow={pct}
          aria-valuemin={0}
          aria-valuemax={100}
          className="flex w-full items-center gap-3"
        >
          <div className="relative h-2 flex-1 overflow-hidden rounded-full bg-emerald-200/80 dark:bg-emerald-900/70">
            <div
              style={{
                transform: `scaleX(${Math.max(0.05, pct / 100)})`,
                transformOrigin: 'left center',
                transition: reducedMotion
                  ? 'none'
                  : 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)',
              }}
              className="h-full w-full rounded-full bg-emerald-600 dark:bg-emerald-400 will-change-transform"
            />
          </div>
          <span className="text-[11px] font-semibold text-emerald-800 dark:text-emerald-200 tabular-nums shrink-0">
            {pct}%
          </span>
          <span className="sr-only">{runningLabel}</span>
        </div>
      ) : isDone ? (
        <div className="inline-flex items-center justify-center gap-1.5 text-xs font-semibold">
          <svg
            className="h-3.5 w-3.5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path className="ui-check-draw" d="m5 12 5 5L20 7" />
          </svg>
          <span>{doneLabel}</span>
        </div>
      ) : (
        <MagneticButton
          type="button"
          onClick={onClick}
          disabled={disabled}
          className="inline-flex items-center justify-center gap-2 h-[34px] rounded-lg bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-zinc-950 px-4 text-xs font-semibold transition-colors disabled:opacity-50"
        >
          <svg
            className="h-3.5 w-3.5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M12 3l1.9 5.8a2 2 0 0 0 1.3 1.3L21 12l-5.8 1.9a2 2 0 0 0-1.3 1.3L12 21l-1.9-5.8a2 2 0 0 0-1.3-1.3L3 12l5.8-1.9a2 2 0 0 0 1.3-1.3L12 3z" />
          </svg>
          <span>{idleLabel}</span>
        </MagneticButton>
      )}
    </div>
  );
}

/* ============================================================================
 * 07. Origin Aware Menu
 * Popover scaling directly out of its trigger corner (transform-origin matched
 * to placement), 180ms ease-out, with Escape & outside-click dismissal.
 * ========================================================================== */
export interface OriginMenuItem {
  label: string;
  onClick?: () => void;
  href?: string;
  download?: string;
  icon?: React.ReactNode;
}

interface OriginAwareMenuProps {
  items: OriginMenuItem[];
  placement?: 'top-right' | 'bottom-right';
  ariaLabel?: string;
  triggerClassName?: string;
}

export function OriginAwareMenu({
  items,
  placement = 'bottom-right',
  ariaLabel = 'Menu aksi lainnya',
  triggerClassName = '',
}: OriginAwareMenuProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const panelPos =
    placement === 'top-right'
      ? 'top-full right-0 mt-1.5 origin-top-right'
      : 'bottom-full right-0 mb-1.5 origin-bottom-right';

  return (
    <div ref={rootRef} className="relative inline-flex">
      <button
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={`inline-flex items-center justify-center rounded-md border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 hover:bg-zinc-50 dark:hover:bg-zinc-800 text-zinc-600 dark:text-zinc-300 transition-all active:scale-[0.96] cursor-pointer ${triggerClassName}`}
      >
        <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="currentColor">
          <circle cx="5" cy="12" r="1.8" />
          <circle cx="12" cy="12" r="1.8" />
          <circle cx="19" cy="12" r="1.8" />
        </svg>
      </button>

      {open && (
        <div
          role="menu"
          className={`ui-origin-menu-in absolute z-30 min-w-[152px] rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white/98 dark:bg-zinc-900/98 p-1 shadow-[0_10px_30px_-10px_rgba(0,0,0,0.22)] backdrop-blur-md ${panelPos}`}
        >
          {items.map((item) => {
            if (item.href) {
              return (
                <a
                  key={item.label}
                  role="menuitem"
                  href={item.href}
                  download={item.download}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setOpen(false)}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                >
                  {item.icon}
                  <span>{item.label}</span>
                </a>
              );
            }
            return (
              <button
                key={item.label}
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpen(false);
                  item.onClick?.();
                }}
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ============================================================================
 * 08. Search Expand
 * Compact circular icon button that expands into a pill search field on click
 * or Cmd/Ctrl+K, auto-focuses, traps Escape to clear & collapse, and collapses
 * cleanly when blurred while empty.
 * ========================================================================== */
interface SearchExpandProps {
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
}

export function SearchExpand({
  value,
  onChange,
  placeholder = 'Cari caption / tanggal...',
}: SearchExpandProps) {
  const [expanded, setExpanded] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const isOpen = expanded || value.length > 0;

  useEffect(() => {
    const onGlobalKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setExpanded(true);
        window.setTimeout(() => inputRef.current?.focus(), 60);
      }
    };
    window.addEventListener('keydown', onGlobalKey);
    return () => window.removeEventListener('keydown', onGlobalKey);
  }, []);

  const openSearch = () => {
    setExpanded(true);
    window.setTimeout(() => inputRef.current?.focus(), 60);
  };

  return (
    <div
      className={`relative flex items-center h-8 rounded-full border transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        isOpen
          ? 'w-48 sm:w-60 border-blue-500/60 dark:border-blue-500/60 bg-white dark:bg-zinc-900 shadow-xs ring-2 ring-blue-500/15'
          : 'w-8 border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800'
      }`}
    >
      <button
        type="button"
        onClick={openSearch}
        aria-label="Cari di galeri (Ctrl+K)"
        title="Cari di galeri (Ctrl+K)"
        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200 cursor-pointer"
      >
        <svg
          className="h-3.5 w-3.5"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
      </button>

      <input
        ref={inputRef}
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onFocus={() => setExpanded(true)}
        onBlur={() => {
          if (!value.trim()) setExpanded(false);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            onChange('');
            setExpanded(false);
            inputRef.current?.blur();
          }
        }}
        placeholder={placeholder}
        tabIndex={isOpen ? 0 : -1}
        aria-hidden={!isOpen}
        className={`h-full bg-transparent text-xs text-zinc-800 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none transition-opacity duration-200 ${
          isOpen
            ? 'w-full pr-7 opacity-100 delay-75'
            : 'w-0 p-0 opacity-0 pointer-events-none'
        }`}
      />

      {value && (
        <button
          type="button"
          onClick={() => {
            onChange('');
            inputRef.current?.focus();
          }}
          aria-label="Bersihkan pencarian"
          className="absolute right-2 inline-flex h-4 w-4 items-center justify-center rounded-full text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 cursor-pointer"
        >
          <svg
            className="h-3 w-3"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M18 6 6 18M6 6l12 12" />
          </svg>
        </button>
      )}
    </div>
  );
}

/* ============================================================================
 * 09. Velocity Tilt
 * Interactive range slider (00:00 - 23:00 WIB) with floating numeric pill above
 * thumb tilting [-14deg, 14deg] proportional to horizontal drag velocity using
 * rAF spring physics (stiffness: 350, damping: 22).
 * ========================================================================== */
interface VelocityTiltHourSliderProps {
  value: number;
  onChange: (hour: number) => void;
  disabled?: boolean;
}

export function VelocityTiltHourSlider({
  value,
  onChange,
  disabled = false,
}: VelocityTiltHourSliderProps) {
  const [dragging, setDragging] = useState(false);
  const [focused, setFocused] = useState(false);
  const tooltipRef = useRef<HTMLDivElement | null>(null);

  const tiltRef = useRef({
    angle: 0,
    vel: 0,
    target: 0,
    prevX: 0,
    prevT: 0,
    lastFrame: 0,
    rafId: null as number | null,
    decayTimer: null as number | null,
  });

  const startTiltSpring = useCallback(() => {
    const s = tiltRef.current;
    if (s.rafId !== null) return;
    s.lastFrame = performance.now();

    const step = (now: number) => {
      const dt = Math.min((now - s.lastFrame) / 1000, 0.032) || 0.016;
      s.lastFrame = now;

      const stiffness = 350;
      const damping = 22;
      const acc = (s.target - s.angle) * stiffness - s.vel * damping;
      s.vel += acc * dt;
      s.angle += s.vel * dt;

      if (tooltipRef.current) {
        tooltipRef.current.style.transform = `translate3d(-50%, 0, 0) rotate(${s.angle.toFixed(
          2
        )}deg)`;
      }

      if (Math.abs(s.target - s.angle) < 0.04 && Math.abs(s.vel) < 0.08) {
        s.angle = s.target;
        s.vel = 0;
        if (tooltipRef.current) {
          tooltipRef.current.style.transform = `translate3d(-50%, 0, 0) rotate(${s.angle.toFixed(
            2
          )}deg)`;
        }
        s.rafId = null;
        return;
      }

      s.rafId = window.requestAnimationFrame(step);
    };

    s.rafId = window.requestAnimationFrame(step);
  }, []);

  useEffect(() => {
    return () => {
      const s = tiltRef.current;
      if (s.rafId !== null) window.cancelAnimationFrame(s.rafId);
      if (s.decayTimer !== null) window.clearTimeout(s.decayTimer);
    };
  }, []);

  const handlePointerMove = (e: React.PointerEvent<HTMLInputElement>) => {
    if (!dragging || prefersReducedMotionNow()) return;
    const s = tiltRef.current;
    const now = performance.now();
    if (s.prevT > 0) {
      const dt = Math.max(8, now - s.prevT);
      const vx = (e.clientX - s.prevX) / dt; // px per ms
      const clamped = Math.max(-14, Math.min(14, vx * 16));
      s.target = clamped;
      startTiltSpring();
    }
    s.prevX = e.clientX;
    s.prevT = now;

    if (s.decayTimer !== null) window.clearTimeout(s.decayTimer);
    s.decayTimer = window.setTimeout(() => {
      tiltRef.current.target = 0;
      startTiltSpring();
    }, 65);
  };

  const endDrag = () => {
    setDragging(false);
    tiltRef.current.prevT = 0;
    tiltRef.current.target = 0;
    startTiltSpring();
  };

  const clampedHour = Math.max(0, Math.min(23, Math.round(value)));
  const percent = (clampedHour / 23) * 100;
  const formattedHour = `${String(clampedHour).padStart(2, '0')}:00 WIB`;

  return (
    <div className="flex items-center gap-3">
      <span className="text-xs text-zinc-600 dark:text-zinc-400 shrink-0">Jam:</span>
      <div className="relative flex items-center w-36 sm:w-44 h-7">
        {/* Floating Velocity-Tilting Tooltip Pill */}
        <div
          ref={tooltipRef}
          style={{
            left: `calc(${percent}% + ${(0.5 - percent / 100) * 14}px)`,
            transform: 'translate3d(-50%, 0, 0) rotate(0deg)',
          }}
          className={`pointer-events-none absolute -top-8 z-20 rounded-md bg-zinc-900 dark:bg-zinc-100 px-2 py-0.5 text-[10px] font-semibold text-white dark:text-zinc-950 shadow-sm tabular-nums whitespace-nowrap origin-bottom transition-opacity duration-150 will-change-transform ${
            dragging || focused ? 'opacity-100' : 'opacity-0'
          }`}
        >
          {formattedHour}
          <span
            aria-hidden="true"
            className="absolute left-1/2 -bottom-1 h-2 w-2 -translate-x-1/2 rotate-45 bg-zinc-900 dark:bg-zinc-100"
          />
        </div>

        {/* Custom Track */}
        <div className="relative h-1.5 w-full rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
          <div
            style={{ width: `${percent}%` }}
            className="h-full rounded-full bg-blue-600 dark:bg-blue-500"
          />
        </div>

        {/* Visual Thumb */}
        <span
          aria-hidden="true"
          style={{
            left: `calc(${percent}% + ${(0.5 - percent / 100) * 14}px)`,
          }}
          className={`pointer-events-none absolute top-1/2 -translate-x-1/2 -translate-y-1/2 h-4 w-4 rounded-full border-2 border-blue-600 dark:border-blue-400 bg-white dark:bg-zinc-950 shadow-xs transition-transform duration-150 ${
            dragging ? 'scale-115 ring-4 ring-blue-500/20' : 'scale-100'
          }`}
        />

        {/* Accessible Range Input Overlay */}
        <input
          type="range"
          min={0}
          max={23}
          step={1}
          disabled={disabled}
          value={clampedHour}
          aria-label="Jam auto-post WIB"
          onChange={(e) => onChange(Number(e.target.value))}
          onPointerDown={(e) => {
            setDragging(true);
            tiltRef.current.prevX = e.clientX;
            tiltRef.current.prevT = performance.now();
          }}
          onPointerMove={handlePointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          className="absolute inset-0 h-full w-full opacity-0 cursor-grab active:cursor-grabbing disabled:cursor-not-allowed"
        />
      </div>
      <span className="min-w-[68px] rounded-md border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2 py-1 text-center text-[11px] font-semibold text-zinc-900 dark:text-zinc-100 tabular-nums shrink-0">
        {formattedHour}
      </span>
    </div>
  );
}

/* ============================================================================
 * 10. Liquid Heart
 * Heart SVG filled upward by a clipped rising liquid wave with gentle tap pop
 * and 6-dot micro-burst when toggled on.
 * ========================================================================== */
interface LiquidHeartButtonProps {
  liked: boolean;
  onToggle: () => void;
  ariaLabel?: string;
  className?: string;
}

const BURST_ANGLES = [0, 60, 120, 180, 240, 300];

export function LiquidHeartButton({
  liked,
  onToggle,
  ariaLabel,
  className = '',
}: LiquidHeartButtonProps) {
  const reducedMotion = useReducedMotion();
  const clipId = useId();
  const [burstKey, setBurstKey] = useState(0);
  const [popKey, setPopKey] = useState(0);

  const handleClick = () => {
    const nextLiked = !liked;
    setPopKey((k) => k + 1);
    if (nextLiked) setBurstKey((k) => k + 1);
    onToggle();
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-pressed={liked}
      aria-label={ariaLabel || (liked ? 'Hapus dari favorit' : 'Tandai sebagai favorit')}
      title={liked ? 'Hapus dari favorit' : 'Simpan ke favorit'}
      className={`relative inline-flex h-8 w-8 items-center justify-center rounded-full border border-zinc-200/80 dark:border-zinc-700/80 bg-white/90 dark:bg-zinc-950/80 backdrop-blur-sm shadow-xs hover:scale-105 active:scale-95 transition-transform cursor-pointer ${className}`}
    >
      {/* Micro-burst dots when liked */}
      {burstKey > 0 && liked && (
        <span
          key={burstKey}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex items-center justify-center"
        >
          {BURST_ANGLES.map((deg) => (
            <span
              key={deg}
              style={{ ['--burst-angle' as string]: `${deg}deg` }}
              className="ui-heart-burst-dot absolute h-1 w-1 rounded-full bg-rose-500"
            />
          ))}
        </span>
      )}

      <svg
        key={popKey}
        className={`h-4 w-4 overflow-visible ${popKey > 0 ? 'ui-heart-pop' : ''}`}
        viewBox="0 0 24 24"
      >
        <defs>
          <clipPath id={clipId}>
            <path d="M12 20.6C12 20.6 3.5 15.1 3.5 8.9C3.5 6.1 5.7 4 8.4 4C10.1 4 11.4 4.9 12 6.1C12.6 4.9 13.9 4 15.6 4C18.3 4 20.5 6.1 20.5 8.9C20.5 15.1 12 20.6 12 20.6Z" />
          </clipPath>
        </defs>

        {/* Rising liquid fill clipped to heart silhouette */}
        <g clipPath={`url(#${clipId})`}>
          <g
            style={{
              transform: `translateY(${liked ? 0 : 22}px)`,
              transition: reducedMotion
                ? 'none'
                : 'transform 520ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            <path
              className={liked ? 'ui-liquid-wave' : ''}
              d="M0 3 Q6 0 12 3 T24 3 T36 3 T48 3 L48 26 L0 26 Z"
              fill="#f43f5e"
            />
          </g>
        </g>

        {/* Heart crisp outline */}
        <path
          d="M12 20.6C12 20.6 3.5 15.1 3.5 8.9C3.5 6.1 5.7 4 8.4 4C10.1 4 11.4 4.9 12 6.1C12.6 4.9 13.9 4 15.6 4C18.3 4 20.5 6.1 20.5 8.9C20.5 15.1 12 20.6 12 20.6Z"
          fill="none"
          stroke={liked ? '#e11d48' : 'currentColor'}
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={liked ? '' : 'text-zinc-500 dark:text-zinc-400'}
        />
      </svg>
    </button>
  );
}

/* ============================================================================
 * 11. Animated Eye Toggle (Smooth & Slow Eyelid Open / Close)
 * Morphs the upper eyelid cubic Bezier curve and live aperture clipPath at
 * 60/120fps via rAF with zero per-frame React re-renders.
 * ========================================================================== */
interface AnimatedEyeButtonProps {
  visible: boolean;
  onToggle: () => void;
  durationMs?: number;
  className?: string;
}

function easeInOutVelvet(t: number): number {
  const sine = 0.5 - 0.5 * Math.cos(Math.PI * t);
  const cubic = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  return 0.55 * sine + 0.45 * cubic;
}

function computeEyeGeometry(p: number) {
  const clamped = Math.max(0, Math.min(1, p));
  // Both lids meet at ctrlY = 17.6 when closed; when wide open, upper sweeps to 2.2 (apex 4.65)
  // and lower relaxes down to 21.8 (trough 19.35) for a full 14.7px wide-open eye aperture.
  const closedCtrlY = 17.6;
  const upperCtrlY = closedCtrlY + (2.2 - closedCtrlY) * clamped;
  const lowerCtrlY = closedCtrlY + (21.8 - closedCtrlY) * clamped;

  const upperLidD = `M 1.5 12 C 5.5 ${upperCtrlY.toFixed(2)} 18.5 ${upperCtrlY.toFixed(
    2
  )} 22.5 12`;
  const lowerLidD = `M 1.5 12 C 5.5 ${lowerCtrlY.toFixed(2)} 18.5 ${lowerCtrlY.toFixed(
    2
  )} 22.5 12`;
  const clipD = `${upperLidD} C 18.5 ${lowerCtrlY.toFixed(2)} 5.5 ${lowerCtrlY.toFixed(
    2
  )} 1.5 12 Z`;

  // Upper lid fades seamlessly onto lower lid in the last 12% to avoid double-stroke thickness
  const upperLidOpacity = clamped < 0.12 ? clamped / 0.12 : 1;

  // Iris subtly settles upward into center (12, 12) as the lid opens
  const irisCy = 12 + (1 - clamped) * 1.6;
  const irisOpacity = clamped < 0.08 ? 0 : Math.min(1, (clamped - 0.08) / 0.28);

  // Delicate downward lashes stay anchored to the live lower lid curve and fan smoothly when closing
  const rawLash = Math.max(0, Math.min(1, (0.42 - clamped) / 0.42));
  const lash = rawLash * rawLash * (3 - 2 * rawLash);
  const sideAnchorY = 12 + 0.63 * (lowerCtrlY - 12);
  const midAnchorY = 12 + 0.75 * (lowerCtrlY - 12);

  return {
    upperLidD,
    lowerLidD,
    clipD,
    upperLidOpacity,
    irisCy,
    irisOpacity,
    lash,
    sideAnchorY,
    midAnchorY,
  };
}

export function AnimatedEyeButton({
  visible,
  onToggle,
  durationMs = 700,
  className = '',
}: AnimatedEyeButtonProps) {
  const clipId = useId();
  const [initialGeom] = useState(() => computeEyeGeometry(visible ? 1 : 0));

  const opennessRef = useRef<number>(visible ? 1 : 0);
  const rafRef = useRef<number | null>(null);
  const upperLidRef = useRef<SVGPathElement | null>(null);
  const lowerLidRef = useRef<SVGPathElement | null>(null);
  const clipPathRef = useRef<SVGPathElement | null>(null);
  const irisRef = useRef<SVGCircleElement | null>(null);
  const lashLeftRef = useRef<SVGLineElement | null>(null);
  const lashMidRef = useRef<SVGLineElement | null>(null);
  const lashRightRef = useRef<SVGLineElement | null>(null);

  const applyFrame = useCallback((p: number) => {
    const g = computeEyeGeometry(p);
    if (upperLidRef.current) {
      upperLidRef.current.setAttribute('d', g.upperLidD);
      upperLidRef.current.setAttribute('opacity', g.upperLidOpacity.toFixed(3));
    }
    if (lowerLidRef.current) {
      lowerLidRef.current.setAttribute('d', g.lowerLidD);
    }
    if (clipPathRef.current) {
      clipPathRef.current.setAttribute('d', g.clipD);
    }
    if (irisRef.current) {
      irisRef.current.setAttribute('cy', g.irisCy.toFixed(2));
      irisRef.current.setAttribute('opacity', g.irisOpacity.toFixed(3));
    }

    const lashOpacity = g.lash.toFixed(3);
    if (lashLeftRef.current) {
      lashLeftRef.current.setAttribute('y1', g.sideAnchorY.toFixed(2));
      lashLeftRef.current.setAttribute('x2', (7.04 - 1.2 * g.lash).toFixed(2));
      lashLeftRef.current.setAttribute('y2', (g.sideAnchorY + 2.05 * g.lash).toFixed(2));
      lashLeftRef.current.setAttribute('opacity', lashOpacity);
    }
    if (lashMidRef.current) {
      lashMidRef.current.setAttribute('y1', g.midAnchorY.toFixed(2));
      lashMidRef.current.setAttribute('y2', (g.midAnchorY + 2.35 * g.lash).toFixed(2));
      lashMidRef.current.setAttribute('opacity', lashOpacity);
    }
    if (lashRightRef.current) {
      lashRightRef.current.setAttribute('y1', g.sideAnchorY.toFixed(2));
      lashRightRef.current.setAttribute('x2', (16.96 + 1.2 * g.lash).toFixed(2));
      lashRightRef.current.setAttribute('y2', (g.sideAnchorY + 2.05 * g.lash).toFixed(2));
      lashRightRef.current.setAttribute('opacity', lashOpacity);
    }
  }, []);

  useEffect(() => {
    const target = visible ? 1 : 0;
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }

    if (prefersReducedMotionNow()) {
      opennessRef.current = target;
      applyFrame(target);
      return;
    }

    const from = opennessRef.current;
    const distance = Math.abs(target - from);
    if (distance < 0.001) {
      applyFrame(target);
      return;
    }

    const totalDuration = Math.max(200, durationMs * distance);
    const startTs = performance.now();

    const step = (now: number) => {
      const elapsed = now - startTs;
      const t = Math.min(1, elapsed / totalDuration);
      const eased = easeInOutVelvet(t);
      const current = from + (target - from) * eased;
      opennessRef.current = current;
      applyFrame(current);

      if (t < 1) {
        rafRef.current = window.requestAnimationFrame(step);
      } else {
        opennessRef.current = target;
        applyFrame(target);
        rafRef.current = null;
      }
    };

    rafRef.current = window.requestAnimationFrame(step);

    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [applyFrame, durationMs, visible]);

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={visible}
      aria-label={visible ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}
      title={visible ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}
      className={`inline-flex items-center justify-center rounded-md text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 transition-colors duration-200 active:scale-95 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/35 ${className}`}
    >
      <svg
        className="h-[18px] w-[18px] overflow-visible"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <defs>
          <clipPath id={clipId}>
            <path ref={clipPathRef} d={initialGeom.clipD} />
          </clipPath>
        </defs>

        {/* Iris masked cleanly behind live eyelid aperture */}
        <g clipPath={`url(#${clipId})`}>
          <circle
            ref={irisRef}
            cx="12"
            cy={initialGeom.irisCy}
            r="3.15"
            opacity={initialGeom.irisOpacity}
          />
        </g>

        {/* Animated lower eyelid curve */}
        <path ref={lowerLidRef} d={initialGeom.lowerLidD} />

        {/* Animated upper eyelid curve */}
        <path
          ref={upperLidRef}
          d={initialGeom.upperLidD}
          opacity={initialGeom.upperLidOpacity}
        />

        {/* Delicate eyelashes that fan smoothly when eye closes */}
        <line
          ref={lashLeftRef}
          x1="7.04"
          y1={initialGeom.sideAnchorY}
          x2={7.04 - 1.2 * initialGeom.lash}
          y2={initialGeom.sideAnchorY + 2.05 * initialGeom.lash}
          opacity={initialGeom.lash}
        />
        <line
          ref={lashMidRef}
          x1="12"
          y1={initialGeom.midAnchorY}
          x2="12"
          y2={initialGeom.midAnchorY + 2.35 * initialGeom.lash}
          opacity={initialGeom.lash}
        />
        <line
          ref={lashRightRef}
          x1="16.96"
          y1={initialGeom.sideAnchorY}
          x2={16.96 + 1.2 * initialGeom.lash}
          y2={initialGeom.sideAnchorY + 2.05 * initialGeom.lash}
          opacity={initialGeom.lash}
        />
      </svg>
    </button>
  );
}
