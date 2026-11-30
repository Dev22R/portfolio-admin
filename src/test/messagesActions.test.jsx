import { describe, it, expect, vi } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MessagesPage } from '@/features/messages/pages/MessagesPage';
import { messagesApi } from '@/features/messages/api/messagesApi';
import { renderWithProviders } from './testUtils';

describe('MessagesPage read & delete actions', () => {
  const sampleMessages = [
    {
      id: '674a1f9c8b2e4d0012ab34c1',
      name: 'Alice',
      email: 'alice@example.com',
      subject: 'Hello Alice',
      message: 'First message body',
      status: 'new',
      createdAt: '2026-11-30T06:00:00.000Z',
    },
    {
      id: '674a1f9c8b2e4d0012ab34c2',
      name: 'Bob',
      email: 'bob@example.com',
      subject: 'Hello Bob',
      message: 'Second message body',
      status: 'new',
      createdAt: '2026-11-30T05:00:00.000Z',
    },
  ];

  it('marks a new message as read immediately when opened', async () => {
    const user = userEvent.setup();
    vi.spyOn(messagesApi, 'list').mockResolvedValue({
      data: sampleMessages,
      pagination: { page: 1, limit: 20, total: 2, totalPages: 1 },
      meta: { unreadCount: 2 },
    });
    const markReadSpy = vi.spyOn(messagesApi, 'markRead').mockResolvedValue({
      success: true,
      data: { id: '674a1f9c8b2e4d0012ab34c1', status: 'read' },
    });

    renderWithProviders(<MessagesPage />);

    const aliceButtons = await screen.findAllByText('Hello Alice');
    await user.click(aliceButtons[0]);

    await waitFor(() => {
      expect(markReadSpy).toHaveBeenCalledWith('674a1f9c8b2e4d0012ab34c1');
    });
  });

  it('supports bulk selection and markManyRead', async () => {
    const user = userEvent.setup();
    vi.spyOn(messagesApi, 'list').mockResolvedValue({
      data: sampleMessages,
      pagination: { page: 1, limit: 20, total: 2, totalPages: 1 },
      meta: { unreadCount: 2 },
    });
    const markManySpy = vi.spyOn(messagesApi, 'markManyRead').mockResolvedValue({
      success: true,
      data: { requested: 2, matched: 2, modified: 2, alreadyRead: 0, notFound: [], unreadCount: 0 },
    });

    renderWithProviders(<MessagesPage />);
    await screen.findAllByText('Hello Alice');

    await user.click(screen.getByRole('button', { name: /^select$/i }));
    await user.click(screen.getByRole('button', { name: /select all \(page\)/i }));
    expect(screen.getByText('2 selected')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /^mark read$/i }));
    await waitFor(() => {
      expect(markManySpy).toHaveBeenCalledWith([
        '674a1f9c8b2e4d0012ab34c1',
        '674a1f9c8b2e4d0012ab34c2',
      ]);
    });
  });

  it('requires typing DELETE before enabling deleteAll', async () => {
    const user = userEvent.setup();
    vi.spyOn(messagesApi, 'list').mockResolvedValue({
      data: sampleMessages,
      pagination: { page: 1, limit: 20, total: 2, totalPages: 1 },
      meta: { unreadCount: 2 },
    });
    const deleteAllSpy = vi.spyOn(messagesApi, 'deleteAll').mockResolvedValue({
      success: true,
      data: { deleted: 2, unreadCount: 0 },
    });

    renderWithProviders(<MessagesPage />);
    await screen.findAllByText('Hello Alice');

    await user.click(screen.getByRole('button', { name: /delete all messages/i }));
    const dialog = screen.getByRole('dialog');
    const confirmBtn = within(dialog).getByRole('button', { name: /delete all messages/i });
    expect(confirmBtn).toBeDisabled();

    await user.type(within(dialog).getByLabelText(/confirmation/i), 'DELETE');
    expect(confirmBtn).toBeEnabled();

    await user.click(confirmBtn);
    await waitFor(() => {
      expect(deleteAllSpy).toHaveBeenCalledTimes(1);
    });
  });
});
