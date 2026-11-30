import { describe, it, expect, vi } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MessagesPage } from '@/features/messages/pages/MessagesPage';
import { messagesApi } from '@/features/messages/api/messagesApi';
import { renderWithProviders } from './testUtils';

describe('MessagesPage filters & pagination', () => {
  it('renders plain-text messages, filters by status, and paginates', async () => {
    const user = userEvent.setup();

    const listSpy = vi.spyOn(messagesApi, 'list').mockImplementation(async (params = {}) => {
      if (params.page === 2) {
        return {
          data: [
            {
              id: 'm2',
              name: 'Bob',
              email: 'bob@example.com',
              subject: 'Page 2 Subject',
              message: 'Hello from page 2',
              status: 'read',
              createdAt: '2026-11-30T06:00:00.000Z',
            },
          ],
          pagination: { page: 2, limit: 20, total: 21, totalPages: 2 },
        };
      }

      return {
        data: [
          {
            id: 'm1',
            name: 'Jane Doe',
            email: 'jane@example.com',
            subject: 'Project Inquiry',
            message: '<script>alert(1)</script> Safe plain text',
            status: params.status || 'new',
            createdAt: '2026-11-30T06:00:00.000Z',
          },
        ],
        pagination: { page: 1, limit: 20, total: 21, totalPages: 2 },
      };
    });

    renderWithProviders(<MessagesPage />);

    // Plain-text rendering (script tag shown as text, never executed)
    expect(
      (await screen.findAllByText('<script>alert(1)</script> Safe plain text')).length
    ).toBeGreaterThan(0);

    // Filter by status using desktop select
    const statusSelect = screen.getByLabelText(/status/i);
    await user.selectOptions(statusSelect, 'read');

    await waitFor(() => {
      expect(listSpy).toHaveBeenCalledWith(expect.objectContaining({ status: 'read' }));
    });

    // Paginate to page 2
    await user.click(screen.getByRole('button', { name: /next page/i }));

    expect((await screen.findAllByText('Page 2 Subject')).length).toBeGreaterThan(0);
  });
});
