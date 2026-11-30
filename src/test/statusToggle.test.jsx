import { describe, it, expect, vi } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StatusCard } from '@/features/home/components/StatusCard';
import { statusApi } from '@/features/home/api/statusApi';
import { renderWithProviders } from './testUtils';

describe('StatusCard optimistic toggle', () => {
  it('optimistically updates openToWork and rolls back on error', async () => {
    const user = userEvent.setup();

    vi.spyOn(statusApi, 'getStatus').mockResolvedValue({
      currentCompany: 'Acore IT Hub',
      currentRole: 'Backend Engineer',
      openToWork: true,
      openToWorkText: 'Open to work',
    });

    let rejectToggle;
    vi.spyOn(statusApi, 'toggleOpenToWork').mockImplementation(
      () =>
        new Promise((_resolve, reject) => {
          rejectToggle = reject;
        })
    );

    renderWithProviders(<StatusCard />);

    const toggle = await screen.findByRole('switch', { name: /open to work banner/i });
    expect(toggle).toHaveAttribute('aria-checked', 'true');

    await user.click(toggle);

    // Optimistically flipped to false immediately
    await waitFor(() => {
      expect(toggle).toHaveAttribute('aria-checked', 'false');
    });

    // Reject API call -> rolls back to true
    rejectToggle(new Error('Network failed'));

    await waitFor(() => {
      expect(toggle).toHaveAttribute('aria-checked', 'true');
    });
    expect(await screen.findByText(/failed to update status/i)).toBeInTheDocument();
  });
});
