import { useId } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * Accessible native select control styled with Tailwind.
 */
export function Select({
  label,
  error,
  options = [],
  id: providedId,
  className,
  containerClassName,
  children,
  ...rest
}) {
  const generatedId = useId();
  const id = providedId || generatedId;

  return (
    <div className={cn('space-y-1.5', containerClassName)}>
      {label ? (
        <label htmlFor={id} className="text-fg block text-sm font-medium">
          {label}
        </label>
      ) : null}
      <div className="relative">
        <select
          id={id}
          className={cn(
            'bg-surface text-fg border-border min-h-11 w-full appearance-none rounded-xl border pr-9 pl-3.5 text-base sm:text-sm',
            'transition-colors focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/25',
            'disabled:cursor-not-allowed disabled:opacity-60',
            error && 'border-danger',
            className
          )}
          {...rest}
        >
          {children
            ? children
            : options.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
        </select>
        <ChevronDown
          className="text-fg-muted pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2"
          aria-hidden="true"
        />
      </div>
      {error ? (
        <p className="text-danger text-xs font-medium" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
