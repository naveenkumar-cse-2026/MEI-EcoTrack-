import { useNavigate } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { AuthLayout } from '@/components/auth/AuthLayout';
import { ChangePasswordForm } from '@/components/auth/ChangePasswordForm';
import { useAuth } from '@/contexts/AuthContext';
import { getDashboardPathForRole } from '@/services/authService';

export function ChangePasswordPage() {
  const { profile, signOut } = useAuth();
  const navigate = useNavigate();

  const targetDashboard = profile ? getDashboardPathForRole(profile.role) : '/login';

  return (
    <AuthLayout
      title="Change Initial Password"
      subtitle="For security, you must replace your temporary password before accessing your dashboard."
    >
      <div className="mb-4 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
        <span>
          Signed in as <strong>{profile?.email}</strong> ({profile?.role}). Choose a strong new
          password to continue.
        </span>
      </div>

      <ChangePasswordForm
        isForced
        onSuccess={() => {
          setTimeout(() => navigate(targetDashboard, { replace: true }), 700);
        }}
        onCancel={() => {
          void signOut().then(() => navigate('/login', { replace: true }));
        }}
      />
    </AuthLayout>
  );
}
