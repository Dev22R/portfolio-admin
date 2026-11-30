import { useId } from 'react';
import { cn } from '@/lib/utils';

const MARK_SIZES = {
  xs: 'h-7 w-7',
  sm: 'h-8 w-8',
  md: 'h-10 w-10',
  lg: 'h-12 w-12',
  xl: 'h-16 w-16',
};

/**
 * Custom "Devendra Mukati Portfolio Admin" geometric DM monogram logo.
 * Hand-crafted inline SVG — crisp from 16px favicon up to 512px splash/PWA icons.
 *
 * @param {object} props
 * @param {'xs' | 'sm' | 'md' | 'lg' | 'xl'} [props.size='md']
 * @param {'full' | 'compact' | 'mark'} [props.variant='full']
 * @param {string} [props.className]
 */
export function Logo({ size = 'md', variant = 'full', className }) {
  const uid = useId().replace(/:/g, '');
  const gradId = `dm-grad-${uid}`;
  const shineId = `dm-shine-${uid}`;

  const mark = (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={cn('shrink-0 drop-shadow-xs', MARK_SIZES[size] || MARK_SIZES.md)}
    >
      <defs>
        <linearGradient id={gradId} x1="6" y1="4" x2="58" y2="60" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#6366f1" />
          <stop offset="55%" stopColor="#4f46e5" />
          <stop offset="100%" stopColor="#3730a3" />
        </linearGradient>
        <linearGradient id={shineId} x1="8" y1="6" x2="56" y2="34" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Rounded squircle container */}
      <rect x="2" y="2" width="60" height="60" rx="16" fill={`url(#${gradId})`} />
      <rect
        x="2.75"
        y="2.75"
        width="58.5"
        height="58.5"
        rx="15.25"
        stroke="#ffffff"
        strokeOpacity="0.16"
        strokeWidth="1.5"
      />
      <rect x="2" y="2" width="60" height="30" rx="16" fill={`url(#${shineId})`} />

      {/* Geometric "D" */}
      <path
        d="M15 20h7.5c6.9 0 11.5 4.7 11.5 12s-4.6 12-11.5 12H15V20Z"
        stroke="#ffffff"
        strokeWidth="4.2"
        strokeLinejoin="round"
      />

      {/* Geometric "M" */}
      <path
        d="M36.5 44V20l6.25 10.5L49 20v24"
        stroke="#ffffff"
        strokeWidth="4.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Portfolio/Admin live indicator node */}
      <circle cx="49" cy="14" r="3.5" fill="#34d399" />
    </svg>
  );

  if (variant === 'mark') {
    return <span className={cn('inline-flex items-center', className)}>{mark}</span>;
  }

  if (variant === 'compact') {
    return (
      <span className={cn('inline-flex items-center gap-2.5 min-w-0', className)}>
        {mark}
        <span className="min-w-0 leading-tight">
          <span className="text-fg block truncate text-sm font-bold tracking-tight">DM Admin</span>
        </span>
      </span>
    );
  }

  return (
    <span className={cn('inline-flex items-center gap-3 min-w-0', className)}>
      {mark}
      <span className="min-w-0 leading-tight">
        <span className="text-fg block truncate text-sm font-bold tracking-tight">
          Devendra Mukati
        </span>
        <span className="text-fg-muted block truncate text-[11px] font-medium">
          Portfolio Admin
        </span>
      </span>
    </span>
  );
}
