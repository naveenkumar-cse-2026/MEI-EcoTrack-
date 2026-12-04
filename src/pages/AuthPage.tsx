import { Link } from 'react-router-dom';
import { ArrowLeft, Lock, ShieldAlert } from 'lucide-react';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';

export function AuthPage() {
  return (
    <div className="flex min-h-screen flex-col justify-center bg-surface-subtle px-4 py-12">
      <div className="mx-auto w-full max-w-md">
        <div className="mb-6 flex justify-center">
          <Link to="/">
            <BrandLogo size="md" subtitle="Mahendra Educational Institutions" />
          </Link>
        </div>

        <Card className="p-6 sm:p-8">
          <div className="flex items-center justify-between">
            <Badge tone="forest">Phase 2 Module</Badge>
            <Lock className="h-4 w-4 text-neutral-400" />
          </div>

          <h1 className="mt-4 text-xl font-semibold tracking-tight text-neutral-900">
            Authentication & Role Access
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-neutral-600">
            Supabase Authentication (Student registration, Staff login, and Admin login) will be
            implemented in <strong>Phase 2</strong>. Public registration will strictly create
            Student accounts only.
          </p>

          <div className="mt-5 rounded-xl border border-amber-200/80 bg-amber-50/70 p-3.5 text-xs text-amber-900">
            <div className="flex items-start gap-2">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
              <span>
                In Phase 1, no database or auth backend is connected yet. Use the portal shell
                previews below to inspect the UI.
              </span>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-3 gap-2">
            <Link to="/student">
              <Button variant="secondary" size="sm" className="w-full">
                Student
              </Button>
            </Link>
            <Link to="/staff">
              <Button variant="secondary" size="sm" className="w-full">
                Staff
              </Button>
            </Link>
            <Link to="/admin">
              <Button variant="secondary" size="sm" className="w-full">
                Admin
              </Button>
            </Link>
          </div>

          <div className="mt-5 border-t border-neutral-100 pt-4">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-600 hover:text-neutral-900"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Return to Landing Page
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
}
