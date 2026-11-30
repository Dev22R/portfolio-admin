import { useState } from 'react';
import { Mail, Clock, Bell, CheckCircle2, Monitor, CheckCheck, Trash2 } from 'lucide-react';
import { ResponsiveDetailSheet } from '@/components/ui/ResponsiveDetailSheet';
import { ConfirmSheet } from '@/components/ui/ConfirmSheet';
import { Badge } from '@/components/ui/Badge';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { buildMailtoHref, formatDateTime } from '@/lib/utils';

const STATUS_BADGE = {
  new: 'accent',
  read: 'neutral',
  archived: 'neutral',
};

function getEmailBadgeVariant(status) {
  if (!status) return 'neutral';
  if (status === 'delivered') return 'success';
  if (status === 'sent' || status === 'queued') return 'info';
  if (status === 'deferred' || status === 'soft_bounce') return 'warning';
  return 'danger';
}

/**
 * Safe plain-text message detail view with Mark Read, Delete, and Reply actions.
 */
export function MessageDetailSheet({
  message,
  open,
  onClose,
  onMarkRead,
  markingRead = false,
  onDelete,
  deleting = false,
}) {
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  if (!message) return null;

  const mailtoHref = buildMailtoHref(message.email, message.subject);
  const isUnread = message.status !== 'read';

  const handleConfirmDelete = async () => {
    if (!onDelete) return;
    await onDelete(message.id);
    setConfirmDeleteOpen(false);
    onClose();
  };

  return (
    <>
      <ResponsiveDetailSheet
        open={open}
        onClose={onClose}
        title={message.subject || '(No subject)'}
        subtitle={`From ${message.name}`}
        footer={
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2">
              {onDelete ? (
                <Button
                  variant="danger"
                  onClick={() => setConfirmDeleteOpen(true)}
                  disabled={deleting}
                  className="w-full sm:w-auto"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                  Delete
                </Button>
              ) : null}
              {isUnread && onMarkRead ? (
                <Button
                  variant="secondary"
                  onClick={() => onMarkRead(message.id)}
                  loading={markingRead}
                  className="w-full sm:w-auto"
                >
                  <CheckCheck className="h-4 w-4" aria-hidden="true" />
                  Mark read
                </Button>
              ) : null}
            </div>
            <a href={mailtoHref} className="w-full sm:w-auto">
              <Button fullWidth>
                <Mail className="h-4 w-4" aria-hidden="true" />
                Reply via email
              </Button>
            </a>
          </div>
        }
      >
        <div className="space-y-5">
          <div className="flex items-start gap-3">
            <Avatar name={message.name} size="md" />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-fg text-sm font-semibold">{message.name}</p>
                <Badge variant={STATUS_BADGE[message.status] || 'neutral'}>
                  {message.status || 'unknown'}
                </Badge>
              </div>
              <a
                href={mailtoHref}
                className="text-accent mt-0.5 block truncate text-xs font-medium hover:underline"
              >
                {message.email}
              </a>
              <p className="text-fg-muted mt-1 flex items-center gap-1.5 text-xs">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                {formatDateTime(message.createdAt)}
              </p>
            </div>
          </div>

          {/* Message Body — rendered strictly as plain text */}
          <div className="bg-surface-muted/70 border-border rounded-2xl border p-4">
            <p className="text-fg-muted mb-2 text-[11px] font-semibold uppercase tracking-wider">
              Message
            </p>
            <p className="text-fg text-sm leading-relaxed whitespace-pre-wrap break-words">
              {message.message}
            </p>
          </div>

          {/* Delivery Metadata */}
          <div className="space-y-2.5">
            <p className="text-fg-muted text-[11px] font-semibold uppercase tracking-wider">
              Delivery & Metadata
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {message.confirmationEmail || message.emailStatus ? (
                <div className="bg-bg border-border flex items-center justify-between gap-2 rounded-xl border p-3">
                  <span className="text-fg-muted flex items-center gap-1.5 text-xs">
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Confirmation email
                  </span>
                  <Badge
                    variant={getEmailBadgeVariant(
                      message.emailStatus || message.confirmationEmail
                    )}
                  >
                    {message.emailStatus || message.confirmationEmail}
                  </Badge>
                </div>
              ) : null}

              {message.pushNotification ? (
                <div className="bg-bg border-border flex items-center justify-between gap-2 rounded-xl border p-3">
                  <span className="text-fg-muted flex items-center gap-1.5 text-xs">
                    <Bell className="h-3.5 w-3.5" aria-hidden="true" />
                    Push alert
                  </span>
                  <Badge variant={message.pushNotification === 'sent' ? 'success' : 'neutral'}>
                    {message.pushNotification}
                  </Badge>
                </div>
              ) : null}
            </div>

            {message.userAgent ? (
              <div className="bg-bg border-border rounded-xl border p-3">
                <p className="text-fg-muted mb-1 flex items-center gap-1.5 text-[11px] font-medium">
                  <Monitor className="h-3.5 w-3.5" aria-hidden="true" />
                  User Agent
                </p>
                <p className="text-fg-muted font-mono text-[11px] break-all">
                  {message.userAgent}
                </p>
              </div>
            ) : null}
          </div>
        </div>
      </ResponsiveDetailSheet>

      <ConfirmSheet
        open={confirmDeleteOpen}
        onClose={() => setConfirmDeleteOpen(false)}
        onConfirm={handleConfirmDelete}
        loading={deleting}
        title="Delete this message?"
        description="This permanently removes the contact message. Related email delivery logs are preserved."
        confirmLabel="Delete message"
      />
    </>
  );
}
