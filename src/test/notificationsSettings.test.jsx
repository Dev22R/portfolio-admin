import { describe, it, expect, vi } from 'vitest';
import { screen } from '@testing-library/react';
import { SettingsPage } from '@/features/settings/pages/SettingsPage';
import * as useAuthModule from '@/features/auth/hooks/useAuth';
import * as firebaseLib from '@/lib/firebase';
import { notificationsApi } from '@/features/notifications/api/notificationsApi';
import { renderWithProviders } from './testUtils';

describe('SettingsPage notification permission states', () => {
  function mockBase() {
    vi.spyOn(useAuthModule, 'useAuth').mockReturnValue({
      admin: { id: '1', email: 'admin@example.com' },
      logout: vi.fn(),
    });
    vi.spyOn(notificationsApi, 'devices').mockResolvedValue({
      enabled: false,
      devices: [],
    });
  }

  it('shows blocked state instructions when permission is denied', async () => {
    mockBase();
    vi.spyOn(firebaseLib, 'getPushCapability').mockResolvedValue({
      supported: true,
      reason: null,
      permission: 'denied',
      iosNeedsInstall: false,
    });

    renderWithProviders(<SettingsPage />);

    expect(
      await screen.findByText(/notifications are blocked in your browser/i)
    ).toBeInTheDocument();
  });

  it('shows Enable button when permission is default and supported', async () => {
    mockBase();
    vi.spyOn(firebaseLib, 'getPushCapability').mockResolvedValue({
      supported: true,
      reason: null,
      permission: 'default',
      iosNeedsInstall: false,
    });

    renderWithProviders(<SettingsPage />);

    expect(
      await screen.findByRole('button', { name: /enable on this device/i })
    ).toBeInTheDocument();
  });

  it('shows Allowed badge when permission is granted', async () => {
    mockBase();
    vi.spyOn(firebaseLib, 'getPushCapability').mockResolvedValue({
      supported: true,
      reason: null,
      permission: 'granted',
      iosNeedsInstall: false,
    });

    renderWithProviders(<SettingsPage />);

    expect(await screen.findByText('Allowed')).toBeInTheDocument();
  });
});
