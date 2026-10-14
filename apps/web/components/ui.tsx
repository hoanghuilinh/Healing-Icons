"use client";

import { useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";

/* ---------- Segmented control with a sliding pill ---------- */

export function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
  size = "md",
}: {
  value: T;
  options: { value: T; label: ReactNode }[];
  onChange: (v: T) => void;
  label: string;
  size?: "sm" | "md";
}) {
  const refs = useRef(new Map<T, HTMLButtonElement>());
  const [pill, setPill] = useState<{ x: number; w: number } | null>(null);

  useLayoutEffect(() => {
    const measure = () => {
      const el = refs.current.get(value);
      if (el) setPill({ x: el.offsetLeft, w: el.offsetWidth });
    };
    measure();
    // Fonts can load after the first measure and change label widths.
    document.fonts?.ready.then(measure);
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [value, options.length]);

  const pad = size === "sm" ? "px-2.5 py-0.5 text-xs" : "px-2.5 py-1 text-sm";
  return (
    <div className="relative flex rounded-lg border border-line bg-surface p-0.5" role="radiogroup" aria-label={label}>
      {pill && (
        <span
          aria-hidden
          className="seg-pill absolute top-0.5 bottom-0.5 left-0 rounded-md bg-accent shadow-sm"
          style={{ transform: `translateX(${pill.x}px)`, width: pill.w }}
        />
      )}
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            ref={(el) => {
              if (el) refs.current.set(o.value, el);
              else refs.current.delete(o.value);
            }}
            role="radio"
            aria-checked={active}
            onClick={() => onChange(o.value)}
            className={`relative z-[1] rounded-md whitespace-nowrap transition-colors duration-200 ${pad} ${
              active ? "text-on-accent" : "text-muted hover:text-foreground"
            } ${!pill && active ? "bg-accent" : ""}`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

/* ---------- Toasts ---------- */

type ToastItem = { id: number; text: string; error?: boolean; leaving?: boolean };
let toasts: ToastItem[] = [];
let nextId = 1;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export function toast(text: string, opts: { error?: boolean } = {}) {
  const id = nextId++;
  toasts = [...toasts.slice(-2), { id, text, error: opts.error }];
  emit();
  setTimeout(() => {
    toasts = toasts.map((t) => (t.id === id ? { ...t, leaving: true } : t));
    emit();
  }, 2000);
  setTimeout(() => {
    toasts = toasts.filter((t) => t.id !== id);
    emit();
  }, 2200);
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
const EMPTY: ToastItem[] = [];

export function Toaster() {
  const items = useSyncExternalStore(subscribe, () => toasts, () => EMPTY);
  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 top-4 z-50 flex flex-col items-center gap-2 px-4"
    >
      {items.map((t) => (
        <div
          key={t.id}
          className={`flex items-center gap-2 rounded-full bg-foreground px-4 py-2 text-sm font-medium text-background shadow-[var(--shadow-float)] ${
            t.leaving ? "anim-fade-out" : "anim-bar-in"
          }`}
        >
          {t.error ? (
            <CloseIcon className="h-4 w-4 text-danger" />
          ) : (
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-brand text-[#022c22]">
              <CheckIcon className="h-3 w-3" />
            </span>
          )}
          {t.text}
        </div>
      ))}
    </div>
  );
}

/** Copies text; on failure (permission denied, insecure context) shows an error toast and returns false. */
export async function copyText(text: string, errorMessage = "Couldn't copy. Your browser blocked clipboard access.") {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    toast(errorMessage, { error: true });
    return false;
  }
}

/* ---------- Small helpers ---------- */

type SvgProps = { className?: string };
const base = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
};

export const SearchIcon = ({ className }: SvgProps) => (
  <svg {...base} className={className}>
    <circle cx="11" cy="11" r="7" />
    <path d="m20 20-3.5-3.5" />
  </svg>
);
export const CloseIcon = ({ className }: SvgProps) => (
  <svg {...base} className={className}>
    <path d="M18 6 6 18M6 6l12 12" />
  </svg>
);
export const CheckIcon = ({ className }: SvgProps) => (
  <svg {...base} strokeWidth={2.5} className={className}>
    <path d="m5 12.5 4.5 4.5L19 7.5" />
  </svg>
);
export const ChevronIcon = ({ className, dir }: SvgProps & { dir: "left" | "right" }) => (
  <svg {...base} className={className}>
    <path d={dir === "left" ? "m15 18-6-6 6-6" : "m9 18 6-6-6-6"} />
  </svg>
);
export const DownloadIcon = ({ className }: SvgProps) => (
  <svg {...base} className={className}>
    <path d="M12 4v11m0 0 4.5-4.5M12 15l-4.5-4.5M5 20h14" />
  </svg>
);
export const CopyIcon = ({ className }: SvgProps) => (
  <svg {...base} className={className}>
    <rect x="9" y="9" width="11" height="11" rx="2.5" />
    <path d="M5 15V6a2 2 0 0 1 2-2h9" />
  </svg>
);
export const StarIcon = ({ className, filled }: SvgProps & { filled?: boolean }) => (
  <svg {...base} fill={filled ? "currentColor" : "none"} className={className}>
    <path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z" />
  </svg>
);
export const MoonIcon = ({ className }: SvgProps) => (
  <svg {...base} className={className}>
    <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" />
  </svg>
);
export const SunIcon = ({ className }: SvgProps) => (
  <svg {...base} className={className}>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
  </svg>
);
export const Spinner = ({ className }: SvgProps) => (
  <svg {...base} className={`anim-spin ${className ?? ""}`}>
    <path d="M12 3a9 9 0 1 0 9 9" />
  </svg>
);
