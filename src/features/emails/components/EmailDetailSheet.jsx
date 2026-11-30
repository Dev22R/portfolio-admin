import { useQuery } from '@tanstack/react-query';
import { Clock, Mail, Server } from 'lucide-react';
import { emailsApi } from '../api/emailsApi';
import { ResponsiveDetailSheet } from '@/components/ui/ResponsiveDetailSheet';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { SkeletonCard } from '@/components/ui/Skeleton';
import { ErrorState } from '@/components/ui/ErrorState';
import { formatDateTime } from '@/lib/utils';

export function getEmailStatusVariant(status) {
  if (status === 'delivered') return 'success';
  if (status === 'sent' || status === 'queued') return 'info';
  if (status === 'deferred' || status === 'soft_bounce') return 'warning';
  if (
    status === 'hard_bounce' ||
    status === 'blocked' ||
    status === 'spam' ||
    status === 'invalid' ||
    status === 'failed'
  ) {
    return 'danger';
  }
  return 'neutral';
}

/**
 * Email log detail sheet with metadata and delivery events timeline.
 * Never requests or renders email bodies or OTPs.
 */
export function EmailDetailSheet({ emailId, open, onClose }) {
  const detailQuery = useQuery({
    queryKey: ['emails', 'detail', emailId],
    queryFn: () => emailsApi.detail(emailId),
    enabled: Boolean(open && emailId),
  });

  const item = detailQuery.data?.email || detailQuery.data;
  const events = detailQuery.data?.events || item?.events || [];

  return (
    <ResponsiveDetailSheet
      open={open}
      onClose={onClose}
      title={item?.subject || 'Email Delivery Log'}
      subtitle={item?.toEmail ? `To: ${item.toEmail}` : undefined}
      footer={
        <div className="flex justify-end">
          <Button variant="secondary" onClick={onClose} className="w-full sm:w-auto">
            Close
          </Button>
        </div>
      }
    >
      {detailQuery.isLoading ? (
        <div className="space-y-3">
          <SkeletonCard lines={3} />
          <SkeletonCard lines={4} />
        </div>
      ) : detailQuery.isError ? (
        <ErrorState
          title="Could not load email details"
          error={detailQuery.error}
          onRetry={() => detailQuery.refetch()}
        />
      ) : item ? (
        <div className="space-y-5">
          <div className="bg-surface-muted/60 border-border space-y-2.5 rounded-2xl border p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Badge variant={getEmailStatusVariant(item.status)}>
                {String(item.status || 'unknown').replace('_', ' ')}
              </Badge>
              <Badge variant="neutral">{item.type}</Badge>
            </div>
            <div className="text-fg-muted space-y-1 text-xs">
              <p className="flex items-center gap-1.5">
                <Mail className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>
                  {item.toName ? `${item.toName} <${item.toEmail}>` : item.toEmail}
                </span>
              </p>
              <p className="flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Sent: {formatDateTime(item.sentAt || item.createdAt)}</span>
              </p>
              {item.deliveredAt ? (
                <p className="flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Delivered: {formatDateTime(item.deliveredAt)}</span>
                </p>
              ) : null}
            </div>
          </div>

          {/* Provider / SMTP Metadata */}
          {(item.providerMessageId || item.smtpResponse || item.errorMessage) && (
            <div className="bg-bg border-border space-y-2 rounded-2xl border p-3.5 text-xs">
              <p className="text-fg-muted flex items-center gap-1.5 text-[11px] font-semibold uppercase">
                <Server className="h-3.5 w-3.5" aria-hidden="true" />
                Transport Details
              </p>
              {item.providerMessageId ? (
                <p className="font-mono text-[11px] break-all">
                  Message ID: {item.providerMessageId}
                </p>
              ) : null}
              {item.smtpResponse ? (
                <p className="text-fg-muted font-mono text-[11px] break-all">
                  SMTP: {item.smtpResponse}
                </p>
              ) : null}
              {item.errorMessage ? (
                <p className="text-danger text-xs font-medium">{item.errorMessage}</p>
              ) : null}
            </div>
          )}

          {/* Events Timeline */}
          <div className="space-y-2.5">
            <h3 className="text-fg text-sm font-semibold">Events Timeline</h3>
            {events.length === 0 ? (
              <p className="text-fg-muted text-xs">No webhook events recorded yet.</p>
            ) : (
              <ol className="border-border space-y-3 border-l-2 pl-3.5">
                {events.map((ev, idx) => (
                  <li key={`${ev.event}-${idx}`} className="space-y-0.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant={getEmailStatusVariant(ev.event)}>{ev.event}</Badge>
                      <span className="text-fg-muted text-[11px]">
                        {formatDateTime(ev.occurredAt || ev.receivedAt)}
                      </span>
                    </div>
                    {ev.reason ? (
                      <p className="text-fg-muted pt-1 text-xs">{ev.reason}</p>
                    ) : null}
                  </li>
                ))}
              </ol>
            )}
          </div>
        </div>
      ) : null}
    </ResponsiveDetailSheet>
  );
}
