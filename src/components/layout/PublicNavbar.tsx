import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/contexts/AuthContext';
import { getDashboardPathForRole } from '@/services/authService';

export function PublicNavbar() {
  const [open, setOpen] = useState(false);
  const { user, profile } = useAuth();
  const dashboardPath = profile ? getDashboardPathForRole(profile.role) : '/login';

  return (
    <header className="sticky top-0 z-40 border-b border-neutral-200/70 bg-white/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link to="/" className="focus:outline-none">
          <BrandLogo size="sm" subtitle="Mahendra Educational Institutions" />
        </Link>

        <nav className="hidden items-center gap-7 text-sm font-medium text-neutral-600 md:flex">
          <a href="#how-it-works" className="transition-colors hover:text-neutral-900">
            How It Works
          </a>
          <a href="#campus-scope" className="transition-colors hover:text-neutral-900">
            Campus Scope
          </a>
          <a href="#roles" className="transition-colors hover:text-neutral-900">
            Portals
          </a>
          <a href="#architecture" className="transition-colors hover:text-neutral-900">
            Architecture
          </a>
        </nav>

        <div className="hidden items-center gap-2.5 md:flex">
          {user && profile ? (
            <Link to={dashboardPath}>
              <Button variant="primary" size="sm">
                Go to Dashboard
              </Button>
            </Link>
          ) : (
            <>
              <Link to="/login">
                <Button variant="ghost" size="sm">
                  Sign In
                </Button>
              </Link>
              <Link to="/register">
                <Button variant="primary" size="sm">
                  Student Register
                </Button>
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-neutral-200 bg-white text-neutral-700 md:hidden"
          aria-label="Toggle menu"
        >
          {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </button>
      </div>

      {open && (
        <div className="border-t border-neutral-100 bg-white px-4 py-4 md:hidden">
          <div className="flex flex-col space-y-3 text-sm font-medium text-neutral-700">
            <a href="#how-it-works" onClick={() => setOpen(false)}>
              How It Works
            </a>
            <a href="#campus-scope" onClick={() => setOpen(false)}>
              Campus Scope
            </a>
            <a href="#roles" onClick={() => setOpen(false)}>
              Portals
            </a>
            <a href="#architecture" onClick={() => setOpen(false)}>
              Architecture
            </a>
            <div className="flex gap-2 pt-2">
              {user && profile ? (
                <Link to={dashboardPath} className="flex-1" onClick={() => setOpen(false)}>
                  <Button variant="primary" size="sm" className="w-full">
                    Go to Dashboard
                  </Button>
                </Link>
              ) : (
                <>
                  <Link to="/login" className="flex-1" onClick={() => setOpen(false)}>
                    <Button variant="outline" size="sm" className="w-full">
                      Sign In
                    </Button>
                  </Link>
                  <Link to="/register" className="flex-1" onClick={() => setOpen(false)}>
                    <Button variant="primary" size="sm" className="w-full">
                      Register
                    </Button>
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
