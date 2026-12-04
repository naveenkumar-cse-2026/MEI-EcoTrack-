import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, ArrowLeft } from 'lucide-react';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { Card } from '@/components/ui/Card';
import { useAuth } from '@/contexts/AuthContext';

interface AuthLayoutProps {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer?: ReactNode;
}

export function AuthLayout({ title, subtitle, children, footer }: AuthLayoutProps) {
  const { isConfigured } = useAuth();

  return (
    <div className="flex min-h-screen flex-col justify-center bg-surface-subtle px-4 py-10 sm:py-14">
      <div className="mx-auto w-full max-w-md">
        <div className="mb-6 flex justify-center">
          <Link to="/" className="focus:outline-none">
            <BrandLogo size="md" subtitle="Mahendra Educational Institutions" />
          </Link>
        </div>

        <Card className="p-6 sm:p-8">
          <div className="mb-6">
            <h1 className="text-xl font-semibold tracking-tight text-neutral-900">{title}</h1>
            <p className="mt-1.5 text-sm text-neutral-600">{subtitle}</p>
          </div>

          {!isConfigured && (
            <div className="mb-5 rounded-xl border border-amber-200 bg-amber-50/80 p-3.5 text-xs text-amber-900">
              <div className="flex items-start gap-2">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                <div>
                  <p className="font-semibold">Supabase environment not configured</p>
                  <p className="mt-0.5 text-amber-800">
                    Add <code className="font-mono">VITE_SUPABASE_URL</code> and{' '}
                    <code className="font-mono">VITE_SUPABASE_ANON_KEY</code> in{' '}
                    <code className="font-mono">.env.local</code> to enable live authentication.
                  </p>
                </div>
              </div>
            </div>
          )}

          {children}

          {footer && <div className="mt-6 border-t border-neutral-100 pt-5">{footer}</div>}
        </Card>

        <div className="mt-5 text-center">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-500 transition-colors hover:text-neutral-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to MEI EcoTrack Home
          </Link>
        </div>
      </div>
    </div>
  );
}
