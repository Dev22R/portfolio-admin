import { cn } from '@/lib/utils';

const GRADIENTS = [
  'bg-gradient-to-br from-indigo-500/20 to-violet-500/20 text-indigo-700 dark:text-indigo-300 border-indigo-500/20',
  'bg-gradient-to-br from-emerald-500/20 to-teal-500/20 text-emerald-700 dark:text-emerald-300 border-emerald-500/20',
  'bg-gradient-to-br from-sky-500/20 to-cyan-500/20 text-sky-700 dark:text-sky-300 border-sky-500/20',
  'bg-gradient-to-br from-amber-500/20 to-orange-500/20 text-amber-700 dark:text-amber-300 border-amber-500/20',
  'bg-gradient-to-br from-rose-500/20 to-pink-500/20 text-rose-700 dark:text-rose-300 border-rose-500/20',
];

/**
 * Initials avatar with deterministic gradient tint.
 */
export function Avatar({ name = '?', size = 'md', className }) {
  const clean = String(name || '?').trim();
  const parts = clean.split(/\s+/);
  const initials =
    parts.length >= 2
      ? `${parts[0][0]}${parts[1][0]}`.toUpperCase()
      : clean.slice(0, 2).toUpperCase();

  let hash = 0;
  for (let i = 0; i < clean.length; i += 1) {
    hash = (hash * 31 + clean.charCodeAt(i)) % GRADIENTS.length;
  }

  return (
    <span
      aria-hidden="true"
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full border font-semibold',
        GRADIENTS[Math.abs(hash)],
        size === 'sm' && 'h-8 w-8 text-xs',
        size === 'md' && 'h-10 w-10 text-sm',
        size === 'lg' && 'h-12 w-12 text-base',
        className
      )}
    >
      {initials}
    </span>
  );
}
