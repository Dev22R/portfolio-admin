import { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router';
import { Eye, EyeOff, Lock, Mail, AlertCircle } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Logo } from '@/components/Logo';

/**
 * Admin login screen with show/hide password, lockout feedback, and return-path redirect.
 */
export function LoginPage() {
  const { isAuthenticated, login } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const redirectTo = searchParams.get('redirect') || '/';

  if (isAuthenticated) {
    return <Navigate to={redirectTo} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setErrorMsg('Please enter both your email and password.');
      return;
    }

    setSubmitting(true);
    try {
      await login({ email: trimmedEmail, password });
      navigate(redirectTo, { replace: true });
    } catch (err) {
      const retryAfter = err?.details?.retryAfterSeconds || err?.details?.retryAfter;
      if (err?.status === 429 || err?.code === 'RATE_LIMITED' || err?.code === 'ACCOUNT_LOCKED') {
        if (retryAfter) {
          const mins = Math.max(1, Math.ceil(Number(retryAfter) / 60));
          setErrorMsg(`Too many attempts. Try again in about ${mins} minute(s).`);
        } else {
          setErrorMsg(err?.message || 'Too many attempts. Please wait 15 minutes and try again.');
        }
      } else if (err?.status === 401 || err?.status === 400) {
        setErrorMsg('Invalid credentials');
      } else {
        setErrorMsg(err?.message || 'Unable to sign in right now.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col items-center text-center">
        <Logo size="lg" variant="mark" className="mb-3" />
        <h1 className="text-fg text-lg font-bold tracking-tight">
          Devendra Mukati Portfolio Admin
        </h1>
        <p className="text-fg-muted mt-0.5 text-xs">
          Sign in to manage your portfolio, messages, and analytics
        </p>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <div>
            <CardTitle className="text-lg">Sign in</CardTitle>
            <CardDescription>Use your administrator credentials</CardDescription>
          </div>
        </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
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
            label="Email"
            type="email"
            name="email"
            autoComplete="email"
            placeholder="admin@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            leftIcon={<Mail className="h-4 w-4" />}
            required
          />

          <Input
            label="Password"
            type={showPassword ? 'text' : 'password'}
            name="password"
            autoComplete="current-password"
            placeholder="Enter your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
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

          <div className="flex items-center justify-end">
            <Link
              to="/forgot-password"
              className="text-accent text-xs font-medium hover:underline"
            >
              Forgot password?
            </Link>
          </div>

          <Button type="submit" fullWidth loading={submitting}>
            Sign in
          </Button>
        </form>
      </CardContent>
    </Card>
    </div>
  );
}
