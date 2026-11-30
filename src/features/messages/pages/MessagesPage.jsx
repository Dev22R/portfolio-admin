import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import { Filter, Mail, MessageSquare, RefreshCw, Search, X } from 'lucide-react';
import { useMessagesList } from '../hooks/useMessages';
import { MessageDetailSheet } from '../components/MessageDetailSheet';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Avatar } from '@/components/ui/Avatar';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { Pagination } from '@/components/ui/Pagination';
import { SkeletonCard } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { cn, formatDateTime, formatRelativeTime } from '@/lib/utils';
import { Tooltip } from '@/components/ui/Tooltip';

const STATUS_OPTIONS = [
  { value: '', label: 'All statuses' },
  { value: 'new', label: 'New' },
  { value: 'read', label: 'Read' },
  { value: 'archived', label: 'Archived' },
];

/**
 * Contact Messages inbox with search, status/date filters (BottomSheet on mobile),
 * stacked cards on mobile, table on desktop, and detail sheet/drawer.
 */
export function MessagesPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [status, setStatus] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);
  const [selectedMessage, setSelectedMessage] = useState(null);

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const queryFilters = {
    page,
    limit,
    ...(status ? { status } : {}),
    ...(debouncedSearch ? { search: debouncedSearch } : {}),
    ...(from ? { from } : {}),
    ...(to ? { to } : {}),
  };

  const messagesQuery = useMessagesList(queryFilters);
  const items = useMemo(() => messagesQuery.data?.data || [], [messagesQuery.data]);
  const pagination = messagesQuery.data?.pagination || { page: 1, totalPages: 1, total: 0 };

  // Resolve selected message from click state or ?selected=<id> / ?highlight=<id> query param
  const selectedIdParam = searchParams.get('selected') || searchParams.get('highlight');
  const activeMessage = useMemo(() => {
    if (selectedMessage) return selectedMessage;
    if (selectedIdParam && items.length > 0) {
      return items.find((m) => m.id === selectedIdParam) || null;
    }
    return null;
  }, [selectedMessage, selectedIdParam, items]);

  const activeFilterCount = [status, from, to].filter(Boolean).length;

  const clearFilters = () => {
    setStatus('');
    setFrom('');
    setTo('');
    setSearch('');
    setDebouncedSearch('');
    setPage(1);
    setLimit(20);
  };

  const handleCloseDetail = () => {
    setSelectedMessage(null);
    if (selectedIdParam) {
      searchParams.delete('selected');
      searchParams.delete('highlight');
      setSearchParams(searchParams, { replace: true });
    }
  };

  return (
    <div className="space-y-4">
      {/* Header & Search */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 flex-1">
          <Input
            aria-label="Search messages"
            placeholder="Search by name, email, or subject..."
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
          {/* Mobile filter sheet trigger */}
          <Button
            variant="secondary"
            onClick={() => setFilterSheetOpen(true)}
            className="lg:hidden"
          >
            <Filter className="h-4 w-4" aria-hidden="true" />
            Filters
            {activeFilterCount > 0 ? (
              <Badge variant="accent" className="ml-0.5">
                {activeFilterCount}
              </Badge>
            ) : null}
          </Button>

          <Button
            variant="secondary"
            onClick={() => messagesQuery.refetch()}
            loading={messagesQuery.isFetching && !messagesQuery.isLoading}
            aria-label="Refresh messages"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Refresh</span>
          </Button>
        </div>
      </div>

      {/* Desktop Inline Filters */}
      <Card className="hidden p-4 lg:block">
        <div className="grid grid-cols-4 items-end gap-3">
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
                Clear filters
              </Button>
            ) : null}
          </div>
        </div>
      </Card>

      {/* Content */}
      {messagesQuery.isLoading ? (
        <div className="space-y-3">
          <SkeletonCard lines={2} />
          <SkeletonCard lines={2} />
          <SkeletonCard lines={2} />
        </div>
      ) : messagesQuery.isError ? (
        <ErrorState
          title="Could not load messages"
          error={messagesQuery.error}
          onRetry={() => messagesQuery.refetch()}
        />
      ) : items.length === 0 ? (
        <EmptyState
          icon={MessageSquare}
          title="No messages found"
          description={
            activeFilterCount > 0 || debouncedSearch
              ? 'Try clearing your search or date filters.'
              : 'New contact form submissions will appear here.'
          }
          action={
            activeFilterCount > 0 || debouncedSearch ? (
              <Button variant="secondary" size="sm" onClick={clearFilters}>
                Clear filters
              </Button>
            ) : null
          }
        />
      ) : (
        <>
          {/* Mobile Stacked Cards (<1024px) */}
          <div className="space-y-2.5 lg:hidden">
            {items.map((msg) => {
              const isNew = msg.status === 'new';
              return (
                <button
                  key={msg.id}
                  type="button"
                  onClick={() => setSelectedMessage(msg)}
                  className={cn(
                    'bg-surface border-border hover:border-accent/40 flex w-full cursor-pointer items-start gap-3 rounded-2xl border p-3.5 text-left transition-colors',
                    isNew && 'border-accent/30'
                  )}
                >
                  <div className="relative">
                    <Avatar name={msg.name} size="md" />
                    {isNew ? (
                      <span
                        aria-label="New message"
                        className="bg-accent ring-surface absolute -top-0.5 -right-0.5 h-3 w-3 rounded-full ring-2"
                      />
                    ) : null}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-fg truncate text-sm font-semibold">{msg.name}</p>
                      <Tooltip content={formatDateTime(msg.createdAt)}>
                        <span className="text-fg-muted shrink-0 text-[11px]">
                          {formatRelativeTime(msg.createdAt)}
                        </span>
                      </Tooltip>
                    </div>
                    <p className="text-fg mt-0.5 truncate text-xs font-medium">
                      {msg.subject || '(No subject)'}
                    </p>
                    <p className="text-fg-muted mt-1 line-clamp-2 text-xs leading-relaxed">
                      {msg.message}
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      <Badge variant={isNew ? 'accent' : 'neutral'}>{msg.status || 'new'}</Badge>
                      {msg.emailStatus ? (
                        <Badge variant={msg.emailStatus === 'delivered' ? 'success' : 'info'}>
                          <Mail className="h-3 w-3" aria-hidden="true" />
                          {msg.emailStatus}
                        </Badge>
                      ) : null}
                    </div>
                  </div>
                </button>
              );
            })}

            {pagination.total > items.length && limit < 50 ? (
              <div className="pt-2">
                <Button
                  variant="secondary"
                  fullWidth
                  onClick={() => setLimit((prev) => Math.min(50, prev + 20))}
                >
                  Load more
                </Button>
              </div>
            ) : null}
          </div>

          {/* Desktop Table (>=1024px) */}
          <Card className="hidden overflow-hidden lg:block">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-border bg-surface-muted/60 text-fg-muted border-b text-xs font-semibold uppercase tracking-wider">
                    <th className="px-4 py-3">Sender</th>
                    <th className="px-4 py-3">Subject & Message</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Email</th>
                    <th className="px-4 py-3 text-right">Received</th>
                  </tr>
                </thead>
                <tbody className="divide-border divide-y">
                  {items.map((msg) => {
                    const isNew = msg.status === 'new';
                    return (
                      <tr
                        key={msg.id}
                        onClick={() => setSelectedMessage(msg)}
                        className="hover:bg-surface-muted/50 cursor-pointer transition-colors"
                      >
                        <td className="px-4 py-3.5 align-top">
                          <div className="flex items-center gap-2.5">
                            <Avatar name={msg.name} size="sm" />
                            <div className="min-w-0">
                              <p className="text-fg font-medium">{msg.name}</p>
                              <p className="text-fg-muted truncate text-xs">{msg.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="max-w-md px-4 py-3.5 align-top">
                          <p className="text-fg truncate font-medium">
                            {msg.subject || '(No subject)'}
                          </p>
                          <p className="text-fg-muted mt-0.5 line-clamp-1 text-xs">{msg.message}</p>
                        </td>
                        <td className="px-4 py-3.5 align-top">
                          <Badge variant={isNew ? 'accent' : 'neutral'}>{msg.status}</Badge>
                        </td>
                        <td className="px-4 py-3.5 align-top">
                          <Badge variant={msg.emailStatus === 'delivered' ? 'success' : 'info'}>
                            {msg.emailStatus || msg.confirmationEmail || '—'}
                          </Badge>
                        </td>
                        <td className="text-fg-muted px-4 py-3.5 text-right align-top text-xs whitespace-nowrap">
                          {formatRelativeTime(msg.createdAt)}
                        </td>
                      </tr>
                    );
                  })}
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

      {/* Mobile Filter Bottom Sheet */}
      <BottomSheet
        open={filterSheetOpen}
        onClose={() => setFilterSheetOpen(false)}
        title="Filter Messages"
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
        <div className="space-y-4">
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

      <MessageDetailSheet
        message={activeMessage}
        open={Boolean(activeMessage)}
        onClose={handleCloseDetail}
      />
    </div>
  );
}
