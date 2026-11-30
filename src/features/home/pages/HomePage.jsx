import { useState } from 'react';
import { Link } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Eye,
  MailWarning,
  MessageSquare,
  Users,
} from 'lucide-react';
import { analyticsApi } from '@/features/analytics/api/analyticsApi';
import { messagesApi } from '@/features/messages/api/messagesApi';
import { extractUnreadCount } from '@/features/messages/hooks/useMessages';
import { emailsApi } from '@/features/emails/api/emailsApi';
import { StatusCard } from '../components/StatusCard';
import { Card, CardContent, CardHeader, CardTitle, StatCard } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Avatar } from '@/components/ui/Avatar';
import { Tabs } from '@/components/ui/Tabs';
import { SkeletonCard } from '@/components/ui/Skeleton';
import { ErrorState } from '@/components/ui/ErrorState';
import { EmptyState } from '@/components/ui/EmptyState';
import { formatNumber, formatRelativeTime } from '@/lib/utils';

const PROBLEM_STATUSES = new Set([
  'deferred',
  'soft_bounce',
  'hard_bounce',
  'blocked',
  'spam',
  'invalid',
  'failed',
]);

const PERIOD_TABS = [
  { id: 'today', label: 'Today' },
  { id: 'last7Days', label: '7 Days' },
  { id: 'last30Days', label: '30 Days' },
];

/**
 * Dashboard home page: site status, live visitors, quick stats, latest 5 messages, email issues.
 */
export function HomePage() {
  const [period, setPeriod] = useState('last7Days');

  const overviewQuery = useQuery({
    queryKey: ['analytics', 'overview', 'home'],
    queryFn: () => analyticsApi.overview(),
  });

  const liveQuery = useQuery({
    queryKey: ['analytics', 'live'],
    queryFn: () => analyticsApi.live(),
    refetchInterval: 20_000,
  });

  const messagesQuery = useQuery({
    queryKey: ['messages', 'preview'],
    queryFn: () => messagesApi.list({ page: 1, limit: 5 }),
  });

  const newMessagesCountQuery = useQuery({
    queryKey: ['messages', 'unread-count'],
    queryFn: () => messagesApi.list({ status: 'new', page: 1, limit: 1 }),
  });

  const emailsQuery = useQuery({
    queryKey: ['emails', 'recent-problems'],
    queryFn: () => emailsApi.list({ page: 1, limit: 15 }),
  });

  const periodData = overviewQuery.data?.periods?.[period] || {};
  const visitorsVal =
    periodData.uniqueVisitors ?? periodData.visitors ?? overviewQuery.data?.uniqueVisitors ?? 0;
  const pageviewsVal =
    periodData.totalPageviews ?? periodData.pageviews ?? overviewQuery.data?.totalPageviews ?? 0;
  const newMsgCount = extractUnreadCount(newMessagesCountQuery.data);

  const recentMessages = messagesQuery.data?.data || [];
  const emailProblems = (emailsQuery.data?.data || [])
    .filter((em) => PROBLEM_STATUSES.has(em.status))
    .slice(0, 5);

  const todayVisitors = overviewQuery.data?.periods?.today?.uniqueVisitors ?? 0;
  const weekVisitors = overviewQuery.data?.periods?.last7Days?.uniqueVisitors ?? 0;
  const monthVisitors = overviewQuery.data?.periods?.last30Days?.uniqueVisitors ?? 0;

  const todayViews = overviewQuery.data?.periods?.today?.totalPageviews ?? 0;
  const weekViews = overviewQuery.data?.periods?.last7Days?.totalPageviews ?? 0;
  const monthViews = overviewQuery.data?.periods?.last30Days?.totalPageviews ?? 0;

  return (
    <div className="space-y-5">
      {/* Hero Greeting */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-fg text-xl font-bold tracking-tight sm:text-2xl">
            Welcome back, Devendra
          </h1>
          <p className="text-fg-muted mt-0.5 text-xs sm:text-sm">
            Here is what is happening across your portfolio right now.
          </p>
        </div>
        <Link
          to="/analytics"
          className="bg-surface border-border hover:border-accent/40 inline-flex items-center gap-2 self-start rounded-full border px-3.5 py-1.5 text-xs font-medium shadow-2xs transition-colors"
        >
          <span className="bg-success h-2 w-2 animate-pulse rounded-full" aria-hidden="true" />
          <span className="tabular-nums font-semibold">
            {formatNumber(liveQuery.data?.activeCount ?? 0)}
          </span>
          <span className="text-fg-muted">live now</span>
        </Link>
      </div>

      {/* Top row: Status + Live Visitors */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <StatusCard />
        </div>

        <Card className="flex flex-col justify-between">
          <CardHeader className="pb-2">
            <div>
              <CardTitle>Live Visitors</CardTitle>
              <p className="text-fg-muted mt-0.5 text-xs">Active in the last 5 minutes</p>
            </div>
            <span className="bg-success/15 text-success inline-flex h-9 w-9 items-center justify-center rounded-xl">
              <Activity className="h-4 w-4" aria-hidden="true" />
            </span>
          </CardHeader>
          <CardContent className="space-y-3">
            {liveQuery.isLoading ? (
              <p className="text-fg-muted text-sm">Checking live activity...</p>
            ) : liveQuery.isError ? (
              <p className="text-danger text-xs">Unable to load live visitors.</p>
            ) : (
              <>
                <div className="flex items-baseline gap-2">
                  <span className="text-fg text-4xl font-bold tracking-tight">
                    {formatNumber(liveQuery.data?.activeCount ?? 0)}
                  </span>
                  <span className="text-fg-muted text-xs">active right now</span>
                </div>
                <Link
                  to="/analytics"
                  className="text-accent inline-flex items-center gap-1 text-xs font-semibold hover:underline"
                >
                  Open live analytics
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Quick Stats */}
      <section aria-label="Quick stats" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-fg text-base font-semibold">Quick Overview</h2>
          <Tabs tabs={PERIOD_TABS} activeTab={period} onChange={setPeriod} />
        </div>

        {overviewQuery.isLoading ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <SkeletonCard lines={1} />
            <SkeletonCard lines={1} />
            <SkeletonCard lines={1} />
          </div>
        ) : overviewQuery.isError ? (
          <ErrorState
            title="Could not load analytics overview"
            error={overviewQuery.error}
            onRetry={() => overviewQuery.refetch()}
          />
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <StatCard
              label="Visitors"
              value={formatNumber(visitorsVal)}
              icon={Users}
              iconClassName="text-accent bg-accent/10"
              sparkPoints={[monthVisitors, weekVisitors, todayVisitors]}
            />
            <StatCard
              label="Pageviews"
              value={formatNumber(pageviewsVal)}
              icon={Eye}
              iconClassName="text-info bg-sky-500/10"
              sparkPoints={[monthViews, weekViews, todayViews]}
            />
            <StatCard
              label="New Messages"
              value={formatNumber(newMsgCount)}
              icon={MessageSquare}
              iconClassName="text-success bg-emerald-500/10"
              hint="Unread in inbox"
            />
          </div>
        )}
      </section>

      {/* Bottom row: Latest 5 Messages + Email Problems */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Latest Messages</CardTitle>
              <p className="text-fg-muted mt-0.5 text-xs">Most recent contact inquiries</p>
            </div>
            <Link
              to="/messages"
              className="text-accent inline-flex items-center gap-1 text-xs font-semibold hover:underline"
            >
              View all
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </CardHeader>
          <CardContent>
            {messagesQuery.isLoading ? (
              <SkeletonCard lines={3} className="border-0 p-0" />
            ) : messagesQuery.isError ? (
              <ErrorState
                title="Could not load messages"
                error={messagesQuery.error}
                onRetry={() => messagesQuery.refetch()}
              />
            ) : recentMessages.length === 0 ? (
              <EmptyState
                icon={MessageSquare}
                title="No messages yet"
                description="Contact form submissions will appear here."
              />
            ) : (
              <ul className="divide-border divide-y">
                {recentMessages.map((msg) => (
                  <li key={msg.id} className="py-3 first:pt-0 last:pb-0">
                    <Link
                      to={`/messages?selected=${encodeURIComponent(msg.id)}`}
                      className="hover:bg-surface-muted/60 -mx-2 flex items-start gap-3 rounded-xl px-2 py-1.5 transition-colors"
                    >
                      <Avatar name={msg.name} size="sm" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-fg truncate text-sm font-semibold">{msg.name}</p>
                          <span className="text-fg-muted shrink-0 text-[11px]">
                            {formatRelativeTime(msg.createdAt)}
                          </span>
                        </div>
                        <p className="text-fg truncate text-xs font-medium">
                          {msg.subject || '(No subject)'}
                        </p>
                        <p className="text-fg-muted mt-0.5 line-clamp-1 text-xs">{msg.message}</p>
                      </div>
                      {msg.status === 'new' ? (
                        <Badge variant="accent" className="shrink-0">
                          New
                        </Badge>
                      ) : null}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div>
              <CardTitle>Email Delivery Alerts</CardTitle>
              <p className="text-fg-muted mt-0.5 text-xs">Recent bounced or failed emails</p>
            </div>
            <Link
              to="/emails"
              className="text-accent inline-flex items-center gap-1 text-xs font-semibold hover:underline"
            >
              All logs
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </CardHeader>
          <CardContent>
            {emailsQuery.isLoading ? (
              <SkeletonCard lines={3} className="border-0 p-0" />
            ) : emailsQuery.isError ? (
              <ErrorState
                title="Could not check email logs"
                error={emailsQuery.error}
                onRetry={() => emailsQuery.refetch()}
              />
            ) : emailProblems.length === 0 ? (
              <EmptyState
                icon={MailWarning}
                title="No email issues"
                description="Recent confirmation and OTP emails delivered cleanly."
              />
            ) : (
              <ul className="divide-border divide-y">
                {emailProblems.map((em) => (
                  <li key={em.id} className="flex items-start justify-between gap-3 py-3 first:pt-0 last:pb-0">
                    <div className="flex min-w-0 items-start gap-2.5">
                      <AlertTriangle
                        className="text-danger mt-0.5 h-4 w-4 shrink-0"
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <p className="text-fg truncate text-sm font-medium">{em.toEmail}</p>
                        <p className="text-fg-muted truncate text-xs">{em.subject}</p>
                      </div>
                    </div>
                    <Badge variant="danger" className="shrink-0">
                      {em.status.replace('_', ' ')}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
