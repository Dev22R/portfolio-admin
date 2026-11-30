import { useQuery } from '@tanstack/react-query';
import { messagesApi } from '../api/messagesApi';

export function useMessagesList(filters) {
  return useQuery({
    queryKey: ['messages', 'list', filters],
    queryFn: () => messagesApi.list(filters),
    placeholderData: (previous) => previous,
  });
}
