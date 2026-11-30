import { AlertTriangle } from 'lucide-react';
import { BottomSheet } from './BottomSheet';
import { Button } from './Button';

/**
 * Confirmation sheet for destructive actions (delete visitor, remove device, etc.).
 */
export function ConfirmSheet({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  loading = false,
  variant = 'danger',
}) {
  return (
    <BottomSheet open={open} onClose={onClose} title={title}>
      <div className="space-y-4">
        <div className="flex items-start gap-3">
          <div
            className={
              variant === 'danger'
                ? 'bg-danger/10 text-danger flex h-10 w-10 shrink-0 items-center justify-center rounded-xl'
                : 'bg-warning/10 text-warning flex h-10 w-10 shrink-0 items-center justify-center rounded-xl'
            }
          >
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </div>
          <p className="text-fg-muted text-sm leading-relaxed">{description}</p>
        </div>
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            {cancelLabel}
          </Button>
          <Button variant={variant} onClick={onConfirm} loading={loading}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </BottomSheet>
  );
}
