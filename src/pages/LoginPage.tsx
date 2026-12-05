import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, Eye, EyeOff, Loader2, Lock, Mail } from 'lucide-react';
import { AuthLayout } from '@/components/auth/AuthLayout';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/contexts/AuthContext';
import { cn } from '@/lib/utils';
import {
  authService,
  formatAuthError,
  getDashboardPathForRole,
} from '@/services/authService';
import type { UserRole } from '@/types/domain';

const ROLE_TABS: Array<{ role: UserRole; label: string; helper: string }> = [
  { role: 'student', label: 'Student', helper: 'Sign in with your MEI student email.' },
  { role: 'staff', label: 'Cleaning Staff', helper: 'Authorized campus cleaning personnel.' },
  { role: 'admin', label: 'Admin', helper: 'Campus administration & verification console.' },
];

export function LoginPage() {
  const {
    user,
    profile,
    loading: authLoading,
    sessionExpired,
    profileError,
    clearSessionExpired,
  } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const state = location.state as { from?: string; sessionExpired?: boolean } | null;

  const [selectedPortal, setSelectedPortal] = useState<UserRole>('student');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberSession, setRememberSession] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!authLoading && user && profile) {
    const mustChange =
      Boolean(profile.mustChangePassword) || user.user_metadata?.must_change_password === true;
    return (
      <Navigate
        to={mustChange ? '/change-password' : getDashboardPathForRole(profile.role)}
        replace
      />
    );
  }

  const activeTab = ROLE_TABS.find((t) => t.role === selectedPortal) ?? ROLE_TABS[0];

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (submitting) return;

    setError(null);
    clearSessionExpired();

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }

    if (!password) {
      setError('Please enter your password.');
      return;
    }

    setSubmitting(true);
    try {
      const { user: signedInUser, profile: trustedProfile } = await authService.signIn(
        trimmedEmail,
        password,
      );

      const mustChange =
        Boolean(trustedProfile.mustChangePassword) ||
        signedInUser.user_metadata?.must_change_password === true;

      if (mustChange) {
        navigate('/change-password', { replace: true });
        return;
      }

      // Redirect immediately to the role's dashboard based on trusted DB role
      if (trustedProfile.role !== selectedPortal) {
        const targetPath = getDashboardPathForRole(trustedProfile.role);
        navigate(targetPath, { replace: true });
        return;
      }

      const destination =
        state?.from && state.from.startsWith(`/${trustedProfile.role}`)
          ? state.from
          : getDashboardPathForRole(trustedProfile.role);

      navigate(destination, { replace: true });
    } catch (err) {
      if (
        err instanceof Error &&
        (err.message.includes('Profile provisioning failed') ||
          err.message.includes('deactivated'))
      ) {
        setError(err.message);
      } else {
        setError(formatAuthError(err));
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout
      title="Sign in to MEI EcoTrack"
      subtitle={activeTab.helper}
      footer={
        <div className="flex flex-col gap-2 text-center text-xs text-neutral-600">
          <p>
            New MEI student?{' '}
            <Link to="/register" className="font-semibold text-forest-700 hover:underline">
              Create student account
            </Link>
          </p>
          <p className="text-[11px] text-neutral-400">
            Staff and Admin accounts are provisioned exclusively by campus administration.
          </p>
        </div>
      }
    >
      {/* Role Selector */}
      <div className="mb-5 grid grid-cols-3 gap-1.5 rounded-xl bg-surface-subtle p-1">
        {ROLE_TABS.map((tab) => {
          const active = selectedPortal === tab.role;
          return (
            <button
              key={tab.role}
              type="button"
              onClick={() => {
                setSelectedPortal(tab.role);
                setError(null);
              }}
              className={cn(
                'rounded-lg px-2.5 py-2 text-xs font-medium transition-all',
                active
                  ? 'bg-white text-neutral-900 shadow-soft'
                  : 'text-neutral-600 hover:text-neutral-900',
              )}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {(sessionExpired || state?.sessionExpired) && (
        <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
          Your session expired. Please sign in again to continue.
        </div>
      )}

      {(error || profileError) && (
        <div
          role="alert"
          className="mb-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error ?? profileError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div>
          <label htmlFor="login-email" className="mb-1.5 block text-xs font-medium text-neutral-700">
            Email Address
          </label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@mahendra.info"
              className="h-11 w-full rounded-xl border border-neutral-200 bg-white pl-10 pr-3.5 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-forest-600 focus:outline-none focus:ring-2 focus:ring-forest-600/15"
              required
            />
          </div>
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label htmlFor="login-password" className="block text-xs font-medium text-neutral-700">
              Password
            </label>
            <Link
              to="/forgot-password"
              className="text-xs font-medium text-forest-700 hover:underline"
            >
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="h-11 w-full rounded-xl border border-neutral-200 bg-white pl-10 pr-10 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-forest-600 focus:outline-none focus:ring-2 focus:ring-forest-600/15"
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-700"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <label className="flex items-center gap-2 text-xs text-neutral-600">
          <input
            type="checkbox"
            checked={rememberSession}
            onChange={(e) => setRememberSession(e.target.checked)}
            className="h-4 w-4 rounded border-neutral-300 text-forest-700 focus:ring-forest-600"
          />
          Keep me signed in on this device
        </label>

        <Button type="submit" size="lg" className="w-full" disabled={submitting}>
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Signing in…
            </>
          ) : (
            `Sign In as ${activeTab.label}`
          )}
        </Button>
      </form>
    </AuthLayout>
  );
}
