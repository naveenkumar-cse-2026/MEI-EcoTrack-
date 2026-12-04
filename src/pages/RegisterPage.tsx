import { useState, type FormEvent } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Eye, EyeOff, Loader2 } from 'lucide-react';
import { AuthLayout } from '@/components/auth/AuthLayout';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/contexts/AuthContext';
import {
  authService,
  formatAuthError,
  getDashboardPathForRole,
} from '@/services/authService';

const YEAR_OPTIONS = ['1st Year', '2nd Year', '3rd Year', '4th Year', 'PG / Research'] as const;

export function RegisterPage() {
  const { user, profile, loading: authLoading } = useAuth();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [registerNumber, setRegisterNumber] = useState('');
  const [department, setDepartment] = useState('');
  const [yearOfStudy, setYearOfStudy] = useState<string>(YEAR_OPTIONS[0]);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  if (!authLoading && user && profile) {
    return <Navigate to={getDashboardPathForRole(profile.role)} replace />;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (submitting) return;

    setError(null);
    setSuccessMessage(null);

    if (fullName.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid college email address.');
      return;
    }

    if (registerNumber.trim().length < 4) {
      setError('Please enter a valid register number.');
      return;
    }

    if (department.trim().length < 2) {
      setError('Please enter your department.');
      return;
    }

    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
      setError('Password must be at least 8 characters and include both letters and numbers.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    if (!acceptedTerms) {
      setError('Please accept the campus reporting guidelines to continue.');
      return;
    }

    setSubmitting(true);
    try {
      const { needsEmailVerification } = await authService.registerStudent({
        fullName,
        email,
        registerNumber,
        department,
        yearOfStudy,
        password,
      });

      setSuccessMessage(
        needsEmailVerification
          ? 'Registration successful! Please check your college email inbox to verify your account before signing in.'
          : 'Registration successful! Redirecting to your Student Dashboard…',
      );
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout
      title="Student Registration"
      subtitle="Create your MEI EcoTrack student account to report campus waste."
      footer={
        <p className="text-center text-xs text-neutral-600">
          Already registered?{' '}
          <Link to="/login" className="font-semibold text-forest-700 hover:underline">
            Sign in
          </Link>
        </p>
      }
    >
      {error && (
        <div
          role="alert"
          className="mb-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {successMessage ? (
        <div className="space-y-4">
          <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-900">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
            <span>{successMessage}</span>
          </div>
          <Link to="/login" className="block">
            <Button variant="primary" className="w-full">
              Go to Sign In
            </Button>
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
          <div>
            <label htmlFor="reg-name" className="mb-1 block text-xs font-medium text-neutral-700">
              Full Name
            </label>
            <input
              id="reg-name"
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g., Karthik Raja"
              className="h-10 w-full rounded-xl border border-neutral-200 px-3.5 text-sm focus:border-forest-600 focus:outline-none focus:ring-2 focus:ring-forest-600/15"
              required
            />
          </div>

          <div>
            <label htmlFor="reg-email" className="mb-1 block text-xs font-medium text-neutral-700">
              College Email
            </label>
            <input
              id="reg-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="student@mahendra.info"
              className="h-10 w-full rounded-xl border border-neutral-200 px-3.5 text-sm focus:border-forest-600 focus:outline-none focus:ring-2 focus:ring-forest-600/15"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="reg-no" className="mb-1 block text-xs font-medium text-neutral-700">
                Register Number
              </label>
              <input
                id="reg-no"
                type="text"
                value={registerNumber}
                onChange={(e) => setRegisterNumber(e.target.value)}
                placeholder="e.g., 21CS042"
                className="h-10 w-full rounded-xl border border-neutral-200 px-3.5 text-sm uppercase focus:border-forest-600 focus:outline-none focus:ring-2 focus:ring-forest-600/15"
                required
              />
            </div>

            <div>
              <label htmlFor="reg-year" className="mb-1 block text-xs font-medium text-neutral-700">
                Year of Study
              </label>
              <select
                id="reg-year"
                value={yearOfStudy}
                onChange={(e) => setYearOfStudy(e.target.value)}
                className="h-10 w-full rounded-xl border border-neutral-200 bg-white px-3 text-sm focus:border-forest-600 focus:outline-none focus:ring-2 focus:ring-forest-600/15"
              >
                {YEAR_OPTIONS.map((yr) => (
                  <option key={yr} value={yr}>
                    {yr}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="reg-dept" className="mb-1 block text-xs font-medium text-neutral-700">
              Department
            </label>
            <input
              id="reg-dept"
              type="text"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              placeholder="e.g., Computer Science & Engineering"
              className="h-10 w-full rounded-xl border border-neutral-200 px-3.5 text-sm focus:border-forest-600 focus:outline-none focus:ring-2 focus:ring-forest-600/15"
              required
            />
          </div>

          <div>
            <label htmlFor="reg-pass" className="mb-1 block text-xs font-medium text-neutral-700">
              Password
            </label>
            <div className="relative">
              <input
                id="reg-pass"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min. 8 chars (letters + numbers)"
                className="h-10 w-full rounded-xl border border-neutral-200 pl-3.5 pr-10 text-sm focus:border-forest-600 focus:outline-none focus:ring-2 focus:ring-forest-600/15"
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

          <div>
            <label htmlFor="reg-confirm" className="mb-1 block text-xs font-medium text-neutral-700">
              Confirm Password
            </label>
            <input
              id="reg-confirm"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter password"
              className="h-10 w-full rounded-xl border border-neutral-200 px-3.5 text-sm focus:border-forest-600 focus:outline-none focus:ring-2 focus:ring-forest-600/15"
              required
            />
          </div>

          <label className="flex items-start gap-2 pt-1 text-xs text-neutral-600">
            <input
              type="checkbox"
              checked={acceptedTerms}
              onChange={(e) => setAcceptedTerms(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-neutral-300 text-forest-700 focus:ring-forest-600"
            />
            <span>
              I agree to submit genuine campus cleanliness reports and follow MEI EcoTrack
              guidelines.
            </span>
          </label>

          <Button type="submit" size="lg" className="w-full" disabled={submitting}>
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Creating Account…
              </>
            ) : (
              'Create Student Account'
            )}
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}
