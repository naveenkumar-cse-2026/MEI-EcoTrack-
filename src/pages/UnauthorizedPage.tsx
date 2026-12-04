import { Link } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { useAuth } from '@/contexts/AuthContext';
import { getDashboardPathForRole } from '@/services/authService';

export function UnauthorizedPage() {
  const { profile } = useAuth();
  const homePath = profile ? getDashboardPathForRole(profile.role) : '/login';

  return (
    <div className="flex min-h-screen items-center justify-center bg-surface-subtle px-4">
      <Card className="max-w-md p-7 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-700">
          <ShieldAlert className="h-6 w-6" />
        </div>
        <h1 className="mt-4 text-xl font-semibold tracking-tight text-neutral-900">
          Access Denied
        </h1>
        <p className="mt-2 text-sm text-neutral-600">
          You do not have permission to view this portal. Role permissions are enforced by the
          system.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link to={homePath}>
            <Button variant="primary">
              {profile ? 'Go to My Dashboard' : 'Sign In'}
            </Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}
