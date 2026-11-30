import { useId } from 'react';
import { cn } from '@/lib/utils';

/**
 * Accessible text input with label, hint, error, and optional left/right adornments.
 */
export function Input({
  label,
  error,
  hint,
  leftIcon,
  rightSlot,
  id: providedId,
  className,
  containerClassName,
  ...rest
}) {
  const generatedId = useId();
  const id = providedId || generatedId;
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;

  return (
    <div className={cn('space-y-1.5', containerClassName)}>
      {label ? (
        <label htmlFor={id} className="text-fg block text-sm font-medium">
          {label}
        </label>
      ) : null}
      <div className="relative flex items-center">
        {leftIcon ? (
          <span
            className="text-fg-muted pointer-events-none absolute left-3.5 flex items-center"
            aria-hidden="true"
          >
            {leftIcon}
          </span>
        ) : null}
        <input
          id={id}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={error ? errorId : hint ? hintId : undefined}
          className={cn(
            'bg-surface text-fg placeholder:text-fg-muted/70 border-border min-h-11 w-full rounded-xl border px-3.5 py-2 text-base sm:text-sm',
            'transition-colors focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/25',
            'disabled:cursor-not-allowed disabled:opacity-60',
            leftIcon && 'pl-10',
            rightSlot && 'pr-11',
            error && 'border-danger focus:border-danger focus:ring-danger/25',
            className
          )}
          {...rest}
        />
        {rightSlot ? <div className="absolute right-1.5 flex items-center">{rightSlot}</div> : null}
      </div>
      {error ? (
        <p id={errorId} className="text-danger text-xs font-medium" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p id={hintId} className="text-fg-muted text-xs">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

/**
 * Accessible textarea with label and error state.
 */
export function Textarea({
  label,
  error,
  hint,
  id: providedId,
  className,
  containerClassName,
  rows = 3,
  ...rest
}) {
  const generatedId = useId();
  const id = providedId || generatedId;
  const errorId = `${id}-error`;

  return (
    <div className={cn('space-y-1.5', containerClassName)}>
      {label ? (
        <label htmlFor={id} className="text-fg block text-sm font-medium">
          {label}
        </label>
      ) : null}
      <textarea
        id={id}
        rows={rows}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={error ? errorId : undefined}
        className={cn(
          'bg-surface text-fg placeholder:text-fg-muted/70 border-border w-full rounded-xl border px-3.5 py-2.5 text-base sm:text-sm',
          'transition-colors focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/25',
          error && 'border-danger focus:border-danger focus:ring-danger/25',
          className
        )}
        {...rest}
      />
      {error ? (
        <p id={errorId} className="text-danger text-xs font-medium" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="text-fg-muted text-xs">{hint}</p>
      ) : null}
    </div>
  );
}
