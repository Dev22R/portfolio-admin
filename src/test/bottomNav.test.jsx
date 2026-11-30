import { describe, it, expect } from 'vitest';
import { screen } from '@testing-library/react';
import { BottomNav } from '@/app/layouts/BottomNav';
import { renderWithProviders } from './testUtils';

describe('BottomNav', () => {
  it('renders exactly 5 navigation items and highlights the active route', () => {
    renderWithProviders(<BottomNav unreadCount={4} />, { route: '/messages' });

    const nav = screen.getByRole('navigation', { name: /primary mobile navigation/i });
    const buttons = nav.querySelectorAll('button');
    expect(buttons).toHaveLength(5);

    expect(screen.getByText('Home')).toBeInTheDocument();
    expect(screen.getByText('Messages')).toBeInTheDocument();
    expect(screen.getByText('Analytics')).toBeInTheDocument();
    expect(screen.getByText('Emails')).toBeInTheDocument();
    expect(screen.getByText('Settings')).toBeInTheDocument();

    const messagesBtn = screen.getByRole('button', { name: /messages/i });
    expect(messagesBtn).toHaveAttribute('aria-current', 'page');

    expect(screen.getByLabelText('4 unread messages')).toBeInTheDocument();
  });
});
