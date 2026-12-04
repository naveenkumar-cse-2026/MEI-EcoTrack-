import { useState, type ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Home, LogOut, Menu, X } from 'lucide-react';
import { NotificationBell } from '@/components/notifications/NotificationBell';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { Badge } from '@/components/ui/Badge';
import { useAuth } from '@/contexts/AuthContext';
import { cn } from '@/lib/utils';
import type { UserRole } from '@/types/domain';

export interface NavItem {
  label: string;
  to: string;
  icon: ReactNode;
  badge?: string;
}

interface AppShellProps {
  role: UserRole;
  title: string;
  subtitle: string;
  navItems: NavItem[];
  children: ReactNode;
}

const ROLE_META: Record<UserRole, { label: string; tone: 'forest' | 'info' | 'warning' }> = {
  student: { label: 'Student Portal', tone: 'forest' },
  staff: { label: 'Cleaning Staff Portal', tone: 'info' },
  admin: { label: 'Admin Console', tone: 'warning' },
};

export function AppShell({ role, title, subtitle, navItems, children }: AppShellProps) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { profile, signOut } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const roleMeta = ROLE_META[role];

  async function handleSignOut() {
    await signOut();
    navigate('/login', { replace: true });
  }

  return (
    <div className="min-h-screen bg-surface-subtle text-neutral-900">
      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-neutral-200/80 bg-white lg:flex">
        <div className="flex h-16 items-center border-b border-neutral-100 px-5">
          <Link to="/" className="focus:outline-none">
            <BrandLogo size="sm" subtitle="MEI Campus" />
          </Link>
        </div>

        <div className="flex-1 overflow-y-auto px-3 py-4">
          <div className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
            {roleMeta.label}
          </div>
          <nav className="space-y-1" aria-label="Primary navigation">
            {navItems.map((item) => {
              const active = pathname === item.to;
              return (
                <Link
                  key={item.to + item.label}
                  to={item.to}
                  className={cn(
                    'flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
                    active
                      ? 'bg-forest-50 text-forest-800'
                      : 'text-neutral-600 hover:bg-neutral-100/80 hover:text-neutral-900',
                  )}
                >
                  <span className="flex items-center gap-2.5">
                    <span className={active ? 'text-forest-700' : 'text-neutral-400'}>
                      {item.icon}
                    </span>
                    {item.label}
                  </span>
                  {item.badge && (
                    <span className="rounded-full bg-neutral-100 px-2 py-0.5 text-[10px] font-medium text-neutral-600">
                      {item.badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="space-y-2 border-t border-neutral-100 p-4">
          {profile && (
            <div className="rounded-xl bg-surface-subtle px-3 py-2.5">
              <p className="truncate text-xs font-semibold text-neutral-900">{profile.fullName}</p>
              <p className="truncate text-[11px] text-neutral-500">{profile.email}</p>
            </div>
          )}
          <button
            type="button"
            onClick={() => void handleSignOut()}
            className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-neutral-600 transition-colors hover:bg-rose-50 hover:text-rose-700"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </button>
          <Link
            to="/"
            className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-neutral-900"
          >
            <Home className="h-4 w-4 text-neutral-400" />
            Landing Page
          </Link>
        </div>
      </aside>

      {/* Main Content Wrapper */}
      <div className="flex min-h-screen flex-col pb-20 lg:pl-64 lg:pb-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 border-b border-neutral-200/70 bg-white/85 backdrop-blur-md">
          <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileMenuOpen((v) => !v)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-neutral-200 bg-white text-neutral-700 lg:hidden"
                aria-label="Toggle navigation menu"
              >
                {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
              </button>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-base font-semibold tracking-tight text-neutral-900 sm:text-lg">
                    {title}
                  </h1>
                  <Badge tone={roleMeta.tone} className="hidden sm:inline-flex">
                    {roleMeta.label}
                  </Badge>
                </div>
                <p className="hidden text-xs text-neutral-500 sm:block">{subtitle}</p>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              {profile && (
                <span className="hidden text-xs font-medium text-neutral-600 md:inline">
                  {profile.fullName}
                </span>
              )}
              <NotificationBell role={role} />
            </div>
          </div>

          {/* Mobile Drawer */}
          {mobileMenuOpen && (
            <div className="border-t border-neutral-100 bg-white px-4 py-4 lg:hidden">
              <div className="mb-3 flex items-center justify-between">
                <Badge tone={roleMeta.tone}>{roleMeta.label}</Badge>
                <button
                  type="button"
                  onClick={() => void handleSignOut()}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-700"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign Out
                </button>
              </div>
              <div className="space-y-1">
                {navItems.map((item) => (
                  <Link
                    key={item.to + item.label}
                    to={item.to}
                    onClick={() => setMobileMenuOpen(false)}
                    className={cn(
                      'flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium',
                      pathname === item.to
                        ? 'bg-forest-50 text-forest-800'
                        : 'text-neutral-700 hover:bg-neutral-100',
                    )}
                  >
                    {item.icon}
                    {item.label}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </header>

        {/* Page Content */}
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-neutral-200/80 bg-white/95 backdrop-blur-md lg:hidden"
      >
        <div className="mx-auto flex max-w-md items-center justify-around px-2 py-2">
          {navItems.slice(0, 4).map((item) => {
            const active = pathname === item.to;
            return (
              <Link
                key={item.to + item.label}
                to={item.to}
                className={cn(
                  'flex flex-col items-center gap-1 rounded-xl px-3 py-1.5 text-[11px] font-medium transition-colors',
                  active ? 'text-forest-700' : 'text-neutral-500 hover:text-neutral-800',
                )}
              >
                <span>{item.icon}</span>
                <span className="max-w-[68px] truncate">{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
