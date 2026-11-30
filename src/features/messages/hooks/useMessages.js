import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { messagesApi } from '../api/messagesApi';
import { useToast } from '@/components/ui/Toast';

let lastLocalMessageActionAt = 0;

export function recordLocalMessageAction() {
  lastLocalMessageActionAt = Date.now();
}

export function isRecentLocalMessageAction(windowMs = 5000) {
  return Date.now() - lastLocalMessageActionAt < windowMs;
}

export function extractUnreadCount(res) {
  if (!res) return 0;
  if (typeof res.meta?.unreadCount === 'number') return res.meta.unreadCount;
  if (typeof res.pagination?.total === 'number') return res.pagination.total;
  return 0;
}

function setUnreadCountInCache(qc, nextCount) {
  qc.setQueryData(['messages', 'unread-count'], (old) => ({
    ...(old || {}),
    meta: { ...(old?.meta || {}), unreadCount: Math.max(0, nextCount) },
    pagination: { ...(old?.pagination || {}), total: Math.max(0, nextCount) },
  }));
}

export function useMessagesList(filters) {
  return useQuery({
    queryKey: ['messages', 'list', filters],
    queryFn: () => messagesApi.list(filters),
    placeholderData: (previous) => previous,
  });
}

/**
 * Mark a single message as read with optimistic list + unreadCount update and rollback.
 */
export function useMarkMessageRead() {
  const qc = useQueryClient();
  const { showToast } = useToast();

  return useMutation({
    mutationFn: (id) => {
      recordLocalMessageAction();
      return messagesApi.markRead(id);
    },
    onMutate: async (id) => {
      await qc.cancelQueries({ queryKey: ['messages'] });
      const prevLists = qc.getQueriesData({ queryKey: ['messages', 'list'] });
      const prevPreview = qc.getQueryData(['messages', 'preview']);
      const prevUnread = qc.getQueryData(['messages', 'unread-count']);

      let decremented = false;
      const markInList = (old) => {
        if (!old?.data) return old;
        return {
          ...old,
          data: old.data.map((m) => {
            if (m.id === id && m.status !== 'read') {
              decremented = true;
              return { ...m, status: 'read' };
            }
            return m;
          }),
        };
      };

      qc.setQueriesData({ queryKey: ['messages', 'list'] }, markInList);
      qc.setQueryData(['messages', 'preview'], markInList);

      if (decremented) {
        const current = extractUnreadCount(prevUnread);
        setUnreadCountInCache(qc, Math.max(0, current - 1));
      }

      return { prevLists, prevPreview, prevUnread };
    },
    onError: (err, id, ctx) => {
      if (ctx?.prevLists) {
        for (const [key, data] of ctx.prevLists) {
          qc.setQueryData(key, data);
        }
      }
      if (ctx?.prevPreview !== undefined) {
        qc.setQueryData(['messages', 'preview'], ctx.prevPreview);
      }
      if (ctx?.prevUnread !== undefined) {
        qc.setQueryData(['messages', 'unread-count'], ctx.prevUnread);
      }
      showToast({
        title: 'Could not mark message as read',
        description: err?.message || 'Please try again.',
        variant: 'error',
        actionLabel: 'Retry',
        onAction: () => messagesApi.markRead(id).then(() => qc.invalidateQueries({ queryKey: ['messages'] })),
      });
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: ['messages'] });
    },
  });
}

export function useMarkManyRead() {
  const qc = useQueryClient();
  const { showToast } = useToast();

  return useMutation({
    mutationFn: (ids) => {
      recordLocalMessageAction();
      return messagesApi.markManyRead(ids);
    },
    onSuccess: (res) => {
      const data = res?.data ?? res;
      if (typeof data?.unreadCount === 'number') {
        setUnreadCountInCache(qc, data.unreadCount);
      }
      qc.invalidateQueries({ queryKey: ['messages'] });
      if (Array.isArray(data?.notFound) && data.notFound.length > 0) {
        showToast({
          title: `Updated ${data.modified ?? 0} message(s)`,
          description: `${data.notFound.length} message(s) were already removed.`,
          variant: 'info',
        });
      } else {
        showToast({
          title: `${data?.modified ?? 0} message(s) marked as read`,
          variant: 'success',
        });
      }
    },
    onError: (err) => {
      showToast({
        title: 'Failed to mark messages as read',
        description: err?.message || 'Please try again.',
        variant: 'error',
      });
    },
  });
}

export function useMarkAllRead() {
  const qc = useQueryClient();
  const { showToast } = useToast();

  return useMutation({
    mutationFn: () => {
      recordLocalMessageAction();
      return messagesApi.markAllRead();
    },
    onSuccess: (res) => {
      const data = res?.data ?? res;
      setUnreadCountInCache(qc, data?.unreadCount ?? 0);
      qc.invalidateQueries({ queryKey: ['messages'] });
      showToast({
        title:
          data?.modified > 0
            ? `Marked ${data.modified} message(s) as read`
            : 'All messages are already read',
        variant: 'success',
      });
    },
    onError: (err) => {
      showToast({
        title: 'Failed to mark all as read',
        description: err?.message || 'Please try again.',
        variant: 'error',
      });
    },
  });
}

export function useDeleteMessage() {
  const qc = useQueryClient();
  const { showToast } = useToast();

  return useMutation({
    mutationFn: (id) => {
      recordLocalMessageAction();
      return messagesApi.deleteOne(id);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['messages'] });
      showToast({ title: 'Message deleted', variant: 'success' });
    },
    onError: (err) => {
      showToast({
        title: 'Could not delete message',
        description: err?.message || 'Please try again.',
        variant: 'error',
      });
    },
  });
}

export function useDeleteManyMessages() {
  const qc = useQueryClient();
  const { showToast } = useToast();

  return useMutation({
    mutationFn: (ids) => {
      recordLocalMessageAction();
      return messagesApi.deleteMany(ids);
    },
    onSuccess: (res) => {
      const data = res?.data ?? res;
      if (typeof data?.unreadCount === 'number') {
        setUnreadCountInCache(qc, data.unreadCount);
      }
      qc.invalidateQueries({ queryKey: ['messages'] });
      if (Array.isArray(data?.notFound) && data.notFound.length > 0) {
        showToast({
          title: `Deleted ${data.deleted ?? 0} message(s)`,
          description: `${data.notFound.length} message(s) were already removed.`,
          variant: 'info',
        });
      } else {
        showToast({
          title: `Deleted ${data?.deleted ?? 0} message(s)`,
          variant: 'success',
        });
      }
    },
    onError: (err) => {
      showToast({
        title: 'Could not delete selected messages',
        description: err?.message || 'Please try again.',
        variant: 'error',
      });
    },
  });
}

export function useDeleteAllMessages() {
  const qc = useQueryClient();
  const { showToast } = useToast();

  return useMutation({
    mutationFn: () => {
      recordLocalMessageAction();
      return messagesApi.deleteAll();
    },
    onSuccess: (res) => {
      const data = res?.data ?? res;
      setUnreadCountInCache(qc, data?.unreadCount ?? 0);
      qc.invalidateQueries({ queryKey: ['messages'] });
      showToast({
        title: `Deleted ${data?.deleted ?? 0} message(s)`,
        variant: 'success',
      });
    },
    onError: (err) => {
      showToast({
        title: 'Could not delete all messages',
        description: err?.message || 'Please try again.',
        variant: 'error',
      });
    },
  });
}
