import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Activity, Filter, RefreshCw, Search, Users, X } from 'lucide-react';
import { analyticsApi } from '../api/analyticsApi';
import { ResponsiveBarChart } from '../components/ResponsiveBarChart';
import { VisitorJourneySheet } from '../components/VisitorJourneySheet';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Tabs } from '@/components/ui/Tabs';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { Pagination } from '@/components/ui/Pagination';
import { SkeletonCard } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import {
  formatDuration,
  formatNumber,
  formatPercent,
  formatRelativeTime,
} from '@/lib/utils';

const ANALYTICS_TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'visitors', label: 'Visitors' },
  { id: 'live', label: 'Live' },
];

const DEVICE_OPTIONS = [
  { value: '', label: 'All devices' },
  { value: 'mobile', label: 'Mobile' },
  { value: 'tablet', label: 'Tablet' },
  { value: 'desktop', label: 'Desktop' },
  { value: 'unknown', label: 'Unknown' },
];

const BOT_OPTIONS = [
  { value: '', label: 'All traffic' },
  { value: 'false', label: 'Humans only' },
  { value: 'true', label: 'Bots only' },
];

function normalizeSourceList(items = [], keyCandidates = ['name', 'source', 'country', 'deviceType', 'browser', 'referrer']) {
  return items.map((item) => {
    let label = 'Direct / Unknown';
    for (const k of keyCandidates) {
      if (item[k]) {
        label = String(item[k]);
        break;
      }
    }
    return {
      label,
      count: item.count ?? item.views ?? item.visitors ?? 0,
    };
  });
}

function useTabVisible() {
  const [visible, setVisible] = useState(() =>
    typeof document !== 'undefined' ? !document.hidden : true
  );
  useEffect(() => {
    const onChange = () => setVisible(!document.hidden);
    document.addEventListener('visibilitychange', onChange);
    return () => document.removeEventListener('visibilitychange', onChange);
  }, []);
  return visible;
}

/**
 * Analytics dashboard: Overview + Top Pages + Sources, Visitors list + Journey, Live visitors.
 */
export function AnalyticsPage() {
  const [activeTab, setActiveTab] = useState('overview');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [pagesPage, setPagesPage] = useState(1);

  // Visitors filters
  const [vPage, setVPage] = useState(1);
  const [vSearch, setVSearch] = useState('');
  const [vDebouncedSearch, setVDebouncedSearch] = useState('');
  const [country, setCountry] = useState('');
  const [deviceType, setDeviceType] = useState('');
  const [browser, setBrowser] = useState('');
  const [isBot, setIsBot] = useState('');
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);
  const [selectedVisitorId, setSelectedVisitorId] = useState(null);

  const isTabVisible = useTabVisible();

  useEffect(() => {
    const t = setTimeout(() => {
      setVDebouncedSearch(vSearch.trim());
      setVPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [vSearch]);

  const dateParams = {
    ...(from ? { from } : {}),
    ...(to ? { to } : {}),
  };

  const overviewQuery = useQuery({
    queryKey: ['analytics', 'overview', dateParams],
    queryFn: () => analyticsApi.overview(dateParams),
    enabled: activeTab === 'overview',
  });

  const pagesQuery = useQuery({
    queryKey: ['analytics', 'pages', { ...dateParams, page: pagesPage, limit: 10 }],
    queryFn: () => analyticsApi.pages({ ...dateParams, page: pagesPage, limit: 10 }),
    enabled: activeTab === 'overview',
  });

  const sourcesQuery = useQuery({
    queryKey: ['analytics', 'sources', { ...dateParams, limit: 8 }],
    queryFn: () => analyticsApi.sources({ ...dateParams, limit: 8 }),
    enabled: activeTab === 'overview',
  });

  const visitorFilters = {
    page: vPage,
    limit: 20,
    ...dateParams,
    ...(vDebouncedSearch ? { search: vDebouncedSearch } : {}),
    ...(country ? { country } : {}),
    ...(deviceType ? { deviceType } : {}),
    ...(browser ? { browser } : {}),
    ...(isBot ? { isBot } : {}),
  };

  const visitorsQuery = useQuery({
    queryKey: ['analytics', 'visitors', visitorFilters],
    queryFn: () => analyticsApi.visitors(visitorFilters),
    enabled: activeTab === 'visitors',
    placeholderData: (prev) => prev,
  });

  const liveQuery = useQuery({
    queryKey: ['analytics', 'live'],
    queryFn: () => analyticsApi.live(),
    enabled: activeTab === 'live',
    refetchInterval: activeTab === 'live' && isTabVisible ? 20_000 : false,
  });

  const activeVisitorFilterCount = [country, deviceType, browser, isBot, from, to].filter(
    Boolean
  ).length;

  const clearVisitorFilters = () => {
    setCountry('');
    setDeviceType('');
    setBrowser('');
    setIsBot('');
    setFrom('');
    setTo('');
    setVSearch('');
    setVDebouncedSearch('');
    setVPage(1);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Tabs tabs={ANALYTICS_TABS} activeTab={activeTab} onChange={setActiveTab} />

        {activeTab !== 'live' ? (
          <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
            <Input
              aria-label="From date"
              type="date"
              value={from}
              onChange={(e) => {
                setFrom(e.target.value);
                setPagesPage(1);
                setVPage(1);
              }}
            />
            <Input
              aria-label="To date"
              type="date"
              value={to}
              onChange={(e) => {
                setTo(e.target.value);
                setPagesPage(1);
                setVPage(1);
              }}
            />
          </div>
        ) : null}
      </div>

      {/* OVERVIEW TAB */}
      {activeTab === 'overview' ? (
        <div className="space-y-4">
          {overviewQuery.isLoading ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              {Array.from({ length: 6 }).map((_, i) => (
                <SkeletonCard key={i} lines={1} />
              ))}
            </div>
          ) : overviewQuery.isError ? (
            <ErrorState
              title="Could not load analytics overview"
              error={overviewQuery.error}
              onRetry={() => overviewQuery.refetch()}
            />
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              <Card className="p-3.5">
                <p className="text-fg-muted text-[11px] font-medium">Pageviews</p>
                <p className="mt-1 text-xl font-bold">
                  {formatNumber(overviewQuery.data?.totalPageviews)}
                </p>
              </Card>
              <Card className="p-3.5">
                <p className="text-fg-muted text-[11px] font-medium">Visitors</p>
                <p className="mt-1 text-xl font-bold">
                  {formatNumber(overviewQuery.data?.uniqueVisitors)}
                </p>
              </Card>
              <Card className="p-3.5">
                <p className="text-fg-muted text-[11px] font-medium">Sessions</p>
                <p className="mt-1 text-xl font-bold">
                  {formatNumber(overviewQuery.data?.totalSessions)}
                </p>
              </Card>
              <Card className="p-3.5">
                <p className="text-fg-muted text-[11px] font-medium">Avg Duration</p>
                <p className="mt-1 text-xl font-bold">
                  {formatDuration(overviewQuery.data?.averageSessionDurationSeconds)}
                </p>
              </Card>
              <Card className="p-3.5">
                <p className="text-fg-muted text-[11px] font-medium">Bounce Rate</p>
                <p className="mt-1 text-xl font-bold">
                  {formatPercent(overviewQuery.data?.bounceRate)}
                </p>
              </Card>
              <Card className="p-3.5">
                <p className="text-fg-muted text-[11px] font-medium">Bots Filtered</p>
                <p className="mt-1 text-xl font-bold">
                  {formatNumber(overviewQuery.data?.botCount)}
                </p>
              </Card>
            </div>
          )}

          {/* Top Pages */}
          <Card>
            <CardHeader>
              <CardTitle>Top Pages</CardTitle>
            </CardHeader>
            <CardContent>
              {pagesQuery.isLoading ? (
                <SkeletonCard lines={4} className="border-0 p-0" />
              ) : pagesQuery.isError ? (
                <ErrorState
                  title="Could not load top pages"
                  error={pagesQuery.error}
                  onRetry={() => pagesQuery.refetch()}
                />
              ) : !(pagesQuery.data?.data || []).length ? (
                <EmptyState title="No pageviews yet" description="Page statistics will show here." />
              ) : (
                <>
                  <div className="space-y-2 lg:hidden">
                    {pagesQuery.data.data.map((p) => (
                      <div
                        key={p.path}
                        className="bg-bg border-border flex items-center justify-between gap-3 rounded-xl border p-3"
                      >
                        <div className="min-w-0">
                          <p className="text-fg truncate font-mono text-xs font-medium">{p.path}</p>
                          <p className="text-fg-muted mt-0.5 text-[11px]">
                            {formatNumber(p.uniqueVisitors)} unique ·{' '}
                            {formatDuration(p.avgDurationSeconds)} avg
                          </p>
                        </div>
                        <Badge variant="accent">{formatNumber(p.views)}</Badge>
                      </div>
                    ))}
                  </div>

                  <div className="hidden overflow-x-auto lg:block">
                    <table className="w-full border-collapse text-left text-sm">
                      <thead>
                        <tr className="border-border text-fg-muted border-b text-xs uppercase">
                          <th className="py-2.5 pr-4">Path</th>
                          <th className="px-4 py-2.5 text-right">Views</th>
                          <th className="px-4 py-2.5 text-right">Unique</th>
                          <th className="py-2.5 pl-4 text-right">Avg Time</th>
                        </tr>
                      </thead>
                      <tbody className="divide-border divide-y">
                        {pagesQuery.data.data.map((p) => (
                          <tr key={p.path}>
                            <td className="py-2.5 pr-4 font-mono text-xs">{p.path}</td>
                            <td className="px-4 py-2.5 text-right font-semibold">
                              {formatNumber(p.views)}
                            </td>
                            <td className="text-fg-muted px-4 py-2.5 text-right">
                              {formatNumber(p.uniqueVisitors)}
                            </td>
                            <td className="text-fg-muted py-2.5 pl-4 text-right">
                              {formatDuration(p.avgDurationSeconds)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <Pagination
                    page={pagesQuery.data.pagination?.page || 1}
                    totalPages={pagesQuery.data.pagination?.totalPages || 1}
                    total={pagesQuery.data.pagination?.total}
                    onPageChange={setPagesPage}
                  />
                </>
              )}
            </CardContent>
          </Card>

          {/* Sources Charts */}
          {sourcesQuery.isLoading ? (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <SkeletonCard lines={4} />
              <SkeletonCard lines={4} />
            </div>
          ) : sourcesQuery.isError ? (
            <ErrorState
              title="Could not load traffic sources"
              error={sourcesQuery.error}
              onRetry={() => sourcesQuery.refetch()}
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle>Referrers</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveBarChart
                    title="Top referrers"
                    items={normalizeSourceList(sourcesQuery.data?.referrers)}
                  />
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>UTM Sources</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveBarChart
                    title="Top UTM sources"
                    items={normalizeSourceList(sourcesQuery.data?.utmSources)}
                  />
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Countries</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveBarChart
                    title="Top countries"
                    items={normalizeSourceList(sourcesQuery.data?.countries)}
                  />
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Devices & Browsers</CardTitle>
                </CardHeader>
                <CardContent className="space-y-5">
                  <ResponsiveBarChart
                    title="Devices breakdown"
                    items={normalizeSourceList(sourcesQuery.data?.devices)}
                  />
                  <div className="border-border border-t pt-4">
                    <p className="text-fg-muted mb-2 text-xs font-semibold uppercase">Browsers</p>
                    <ResponsiveBarChart
                      title="Browsers breakdown"
                      items={normalizeSourceList(sourcesQuery.data?.browsers)}
                    />
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      ) : null}

      {/* VISITORS TAB */}
      {activeTab === 'visitors' ? (
        <div className="space-y-4">
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <div className="flex-1">
              <Input
                aria-label="Search visitors by IP or ID"
                placeholder="Search by IP or visitor ID..."
                value={vSearch}
                onChange={(e) => setVSearch(e.target.value)}
                leftIcon={<Search className="h-4 w-4" />}
                rightSlot={
                  vSearch ? (
                    <button
                      type="button"
                      onClick={() => setVSearch('')}
                      aria-label="Clear search"
                      className="text-fg-muted hover:text-fg flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  ) : null
                }
              />
            </div>

            <Button
              variant="secondary"
              onClick={() => setFilterSheetOpen(true)}
              className="lg:hidden"
            >
              <Filter className="h-4 w-4" aria-hidden="true" />
              Filters
              {activeVisitorFilterCount > 0 ? (
                <Badge variant="accent">{activeVisitorFilterCount}</Badge>
              ) : null}
            </Button>
          </div>

          <Card className="hidden p-4 lg:block">
            <div className="grid grid-cols-5 items-end gap-3">
              <Input
                label="Country"
                placeholder="e.g. IN, US"
                value={country}
                onChange={(e) => {
                  setCountry(e.target.value);
                  setVPage(1);
                }}
              />
              <Select
                label="Device"
                options={DEVICE_OPTIONS}
                value={deviceType}
                onChange={(e) => {
                  setDeviceType(e.target.value);
                  setVPage(1);
                }}
              />
              <Input
                label="Browser"
                placeholder="e.g. Chrome"
                value={browser}
                onChange={(e) => {
                  setBrowser(e.target.value);
                  setVPage(1);
                }}
              />
              <Select
                label="Traffic type"
                options={BOT_OPTIONS}
                value={isBot}
                onChange={(e) => {
                  setIsBot(e.target.value);
                  setVPage(1);
                }}
              />
              <div className="flex justify-end">
                {activeVisitorFilterCount > 0 || vDebouncedSearch ? (
                  <Button variant="ghost" onClick={clearVisitorFilters}>
                    Reset
                  </Button>
                ) : null}
              </div>
            </div>
          </Card>

          {visitorsQuery.isLoading ? (
            <div className="space-y-3">
              <SkeletonCard lines={2} />
              <SkeletonCard lines={2} />
            </div>
          ) : visitorsQuery.isError ? (
            <ErrorState
              title="Could not load visitors"
              error={visitorsQuery.error}
              onRetry={() => visitorsQuery.refetch()}
            />
          ) : !(visitorsQuery.data?.data || []).length ? (
            <EmptyState
              icon={Users}
              title="No visitors found"
              description="Adjust your filters or date range to see visitor records."
            />
          ) : (
            <>
              <div className="space-y-2.5 lg:hidden">
                {visitorsQuery.data.data.map((v) => (
                  <button
                    key={v.visitorId}
                    type="button"
                    onClick={() => setSelectedVisitorId(v.visitorId)}
                    className="bg-surface border-border hover:border-accent/40 w-full cursor-pointer rounded-2xl border p-3.5 text-left transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold">
                        {v.ip || v.visitorId.slice(0, 8)}
                      </span>
                      <Badge variant={v.isBot ? 'warning' : 'success'}>
                        {v.isBot ? 'Bot' : 'Human'}
                      </Badge>
                    </div>
                    <p className="text-fg-muted mt-1 text-xs">
                      {[v.city, v.country].filter(Boolean).join(', ') || 'Unknown location'} ·{' '}
                      {v.deviceType || 'unknown'} · {v.browser || 'unknown'}
                    </p>
                    <div className="text-fg-muted mt-2 flex items-center justify-between text-[11px]">
                      <span>
                        {v.totalSessions} sessions · {v.totalPageviews} views
                      </span>
                      <span>{formatRelativeTime(v.lastSeen)}</span>
                    </div>
                  </button>
                ))}
              </div>

              <Card className="hidden overflow-hidden lg:block">
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-border bg-surface-muted/60 text-fg-muted border-b text-xs uppercase">
                        <th className="px-4 py-3">IP / Visitor</th>
                        <th className="px-4 py-3">Location</th>
                        <th className="px-4 py-3">Device</th>
                        <th className="px-4 py-3 text-right">Sessions</th>
                        <th className="px-4 py-3 text-right">Views</th>
                        <th className="px-4 py-3 text-right">Last Seen</th>
                      </tr>
                    </thead>
                    <tbody className="divide-border divide-y">
                      {visitorsQuery.data.data.map((v) => (
                        <tr
                          key={v.visitorId}
                          onClick={() => setSelectedVisitorId(v.visitorId)}
                          className="hover:bg-surface-muted/50 cursor-pointer transition-colors"
                        >
                          <td className="px-4 py-3">
                            <p className="font-mono text-xs font-medium">{v.ip || '—'}</p>
                            <p className="text-fg-muted font-mono text-[11px]">
                              {v.visitorId.slice(0, 12)}…
                            </p>
                          </td>
                          <td className="px-4 py-3 text-xs">
                            {[v.city, v.country].filter(Boolean).join(', ') || 'Unknown'}
                          </td>
                          <td className="px-4 py-3 text-xs">
                            <span>
                              {[v.deviceType, v.browser, v.os].filter(Boolean).join(' · ')}
                            </span>
                            {v.isBot ? (
                              <Badge variant="warning" className="ml-2">
                                Bot
                              </Badge>
                            ) : null}
                          </td>
                          <td className="px-4 py-3 text-right font-medium">{v.totalSessions}</td>
                          <td className="px-4 py-3 text-right font-medium">{v.totalPageviews}</td>
                          <td className="text-fg-muted px-4 py-3 text-right text-xs">
                            {formatRelativeTime(v.lastSeen)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>

              <Pagination
                page={visitorsQuery.data.pagination?.page || 1}
                totalPages={visitorsQuery.data.pagination?.totalPages || 1}
                total={visitorsQuery.data.pagination?.total}
                onPageChange={setVPage}
              />
            </>
          )}
        </div>
      ) : null}

      {/* LIVE TAB */}
      {activeTab === 'live' ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="bg-success h-2.5 w-2.5 animate-pulse rounded-full" aria-hidden="true" />
              <p className="text-sm font-medium">
                {formatNumber(liveQuery.data?.activeCount ?? 0)} active visitor(s)
              </p>
              <span className="text-fg-muted hidden text-xs sm:inline">
                · Auto-refreshes every 20s when tab is active
              </span>
            </div>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => liveQuery.refetch()}
              loading={liveQuery.isFetching && !liveQuery.isLoading}
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Refresh
            </Button>
          </div>

          {liveQuery.isLoading ? (
            <SkeletonCard lines={3} />
          ) : liveQuery.isError ? (
            <ErrorState
              title="Could not load live visitors"
              error={liveQuery.error}
              onRetry={() => liveQuery.refetch()}
            />
          ) : !(liveQuery.data?.visitors || []).length ? (
            <EmptyState
              icon={Activity}
              title="No active visitors right now"
              description="Visitors active in the last 5 minutes will appear here."
            />
          ) : (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {liveQuery.data.visitors.map((v) => (
                <button
                  key={`${v.visitorId}-${v.sessionId}`}
                  type="button"
                  onClick={() => setSelectedVisitorId(v.visitorId)}
                  className="bg-surface border-border hover:border-accent/40 cursor-pointer rounded-2xl border p-4 text-left transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-accent font-mono text-xs font-semibold">
                      {v.currentPage || '/'}
                    </span>
                    <span className="text-fg-muted text-[11px]">
                      {formatRelativeTime(v.lastActivityAt)}
                    </span>
                  </div>
                  <p className="text-fg-muted mt-1.5 text-xs">
                    {[v.city, v.country].filter(Boolean).join(', ') || 'Unknown location'} ·{' '}
                    {[v.deviceType, v.browser, v.os].filter(Boolean).join(' · ')}
                  </p>
                  {v.ip ? (
                    <p className="text-fg-muted mt-1 font-mono text-[11px]">{v.ip}</p>
                  ) : null}
                </button>
              ))}
            </div>
          )}
        </div>
      ) : null}

      {/* Mobile Visitors Filter Sheet */}
      <BottomSheet
        open={filterSheetOpen}
        onClose={() => setFilterSheetOpen(false)}
        title="Filter Visitors"
        footer={
          <div className="flex items-center justify-between gap-2">
            <Button
              variant="ghost"
              onClick={() => {
                clearVisitorFilters();
                setFilterSheetOpen(false);
              }}
            >
              Reset
            </Button>
            <Button onClick={() => setFilterSheetOpen(false)}>Apply</Button>
          </div>
        }
      >
        <div className="space-y-3.5">
          <Input
            label="Country"
            placeholder="e.g. IN, US"
            value={country}
            onChange={(e) => {
              setCountry(e.target.value);
              setVPage(1);
            }}
          />
          <Select
            label="Device"
            options={DEVICE_OPTIONS}
            value={deviceType}
            onChange={(e) => {
              setDeviceType(e.target.value);
              setVPage(1);
            }}
          />
          <Input
            label="Browser"
            placeholder="e.g. Chrome"
            value={browser}
            onChange={(e) => {
              setBrowser(e.target.value);
              setVPage(1);
            }}
          />
          <Select
            label="Traffic type"
            options={BOT_OPTIONS}
            value={isBot}
            onChange={(e) => {
              setIsBot(e.target.value);
              setVPage(1);
            }}
          />
        </div>
      </BottomSheet>

      <VisitorJourneySheet
        visitorId={selectedVisitorId}
        open={Boolean(selectedVisitorId)}
        onClose={() => setSelectedVisitorId(null)}
      />
    </div>
  );
}
