import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

/**
 * Merge Tailwind utility classes cleanly without conflicts.
 * @param {...import('clsx').ClassValue} inputs
 * @returns {string}
 */
export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

/**
 * Format an ISO timestamp into a concise local date & time.
 * @param {string | Date | null | undefined} value
 * @returns {string}
 */
export function formatDateTime(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

/**
 * Format an ISO timestamp into a short relative string (e.g. "5m ago").
 * @param {string | Date | null | undefined} value
 * @returns {string}
 */
export function formatRelativeTime(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  const diffSec = Math.round((Date.now() - date.getTime()) / 1000);
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  return formatDateTime(date);
}

/**
 * Format a duration in seconds into a human-friendly string (e.g. "2m 14s").
 * @param {number | null | undefined} seconds
 * @returns {string}
 */
export function formatDuration(seconds) {
  if (seconds == null || Number.isNaN(seconds)) return '0s';
  const total = Math.max(0, Math.round(seconds));
  if (total < 60) return `${total}s`;
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  if (mins < 60) return secs > 0 ? `${mins}m ${secs}s` : `${mins}m`;
  const hrs = Math.floor(mins / 60);
  const remMins = mins % 60;
  return remMins > 0 ? `${hrs}h ${remMins}m` : `${hrs}h`;
}

/**
 * Format a number with compact notation on mobile or standard separators.
 * @param {number | null | undefined} value
 * @returns {string}
 */
export function formatNumber(value) {
  if (value == null || Number.isNaN(Number(value))) return '0';
  return new Intl.NumberFormat().format(Number(value));
}

/**
 * Format a percentage (0-100 or 0-1) safely.
 * @param {number | null | undefined} value
 * @returns {string}
 */
export function formatPercent(value) {
  if (value == null || Number.isNaN(Number(value))) return '0%';
  const num = Number(value);
  return `${num.toFixed(1).replace(/\.0$/, '')}%`;
}

/**
 * Build a safe mailto: URI with encoded subject/body.
 * @param {string} email
 * @param {string} [subject]
 * @returns {string}
 */
export function buildMailtoHref(email, subject) {
  const safeEmail = encodeURIComponent(String(email || '').trim()).replace(/%40/g, '@');
  const params = new URLSearchParams();
  if (subject) {
    params.set('subject', `Re: ${subject}`);
  }
  const query = params.toString();
  return query ? `mailto:${safeEmail}?${query}` : `mailto:${safeEmail}`;
}

/**
 * Detect iOS Safari / WebKit devices for PWA install hint.
 * @returns {boolean}
 */
export function isIosDevice() {
  if (typeof navigator === 'undefined') return false;
  return (
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  );
}

/**
 * Check whether app is running in standalone PWA mode.
 * @returns {boolean}
 */
export function isStandalonePwa() {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia?.('(display-mode: standalone)').matches ||
    window.navigator?.standalone === true
  );
}
