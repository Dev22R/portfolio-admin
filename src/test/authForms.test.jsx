import { describe, it, expect, vi } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { LoginPage } from '@/features/auth/pages/LoginPage';
import { ForgotPasswordPage } from '@/features/auth/pages/ForgotPasswordPage';
import * as useAuthModule from '@/features/auth/hooks/useAuth';
import { authApi } from '@/features/auth/api/authApi';
import { ApiError } from '@/lib/apiClient';
import { renderWithProviders } from './testUtils';

describe('LoginPage & ForgotPasswordPage', () => {
  it('toggles password visibility and displays generic Invalid credentials on 401', async () => {
    const user = userEvent.setup();
    const loginMock = vi.fn().mockRejectedValue(new ApiError('Bad creds', { status: 401 }));

    vi.spyOn(useAuthModule, 'useAuth').mockReturnValue({
      isAuthenticated: false,
      login: loginMock,
    });

    renderWithProviders(<LoginPage />, { route: '/login' });

    const emailInput = screen.getByLabelText(/email/i);
    const pwdInput = screen.getByLabelText(/^password$/i);

    expect(pwdInput).toHaveAttribute('type', 'password');
    await user.click(screen.getByRole('button', { name: /show password/i }));
    expect(pwdInput).toHaveAttribute('type', 'text');

    await user.type(emailInput, 'admin@example.com');
    await user.type(pwdInput, 'wrongpassword123');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByText('Invalid credentials')).toBeInTheDocument();
  });

  it('walks through 2-step ForgotPasswordPage with 6-digit OTP and 12-char password rule', async () => {
    const user = userEvent.setup();
    vi.spyOn(authApi, 'forgotPassword').mockResolvedValue({ message: 'Sent' });
    vi.spyOn(authApi, 'resetPassword').mockRejectedValue(
      new ApiError('Invalid or expired code.', { status: 400 })
    );

    renderWithProviders(<ForgotPasswordPage />, { route: '/forgot-password' });

    await user.type(screen.getByLabelText(/admin email/i), 'admin@example.com');
    await user.click(screen.getByRole('button', { name: /send 6-digit code/i }));

    expect(await screen.findByText(/enter verification code/i)).toBeInTheDocument();
    expect(screen.getByText(/resend in 60s/i)).toBeInTheDocument();

    // Fill 6 digits
    for (let i = 1; i <= 6; i += 1) {
      await user.type(screen.getByLabelText(`Digit ${i}`), String(i));
    }

    const newPwd = screen.getByLabelText(/^new password$/i);
    await user.type(newPwd, 'StrongPass123!');
    expect(screen.getByText(/minimum 12 characters \(14\/12\)/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /reset password/i }));

    await waitFor(() => {
      expect(screen.getByText('Invalid or expired code.')).toBeInTheDocument();
    });
  });
});
