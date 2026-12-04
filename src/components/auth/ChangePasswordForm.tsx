import { useState, type FormEvent } from 'react';
import { AlertCircle, CheckCircle2, Eye, EyeOff, Loader2, Lock } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/contexts/AuthContext';
import { authService, formatAuthError } from '@/services/authService';

interface ChangePasswordFormProps {
  isForced?: boolean;
  onSuccess?: () => void;
  onCancel?: () => void;
}

function validateNewPassword(pw: string): string | null {
  if (pw.length < 8) return 'New password must be at least 8 characters long.';
  if (!/[A-Z]/.test(pw)) return 'New password must include at least one uppercase letter.';
  if (!/[a-z]/.test(pw)) return 'New password must include at least one lowercase letter.';
  if (!/\d/.test(pw)) return 'New password must include at least one number.';
  if (!/[^A-Za-z0-9]/.test(pw)) {
    return 'New password must include at least one special character (e.g. @, #, !, $).';
  }
  return null;
}

export function ChangePasswordForm({
  isForced = false,
  onSuccess,
  onCancel,
}: ChangePasswordFormProps) {
  const { profile, refreshProfile, signOut } = useAuth();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  if (!profile) return null;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!profile || submitting) return;

    setError(null);
    setSuccess(null);

    if (!currentPassword) {
      setError('Please enter your current password.');
      return;
    }

    const strengthErr = validateNewPassword(newPassword);
    if (strengthErr) {
      setError(strengthErr);
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('New password and confirmation do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await authService.changePasswordWithCurrent({
        userId: profile.id,
        email: profile.email,
        currentPassword,
        newPassword,
      });

      await refreshProfile();
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setSuccess('Password updated successfully. Your session remains active.');
      onSuccess?.();
    } catch (err) {
      if (err instanceof Error && err.message) {
        setError(err.message);
      } else {
        setError(formatAuthError(err));
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCancel() {
    if (onCancel) {
      onCancel();
      return;
    }
    if (isForced) {
      await signOut();
    } else {
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setError(null);
      setSuccess(null);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-900">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
          <span>{success}</span>
        </div>
      )}

      <div>
        <label htmlFor="cp-current" className="mb-1 block text-xs font-medium text-neutral-700">
          Current Password
        </label>
        <div className="relative">
          <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
          <input
            id="cp-current"
            type={showPasswords ? 'text' : 'password'}
            autoComplete="current-password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            placeholder="Enter current password"
            className="h-10 w-full rounded-xl border border-neutral-200 pl-10 pr-10 text-sm focus:border-forest-600 focus:outline-none focus:ring-2 focus:ring-forest-600/15"
            required
          />
          <button
            type="button"
            onClick={() => setShowPasswords((v) => !v)}
            aria-label={showPasswords ? 'Hide passwords' : 'Show passwords'}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-700"
          >
            {showPasswords ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
      </div>

      <div>
        <label htmlFor="cp-new" className="mb-1 block text-xs font-medium text-neutral-700">
          New Password
        </label>
        <input
          id="cp-new"
          type={showPasswords ? 'text' : 'password'}
          autoComplete="new-password"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          placeholder="Min 8 chars, upper, lower, number, symbol"
          className="h-10 w-full rounded-xl border border-neutral-200 px-3.5 text-sm focus:border-forest-600 focus:outline-none focus:ring-2 focus:ring-forest-600/15"
          required
        />
      </div>

      <div>
        <label htmlFor="cp-confirm" className="mb-1 block text-xs font-medium text-neutral-700">
          Confirm New Password
        </label>
        <input
          id="cp-confirm"
          type={showPasswords ? 'text' : 'password'}
          autoComplete="new-password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          placeholder="Re-enter new password"
          className="h-10 w-full rounded-xl border border-neutral-200 px-3.5 text-sm focus:border-forest-600 focus:outline-none focus:ring-2 focus:ring-forest-600/15"
          required
        />
      </div>

      <div className="flex items-center justify-end gap-2.5 pt-2">
        <Button type="button" variant="outline" onClick={() => void handleCancel()} disabled={submitting}>
          {isForced ? 'Sign Out' : 'Cancel'}
        </Button>
        <Button type="submit" variant="primary" disabled={submitting}>
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Updating…
            </>
          ) : (
            'Update Password'
          )}
        </Button>
      </div>
    </form>
  );
}
