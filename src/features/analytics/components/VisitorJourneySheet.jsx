import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Globe, Monitor, Trash2, Clock, ArrowRight } from 'lucide-react';
import { analyticsApi } from '../api/analyticsApi';
import { ResponsiveDetailSheet } from '@/components/ui/ResponsiveDetailSheet';
import { ConfirmSheet } from '@/components/ui/ConfirmSheet';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { SkeletonCard } from '@/components/ui/Skeleton';
import { ErrorState } from '@/components/ui/ErrorState';
import { useToast } from '@/components/ui/Toast';
import { formatDateTime, formatDuration } from '@/lib/utils';

/**
 * Full visitor journey sheet/drawer + GDPR delete visitor data confirmation.
 */
export function VisitorJourneySheet({ visitorId, open, onClose }) {
  const qc = useQueryClient();
  const { showToast } = useToast();
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  const detailQuery = useQuery({
    queryKey: ['analytics', 'visitor', visitorId],
    queryFn: () => analyticsApi.visitorDetail(visitorId),
    enabled: Boolean(open && visitorId),
  });

  const deleteMutation = useMutation({
    mutationFn: () => analyticsApi.deleteVisitor(visitorId),
    onSuccess: () => {
      setConfirmDeleteOpen(false);
      qc.invalidateQueries({ queryKey: ['analytics'] });
      showToast({
        title: 'Visitor data erased',
        description: 'All sessions and pageviews for this visitor were deleted.',
        variant: 'success',
      });
      onClose();
    },
    onError: (err) => {
      showToast({
        title: 'Could not delete visitor',
        description: err?.message || 'Please try again.',
        variant: 'error',
      });
    },
  });

  const visitor = detailQuery.data?.visitor;
  const sessions = detailQuery.data?.sessions || [];

  return (
    <>
      <ResponsiveDetailSheet
        open={open}
        onClose={onClose}
        title="Visitor Journey"
        subtitle={visitorId ? `ID: ${visitorId}` : undefined}
        footer={
          visitor ? (
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
              <Button variant="secondary" onClick={onClose} className="w-full sm:w-auto">
                Close
              </Button>
              <Button
                variant="danger"
                onClick={() => setConfirmDeleteOpen(true)}
                disabled={deleteMutation.isPending}
                className="w-full sm:w-auto"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                Delete visitor data
              </Button>
            </div>
          ) : null
        }
      >
        {detailQuery.isLoading ? (
          <div className="space-y-3">
            <SkeletonCard lines={3} />
            <SkeletonCard lines={4} />
          </div>
        ) : detailQuery.isError ? (
          <ErrorState
            title="Could not load visitor journey"
            error={detailQuery.error}
            onRetry={() => detailQuery.refetch()}
          />
        ) : visitor ? (
          <div className="space-y-5">
            {/* Visitor Summary */}
            <div className="bg-surface-muted/60 border-border space-y-3 rounded-2xl border p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-xs font-semibold">{visitor.ip || 'Unknown IP'}</span>
                {visitor.isBot ? (
                  <Badge variant="warning">Bot</Badge>
                ) : (
                  <Badge variant="success">Human</Badge>
                )}
              </div>

              <div className="text-fg-muted grid grid-cols-1 gap-2 text-xs sm:grid-cols-2">
                <p className="flex items-center gap-1.5">
                  <Globe className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>
                    {[visitor.city, visitor.region, visitor.country].filter(Boolean).join(', ') ||
                      'Unknown location'}
                  </span>
                </p>
                <p className="flex items-center gap-1.5">
                  <Monitor className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>
                    {[visitor.deviceType, visitor.browser, visitor.os].filter(Boolean).join(' · ') ||
                      'Unknown device'}
                  </span>
                </p>
              </div>

              <div className="border-border grid grid-cols-2 gap-2 border-t pt-2.5 text-xs">
                <div>
                  <span className="text-fg-muted block text-[11px]">First seen</span>
                  <span className="font-medium">{formatDateTime(visitor.firstSeen)}</span>
                </div>
                <div>
                  <span className="text-fg-muted block text-[11px]">Last seen</span>
                  <span className="font-medium">{formatDateTime(visitor.lastSeen)}</span>
                </div>
              </div>
            </div>

            {/* Sessions */}
            <div className="space-y-3">
              <h3 className="text-fg text-sm font-semibold">
                Sessions ({sessions.length})
              </h3>
              {sessions.length === 0 ? (
                <p className="text-fg-muted text-xs">No session records available.</p>
              ) : (
                sessions.map((session) => (
                  <div
                    key={session.sessionId}
                    className="bg-bg border-border space-y-2.5 rounded-2xl border p-3.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-medium">{formatDateTime(session.startedAt)}</span>
                      <span className="text-fg-muted flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                        {formatDuration(session.durationSeconds)}
                      </span>
                    </div>

                    {(session.referrer || session.utmSource) && (
                      <div className="flex flex-wrap gap-1.5">
                        {session.referrer ? (
                          <Badge variant="neutral">Ref: {session.referrer}</Badge>
                        ) : null}
                        {session.utmSource ? (
                          <Badge variant="accent">UTM: {session.utmSource}</Badge>
                        ) : null}
                      </div>
                    )}

                    <ol className="border-border space-y-2 border-l-2 pl-3">
                      {(session.pages || []).map((p, idx) => (
                        <li key={`${p.path}-${idx}`} className="text-xs">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-fg flex items-center gap-1 font-mono font-medium">
                              <ArrowRight className="text-accent h-3 w-3 shrink-0" aria-hidden="true" />
                              {p.path}
                            </span>
                            <span className="text-fg-muted shrink-0">
                              {formatDuration(p.durationSeconds)}
                            </span>
                          </div>
                          {p.timestamp ? (
                            <p className="text-fg-muted pl-4 text-[11px]">
                              {formatDateTime(p.timestamp)}
                            </p>
                          ) : null}
                        </li>
                      ))}
                    </ol>
                  </div>
                ))
              )}
            </div>
          </div>
        ) : null}
      </ResponsiveDetailSheet>

      <ConfirmSheet
        open={confirmDeleteOpen}
        onClose={() => setConfirmDeleteOpen(false)}
        onConfirm={() => deleteMutation.mutate()}
        loading={deleteMutation.isPending}
        title="Delete visitor data?"
        description="This permanently erases this visitor's profile, sessions, and pageview history from the database. This action cannot be undone."
        confirmLabel="Delete permanently"
      />
    </>
  );
}
