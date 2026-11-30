import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import {
  CheckCheck,
  CheckSquare,
  Filter,
  Mail,
  MessageSquare,
  RefreshCw,
  Search,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import {
  useDeleteAllMessages,
  useDeleteManyMessages,
  useDeleteMessage,
  useMarkAllRead,
  useMarkManyRead,
  useMarkMessageRead,
  useMessagesList,
} from '../hooks/useMessages';
import { MessageDetailSheet } from '../components/MessageDetailSheet';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Avatar } from '@/components/ui/Avatar';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { ConfirmSheet } from '@/components/ui/ConfirmSheet';
import { Pagination } from '@/components/ui/Pagination';
import { SkeletonCard } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Tooltip } from '@/components/ui/Tooltip';
import { cn, formatDateTime, formatRelativeTime } from '@/lib/utils';

const STATUS_OPTIONS = [
  { value: '', label: 'All statuses' },
  { value: 'new', label: 'New' },
  { value: 'read', label: 'Read' },
  { value: 'archived', label: 'Archived' },
];

/**
 * Contact Messages inbox with search, filters, selection mode, bulk read/delete,
 * mark all read, delete all, and detail sheet/drawer.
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

  // Selection & bulk action state
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);
  const [confirmMarkAllOpen, setConfirmMarkAllOpen] = useState(false);
  const [confirmBulkDeleteOpen, setConfirmBulkDeleteOpen] = useState(false);
  const [confirmDeleteAllOpen, setConfirmDeleteAllOpen] = useState(false);
  const [deleteAllConfirmText, setDeleteAllConfirmText] = useState('');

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

  const markRead = useMarkMessageRead();
  const markManyRead = useMarkManyRead();
  const markAllRead = useMarkAllRead();
  const deleteOne = useDeleteMessage();
  const deleteMany = useDeleteManyMessages();
  const deleteAll = useDeleteAllMessages();

  const selectedIdParam = searchParams.get('selected') || searchParams.get('highlight');
  const activeMessage = useMemo(() => {
    if (selectedMessage) {
      return items.find((m) => m.id === selectedMessage.id) || selectedMessage;
    }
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

  const openMessage = (msg) => {
    setSelectedMessage(msg);
    if (msg.status !== 'read') {
      markRead.mutate(msg.id);
    }
  };

  const handleCloseDetail = () => {
    setSelectedMessage(null);
    if (selectedIdParam) {
      searchParams.delete('selected');
      searchParams.delete('highlight');
      setSearchParams(searchParams, { replace: true });
    }
  };

  const toggleSelectId = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const allPageSelected =
    items.length > 0 && items.every((item) => selectedIds.includes(item.id));

  const toggleSelectAllPage = () => {
    if (allPageSelected) {
      setSelectedIds((prev) => prev.filter((id) => !items.some((m) => m.id === id)));
    } else {
      const pageIds = items.map((m) => m.id);
      setSelectedIds((prev) => Array.from(new Set([...prev, ...pageIds])).slice(0, 100));
    }
  };

  const exitSelectionMode = () => {
    setSelectionMode(false);
    setSelectedIds([]);
  };

  const handleBulkMarkRead = async () => {
    if (!selectedIds.length) return;
    await markManyRead.mutateAsync(selectedIds);
    exitSelectionMode();
  };

  const handleBulkDelete = async () => {
    if (!selectedIds.length) return;
    await deleteMany.mutateAsync(selectedIds);
    setConfirmBulkDeleteOpen(false);
    exitSelectionMode();
  };

  const handleMarkAllRead = async () => {
    await markAllRead.mutateAsync();
    setConfirmMarkAllOpen(false);
  };

  const handleDeleteAll = async (e) => {
    e.preventDefault();
    if (deleteAllConfirmText.trim() !== 'DELETE') return;
    await deleteAll.mutateAsync();
    setDeleteAllConfirmText('');
    setConfirmDeleteAllOpen(false);
    exitSelectionMode();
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

        <div className="flex flex-wrap items-center gap-2">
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
            variant={selectionMode ? 'primary' : 'secondary'}
            onClick={() => (selectionMode ? exitSelectionMode() : setSelectionMode(true))}
            disabled={items.length === 0}
          >
            <CheckSquare className="h-4 w-4" aria-hidden="true" />
            <span>{selectionMode ? 'Done' : 'Select'}</span>
          </Button>

          <Button
            variant="secondary"
            onClick={() => setConfirmMarkAllOpen(true)}
            disabled={items.length === 0 || markAllRead.isPending}
          >
            <CheckCheck className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Mark all read</span>
          </Button>

          <Button
            variant="ghost"
            onClick={() => setConfirmDeleteAllOpen(true)}
            disabled={items.length === 0 || deleteAll.isPending}
            aria-label="Delete all messages"
            className="text-danger hover:bg-danger/10 hover:text-danger"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Delete all</span>
          </Button>

          <Button
            variant="secondary"
            onClick={() => messagesQuery.refetch()}
            loading={messagesQuery.isFetching && !messagesQuery.isLoading}
            aria-label="Refresh messages"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>
      </div>

      {/* Selection Bar */}
      {selectionMode ? (
        <div className="bg-surface border-accent/30 flex flex-wrap items-center justify-between gap-2 rounded-2xl border p-3 shadow-xs">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleSelectAllPage}
              className="text-fg hover:bg-surface-muted flex min-h-10 cursor-pointer items-center gap-2 rounded-xl px-2.5 text-xs font-medium"
            >
              {allPageSelected ? (
                <CheckSquare className="text-accent h-4 w-4" aria-hidden="true" />
              ) : (
                <Square className="text-fg-muted h-4 w-4" aria-hidden="true" />
              )}
              <span>Select all (page)</span>
            </button>
            <span className="text-fg-muted text-xs font-medium tabular-nums">
              {selectedIds.length} selected
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="secondary"
              disabled={selectedIds.length === 0 || markManyRead.isPending}
              loading={markManyRead.isPending}
              onClick={handleBulkMarkRead}
            >
              <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Mark read
            </Button>
            <Button
              size="sm"
              variant="danger"
              disabled={selectedIds.length === 0 || deleteMany.isPending}
              onClick={() => setConfirmBulkDeleteOpen(true)}
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              Delete
            </Button>
          </div>
        </div>
      ) : null}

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
              const isUnread = msg.status !== 'read';
              const isChecked = selectedIds.includes(msg.id);
              return (
                <div
                  key={msg.id}
                  className={cn(
                    'bg-surface border-border flex items-start gap-2 rounded-2xl border p-3.5 transition-colors',
                    isUnread && 'border-accent/30',
                    isChecked && 'bg-accent/5 border-accent'
                  )}
                >
                  {selectionMode ? (
                    <button
                      type="button"
                      onClick={() => toggleSelectId(msg.id)}
                      aria-label={`Select message from ${msg.name}`}
                      aria-pressed={isChecked}
                      className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl"
                    >
                      {isChecked ? (
                        <CheckSquare className="text-accent h-5 w-5" aria-hidden="true" />
                      ) : (
                        <Square className="text-fg-muted h-5 w-5" aria-hidden="true" />
                      )}
                    </button>
                  ) : null}

                  <button
                    type="button"
                    onClick={() =>
                      selectionMode ? toggleSelectId(msg.id) : openMessage(msg)
                    }
                    className="flex min-w-0 flex-1 cursor-pointer items-start gap-3 text-left"
                  >
                    <div className="relative">
                      <Avatar name={msg.name} size="md" />
                      {isUnread ? (
                        <span
                          aria-label="Unread message"
                          className="bg-accent ring-surface absolute -top-0.5 -right-0.5 h-3 w-3 rounded-full ring-2"
                        />
                      ) : null}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p
                          className={cn(
                            'text-fg truncate text-sm',
                            isUnread ? 'font-bold' : 'font-medium'
                          )}
                        >
                          {msg.name}
                        </p>
                        <Tooltip content={formatDateTime(msg.createdAt)}>
                          <span className="text-fg-muted shrink-0 text-[11px]">
                            {formatRelativeTime(msg.createdAt)}
                          </span>
                        </Tooltip>
                      </div>
                      <p
                        className={cn(
                          'text-fg mt-0.5 truncate text-xs',
                          isUnread ? 'font-semibold' : 'font-medium'
                        )}
                      >
                        {msg.subject || '(No subject)'}
                      </p>
                      <p className="text-fg-muted mt-1 line-clamp-2 text-xs leading-relaxed">
                        {msg.message}
                      </p>
                      <div className="mt-2 flex flex-wrap items-center gap-1.5">
                        <Badge variant={isUnread ? 'accent' : 'neutral'}>
                          {msg.status || 'new'}
                        </Badge>
                        {msg.emailStatus ? (
                          <Badge variant={msg.emailStatus === 'delivered' ? 'success' : 'info'}>
                            <Mail className="h-3 w-3" aria-hidden="true" />
                            {msg.emailStatus}
                          </Badge>
                        ) : null}
                      </div>
                    </div>
                  </button>
                </div>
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
                    {selectionMode ? <th className="w-12 px-3 py-3" /> : null}
                    <th className="px-4 py-3">Sender</th>
                    <th className="px-4 py-3">Subject & Message</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Email</th>
                    <th className="px-4 py-3 text-right">Received</th>
                  </tr>
                </thead>
                <tbody className="divide-border divide-y">
                  {items.map((msg) => {
                    const isUnread = msg.status !== 'read';
                    const isChecked = selectedIds.includes(msg.id);
                    return (
                      <tr
                        key={msg.id}
                        onClick={() =>
                          selectionMode ? toggleSelectId(msg.id) : openMessage(msg)
                        }
                        className={cn(
                          'hover:bg-surface-muted/50 cursor-pointer transition-colors',
                          isChecked && 'bg-accent/5'
                        )}
                      >
                        {selectionMode ? (
                          <td
                            className="px-3 py-3.5 align-top"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleSelectId(msg.id);
                            }}
                          >
                            <button
                              type="button"
                              aria-label={`Select message from ${msg.name}`}
                              aria-pressed={isChecked}
                              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg"
                            >
                              {isChecked ? (
                                <CheckSquare className="text-accent h-4 w-4" aria-hidden="true" />
                              ) : (
                                <Square className="text-fg-muted h-4 w-4" aria-hidden="true" />
                              )}
                            </button>
                          </td>
                        ) : null}
                        <td className="px-4 py-3.5 align-top">
                          <div className="flex items-center gap-2.5">
                            <Avatar name={msg.name} size="sm" />
                            <div className="min-w-0">
                              <p className={cn('text-fg', isUnread ? 'font-bold' : 'font-medium')}>
                                {msg.name}
                              </p>
                              <p className="text-fg-muted truncate text-xs">{msg.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="max-w-md px-4 py-3.5 align-top">
                          <p
                            className={cn(
                              'text-fg truncate',
                              isUnread ? 'font-semibold' : 'font-medium'
                            )}
                          >
                            {msg.subject || '(No subject)'}
                          </p>
                          <p className="text-fg-muted mt-0.5 line-clamp-1 text-xs">{msg.message}</p>
                        </td>
                        <td className="px-4 py-3.5 align-top">
                          <Badge variant={isUnread ? 'accent' : 'neutral'}>{msg.status}</Badge>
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
        onMarkRead={(id) => markRead.mutate(id)}
        markingRead={markRead.isPending}
        onDelete={(id) => deleteOne.mutateAsync(id)}
        deleting={deleteOne.isPending}
      />

      {/* Confirm Mark All Read */}
      <ConfirmSheet
        open={confirmMarkAllOpen}
        onClose={() => setConfirmMarkAllOpen(false)}
        onConfirm={handleMarkAllRead}
        loading={markAllRead.isPending}
        variant="primary"
        title="Mark all messages as read?"
        description="Every unread message in your inbox will be marked as read and your unread count will reset to 0."
        confirmLabel="Mark all read"
      />

      {/* Confirm Bulk Delete */}
      <ConfirmSheet
        open={confirmBulkDeleteOpen}
        onClose={() => setConfirmBulkDeleteOpen(false)}
        onConfirm={handleBulkDelete}
        loading={deleteMany.isPending}
        title={`Delete ${selectedIds.length} selected message(s)?`}
        description="Selected messages will be permanently deleted. Related email delivery logs will be preserved."
        confirmLabel="Delete selected"
      />

      {/* Strong Confirmation for Delete All */}
      <BottomSheet
        open={confirmDeleteAllOpen}
        onClose={() => {
          setConfirmDeleteAllOpen(false);
          setDeleteAllConfirmText('');
        }}
        title="Delete all messages?"
        subtitle="Permanent action — cannot be undone"
      >
        <form onSubmit={handleDeleteAll} className="space-y-4">
          <p className="text-fg-muted text-sm leading-relaxed">
            This will permanently erase every contact message from your database. Type{' '}
            <span className="text-danger font-mono font-semibold">DELETE</span> below to confirm.
          </p>
          <Input
            label="Confirmation"
            placeholder="Type DELETE"
            value={deleteAllConfirmText}
            onChange={(e) => setDeleteAllConfirmText(e.target.value)}
            autoComplete="off"
          />
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button
              variant="secondary"
              onClick={() => {
                setConfirmDeleteAllOpen(false);
                setDeleteAllConfirmText('');
              }}
              disabled={deleteAll.isPending}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="danger"
              disabled={deleteAllConfirmText.trim() !== 'DELETE'}
              loading={deleteAll.isPending}
            >
              Delete all messages
            </Button>
          </div>
        </form>
      </BottomSheet>
    </div>
  );
}
