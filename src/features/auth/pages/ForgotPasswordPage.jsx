import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { ArrowLeft, CheckCircle2, Eye, EyeOff, Lock, Mail, AlertCircle } from 'lucide-react';
import { authApi } from '../api/authApi';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';
import { cn } from '@/lib/utils';

const OTP_LENGTH = 6;

/**
 * 2-step Forgot Password flow:
 * Step 1: Request 6-digit OTP
 * Step 2: Enter 6-digit OTP (auto-focus + paste) + new password (min 12 chars live check)
 */
export function ForgotPasswordPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [step, setStep] = useState(1);
  const [email, setEmail] = useState('');
  const [otpDigits, setOtpDigits] = useState(Array(OTP_LENGTH).fill(''));
  const [newPassword, setNewPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const inputRefs = useRef([]);

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const timer = setInterval(() => {
      setCooldown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  const handleRequestOtp = async (e) => {
    e?.preventDefault();
    setErrorMsg('');
    const trimmed = email.trim();
    if (!trimmed) {
      setErrorMsg('Please enter your admin email.');
      return;
    }

    setLoading(true);
    try {
      await authApi.forgotPassword({ email: trimmed });
      setStep(2);
      setCooldown(60);
      showToast({
        title: 'Verification code sent',
        description: 'If this email is registered, a 6-digit OTP has been sent.',
        variant: 'info',
      });
    } catch (err) {
      setErrorMsg(err?.message || 'Unable to send verification code.');
    } finally {
      setLoading(false);
    }
  };

  const handleOtpChange = (index, rawValue) => {
    const digits = rawValue.replace(/\D/g, '');
    if (!digits) {
      const next = [...otpDigits];
      next[index] = '';
      setOtpDigits(next);
      return;
    }

    if (digits.length > 1) {
      const next = [...otpDigits];
      for (let i = 0; i < OTP_LENGTH; i += 1) {
        if (index + i < OTP_LENGTH && digits[i]) {
          next[index + i] = digits[i];
        }
      }
      setOtpDigits(next);
      const focusIdx = Math.min(OTP_LENGTH - 1, index + digits.length);
      inputRefs.current[focusIdx]?.focus();
      return;
    }

    const next = [...otpDigits];
    next[index] = digits[0];
    setOtpDigits(next);
    if (index < OTP_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !otpDigits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleOtpPaste = (e) => {
    const pasted = e.clipboardData?.getData('text')?.replace(/\D/g, '') || '';
    if (!pasted) return;
    e.preventDefault();
    const next = Array(OTP_LENGTH).fill('');
    for (let i = 0; i < OTP_LENGTH; i += 1) {
      next[i] = pasted[i] || '';
    }
    setOtpDigits(next);
    const focusIdx = Math.min(OTP_LENGTH - 1, pasted.length - 1);
    if (focusIdx >= 0) inputRefs.current[focusIdx]?.focus();
  };

  const otpCode = otpDigits.join('');
  const passwordValidLength = newPassword.length >= 12;

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (otpCode.length !== OTP_LENGTH) {
      setErrorMsg('Enter the 6-digit verification code.');
      return;
    }
    if (!passwordValidLength) {
      setErrorMsg('Password must be at least 12 characters long.');
      return;
    }

    setLoading(true);
    try {
      await authApi.resetPassword({
        email: email.trim(),
        otp: otpCode,
        newPassword,
      });
      showToast({
        title: 'Password updated',
        description: 'You can now sign in with your new password.',
        variant: 'success',
      });
      navigate('/login', { replace: true });
    } catch (err) {
      if (err?.status === 400 || err?.status === 401) {
        setErrorMsg('Invalid or expired code.');
      } else {
        setErrorMsg(err?.message || 'Unable to reset password.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle className="text-xl">
            {step === 1 ? 'Reset password' : 'Enter verification code'}
          </CardTitle>
          <CardDescription>
            {step === 1
              ? 'We will send a 6-digit OTP to your registered admin email.'
              : `Enter the 6-digit code sent to ${email}`}
          </CardDescription>
        </div>
      </CardHeader>

      <CardContent>
        {step === 1 ? (
          <form onSubmit={handleRequestOtp} className="space-y-4" noValidate>
            {errorMsg ? (
              <div
                role="alert"
                className="bg-danger/10 border-danger/30 text-danger flex items-start gap-2.5 rounded-xl border p-3 text-xs font-medium"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{errorMsg}</span>
              </div>
            ) : null}

            <Input
              label="Admin email"
              type="email"
              name="email"
              autoComplete="email"
              placeholder="admin@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              leftIcon={<Mail className="h-4 w-4" />}
              required
            />

            <Button type="submit" fullWidth loading={loading}>
              Send 6-digit code
            </Button>

            <div className="pt-1 text-center">
              <Link
                to="/login"
                className="text-fg-muted hover:text-fg inline-flex items-center gap-1.5 text-xs font-medium"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                Back to sign in
              </Link>
            </div>
          </form>
        ) : (
          <form onSubmit={handleResetPassword} className="space-y-4" noValidate>
            {errorMsg ? (
              <div
                role="alert"
                className="bg-danger/10 border-danger/30 text-danger flex items-start gap-2.5 rounded-xl border p-3 text-xs font-medium"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{errorMsg}</span>
              </div>
            ) : null}

            <div className="space-y-1.5">
              <label className="text-fg block text-sm font-medium">6-digit code</label>
              <div className="grid grid-cols-6 gap-2" onPaste={handleOtpPaste}>
                {otpDigits.map((digit, idx) => (
                  <input
                    key={idx}
                    ref={(el) => {
                      inputRefs.current[idx] = el;
                    }}
                    type="text"
                    inputMode="numeric"
                    autoComplete={idx === 0 ? 'one-time-code' : 'off'}
                    maxLength={1}
                    aria-label={`Digit ${idx + 1}`}
                    value={digit}
                    onChange={(e) => handleOtpChange(idx, e.target.value)}
                    onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                    className={cn(
                      'bg-surface text-fg border-border h-12 w-full rounded-xl border text-center font-mono text-lg font-semibold',
                      'focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/25'
                    )}
                  />
                ))}
              </div>
            </div>

            <Input
              label="New password"
              type={showPassword ? 'text' : 'password'}
              name="newPassword"
              autoComplete="new-password"
              placeholder="Minimum 12 characters"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              leftIcon={<Lock className="h-4 w-4" />}
              rightSlot={
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="text-fg-muted hover:text-fg flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              }
              required
            />

            <div className="flex items-center gap-2 text-xs">
              <CheckCircle2
                className={cn(
                  'h-4 w-4 shrink-0',
                  passwordValidLength ? 'text-success' : 'text-fg-muted/50'
                )}
                aria-hidden="true"
              />
              <span className={passwordValidLength ? 'text-success font-medium' : 'text-fg-muted'}>
                Minimum 12 characters ({newPassword.length}/12)
              </span>
            </div>

            <Button type="submit" fullWidth loading={loading}>
              Reset password
            </Button>

            <div className="flex items-center justify-between pt-1 text-xs">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="text-fg-muted hover:text-fg cursor-pointer font-medium"
              >
                Change email
              </button>
              <button
                type="button"
                disabled={cooldown > 0 || loading}
                onClick={() => handleRequestOtp()}
                className="text-accent disabled:text-fg-muted cursor-pointer font-medium hover:underline disabled:cursor-not-allowed disabled:no-underline"
              >
                {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend code'}
              </button>
            </div>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
