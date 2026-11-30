import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Filter, Mail, RefreshCw, Search, X } from 'lucide-react';
import { emailsApi } from '../api/emailsApi';
import { EmailDetailSheet, getEmailStatusVariant } from '../components/EmailDetailSheet';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { Pagination } from '@/components/ui/Pagination';
import { SkeletonCard } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { formatNumber, formatPercent, formatRelativeTime } from '@/lib/utils';

const TYPE_OPTIONS = [
  { value: '', label: 'All types' },
  { value: 'contact_confirmation', label: 'Contact confirmation' },
  { value: 'admin_otp', label: 'Admin OTP' },
];

const STATUS_OPTIONS = [
  { value: '', label: 'All statuses' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'sent', label: 'Sent' },
  { value: 'queued', label: 'Queued' },
  { value: 'deferred', label: 'Deferred' },
  { value: 'soft_bounce', label: 'Soft bounce' },
  { value: 'hard_bounce', label: 'Hard bounce' },
  { value: 'blocked', label: 'Blocked' },
  { value: 'spam', label: 'Spam' },
  { value: 'invalid', label: 'Invalid' },
  { value: 'failed', label: 'Failed' },
  { value: 'skipped', label: 'Skipped' },
];

/**
 * Email delivery logs and stats screen.
 */
export function EmailsPage() {
  const [page, setPage] = useState(1);
  const [type, setType] = useState('');
  const [status, setStatus] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);
  const [selectedEmailId, setSelectedEmailId] = useState(null);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [search]);

  const dateParams = {
    ...(from ? { from } : {}),
    ...(to ? { to } : {}),
  };

  const statsQuery = useQuery({
    queryKey: ['emails', 'stats', dateParams],
    queryFn: () => emailsApi.stats(dateParams),
  });

  const listFilters = {
    page,
    limit: 20,
    ...dateParams,
    ...(type ? { type } : {}),
    ...(status ? { status } : {}),
    ...(debouncedSearch ? { search: debouncedSearch } : {}),
  };

  const listQuery = useQuery({
    queryKey: ['emails', 'list', listFilters],
    queryFn: () => emailsApi.list(listFilters),
    placeholderData: (prev) => prev,
  });

  const activeFilterCount = [type, status, from, to].filter(Boolean).length;

  const clearFilters = () => {
    setType('');
    setStatus('');
    setFrom('');
    setTo('');
    setSearch('');
    setDebouncedSearch('');
    setPage(1);
  };

  const items = listQuery.data?.data || [];
  const pagination = listQuery.data?.pagination || { page: 1, totalPages: 1, total: 0 };

  return (
    <div className="space-y-4">
      {/* Stats Cards */}
      {statsQuery.isLoading ? (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <SkeletonCard lines={1} />
          <SkeletonCard lines={1} />
          <SkeletonCard lines={1} />
          <SkeletonCard lines={1} />
        </div>
      ) : statsQuery.isError ? (
        <ErrorState
          title="Could not load email stats"
          error={statsQuery.error}
          onRetry={() => statsQuery.refetch()}
        />
      ) : (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Card className="p-3.5">
            <p className="text-fg-muted text-[11px] font-medium">Delivery Rate</p>
            <p className="text-success mt-1 text-xl font-bold">
              {formatPercent(statsQuery.data?.deliveryRate)}
            </p>
          </Card>
          <Card className="p-3.5">
            <p className="text-fg-muted text-[11px] font-medium">Bounce Rate</p>
            <p className="text-warning mt-1 text-xl font-bold">
              {formatPercent(statsQuery.data?.bounceRate)}
            </p>
          </Card>
          <Card className="p-3.5">
            <p className="text-fg-muted text-[11px] font-medium">Spam Reports</p>
            <p className="mt-1 text-xl font-bold">{formatNumber(statsQuery.data?.spamCount)}</p>
          </Card>
          <Card className="p-3.5">
            <p className="text-fg-muted text-[11px] font-medium">Failures (24h)</p>
            <p className="text-danger mt-1 text-xl font-bold">
              {formatNumber(statsQuery.data?.failuresLast24h)}
            </p>
          </Card>
        </div>
      )}

      {/* Search & Actions */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
        <div className="flex-1">
          <Input
            aria-label="Search emails"
            placeholder="Search by recipient email or subject..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            leftIcon={<Search className="h-4 w-4" />}
            rightSlot={
              search ? (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  aria-label="Clear search"
                  className="text-fg-muted hover:text-fg flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg"
                >
                  <X className="h-4 w-4" />
                </button>
              ) : null
            }
          />
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            onClick={() => setFilterSheetOpen(true)}
            className="lg:hidden"
          >
            <Filter className="h-4 w-4" aria-hidden="true" />
            Filters
            {activeFilterCount > 0 ? (
              <Badge variant="accent">{activeFilterCount}</Badge>
            ) : null}
          </Button>
          <Button
            variant="secondary"
            onClick={() => {
              listQuery.refetch();
              statsQuery.refetch();
            }}
            loading={listQuery.isFetching && !listQuery.isLoading}
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Refresh</span>
          </Button>
        </div>
      </div>

      {/* Desktop Filters */}
      <Card className="hidden p-4 lg:block">
        <div className="grid grid-cols-5 items-end gap-3">
          <Select
            label="Type"
            options={TYPE_OPTIONS}
            value={type}
            onChange={(e) => {
              setType(e.target.value);
              setPage(1);
            }}
          />
          <Select
            label="Status"
            options={STATUS_OPTIONS}
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
          />
          <Input
            label="From date"
            type="date"
            value={from}
            onChange={(e) => {
              setFrom(e.target.value);
              setPage(1);
            }}
          />
          <Input
            label="To date"
            type="date"
            value={to}
            onChange={(e) => {
              setTo(e.target.value);
              setPage(1);
            }}
          />
          <div className="flex justify-end">
            {activeFilterCount > 0 || debouncedSearch ? (
              <Button variant="ghost" onClick={clearFilters}>
                Reset
              </Button>
            ) : null}
          </div>
        </div>
      </Card>

      {/* List */}
      {listQuery.isLoading ? (
        <div className="space-y-3">
          <SkeletonCard lines={2} />
          <SkeletonCard lines={2} />
        </div>
      ) : listQuery.isError ? (
        <ErrorState
          title="Could not load email logs"
          error={listQuery.error}
          onRetry={() => listQuery.refetch()}
        />
      ) : items.length === 0 ? (
        <EmptyState
          icon={Mail}
          title="No email logs found"
          description="Sent confirmation and OTP emails will appear here."
        />
      ) : (
        <>
          <div className="space-y-2.5 lg:hidden">
            {items.map((em) => (
              <button
                key={em.id}
                type="button"
                onClick={() => setSelectedEmailId(em.id)}
                className="bg-surface border-border hover:border-accent/40 w-full cursor-pointer rounded-2xl border p-3.5 text-left transition-colors"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-fg truncate text-sm font-semibold">{em.toEmail}</span>
                  <Badge variant={getEmailStatusVariant(em.status)}>
                    {String(em.status || '').replace('_', ' ')}
                  </Badge>
                </div>
                <p className="text-fg mt-1 truncate text-xs">{em.subject}</p>
                <div className="text-fg-muted mt-2 flex items-center justify-between text-[11px]">
                  <span>{em.type}</span>
                  <span>{formatRelativeTime(em.sentAt || em.createdAt)}</span>
                </div>
              </button>
            ))}
          </div>

          <Card className="hidden overflow-hidden lg:block">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-border bg-surface-muted/60 text-fg-muted border-b text-xs uppercase">
                    <th className="px-4 py-3">Recipient</th>
                    <th className="px-4 py-3">Subject</th>
                    <th className="px-4 py-3">Type</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Sent</th>
                  </tr>
                </thead>
                <tbody className="divide-border divide-y">
                  {items.map((em) => (
                    <tr
                      key={em.id}
                      onClick={() => setSelectedEmailId(em.id)}
                      className="hover:bg-surface-muted/50 cursor-pointer transition-colors"
                    >
                      <td className="px-4 py-3 font-medium">{em.toEmail}</td>
                      <td className="max-w-sm truncate px-4 py-3">{em.subject}</td>
                      <td className="px-4 py-3">
                        <Badge variant="neutral">{em.type}</Badge>
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={getEmailStatusVariant(em.status)}>
                          {String(em.status || '').replace('_', ' ')}
                        </Badge>
                      </td>
                      <td className="text-fg-muted px-4 py-3 text-right text-xs">
                        {formatRelativeTime(em.sentAt || em.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          <Pagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            total={pagination.total}
            onPageChange={setPage}
          />
        </>
      )}

      {/* Mobile Filter Sheet */}
      <BottomSheet
        open={filterSheetOpen}
        onClose={() => setFilterSheetOpen(false)}
        title="Filter Emails"
        footer={
          <div className="flex items-center justify-between gap-2">
            <Button
              variant="ghost"
              onClick={() => {
                clearFilters();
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
          <Select
            label="Type"
            options={TYPE_OPTIONS}
            value={type}
            onChange={(e) => {
              setType(e.target.value);
              setPage(1);
            }}
          />
          <Select
            label="Status"
            options={STATUS_OPTIONS}
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
          />
          <Input
            label="From date"
            type="date"
            value={from}
            onChange={(e) => {
              setFrom(e.target.value);
              setPage(1);
            }}
          />
          <Input
            label="To date"
            type="date"
            value={to}
            onChange={(e) => {
              setTo(e.target.value);
              setPage(1);
            }}
          />
        </div>
      </BottomSheet>

      <EmailDetailSheet
        emailId={selectedEmailId}
        open={Boolean(selectedEmailId)}
        onClose={() => setSelectedEmailId(null)}
      />
    </div>
  );
}
