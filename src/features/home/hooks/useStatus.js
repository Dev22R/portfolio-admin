import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { statusApi } from '../api/statusApi';
import { useToast } from '@/components/ui/Toast';

export const STATUS_QUERY_KEY = ['status'];

export function useSiteStatus() {
  return useQuery({
    queryKey: STATUS_QUERY_KEY,
    queryFn: () => statusApi.getStatus(),
    retry: (failureCount, error) => {
      if (error?.status === 404) return false;
      return failureCount < 1;
    },
  });
}

/**
 * Optimistic toggle for open-to-work flag with automatic rollback on error.
 */
export function useToggleOpenToWork() {
  const qc = useQueryClient();
  const { showToast } = useToast();

  return useMutation({
    mutationFn: (openToWork) => statusApi.toggleOpenToWork({ openToWork }),
    onMutate: async (nextOpenToWork) => {
      await qc.cancelQueries({ queryKey: STATUS_QUERY_KEY });
      const previous = qc.getQueryData(STATUS_QUERY_KEY);
      qc.setQueryData(STATUS_QUERY_KEY, (old) => ({
        ...(old || {}),
        openToWork: nextOpenToWork,
      }));
      return { previous };
    },
    onError: (err, _vars, context) => {
      if (context?.previous !== undefined) {
        qc.setQueryData(STATUS_QUERY_KEY, context.previous);
      }
      showToast({
        title: 'Failed to update status',
        description: err?.message || 'Reverted open-to-work toggle.',
        variant: 'error',
      });
    },
    onSuccess: (updated) => {
      if (updated) {
        qc.setQueryData(STATUS_QUERY_KEY, updated);
      }
    },
  });
}

export function useUpdateStatusDetails() {
  const qc = useQueryClient();
  const { showToast } = useToast();

  return useMutation({
    mutationFn: (payload) => statusApi.updateDetails(payload),
    onSuccess: (updated) => {
      if (updated) {
        qc.setQueryData(STATUS_QUERY_KEY, updated);
      }
      showToast({
        title: 'Portfolio status updated',
        variant: 'success',
      });
    },
    onError: (err) => {
      showToast({
        title: 'Could not save status details',
        description: err?.message || 'Check your inputs and try again.',
        variant: 'error',
      });
    },
  });
}
