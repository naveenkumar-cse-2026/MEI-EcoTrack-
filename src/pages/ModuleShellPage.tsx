import type { ReactNode } from 'react';
import { AppShell, type NavItem } from '@/components/layout/AppShell';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import type { UserRole } from '@/types/domain';

interface ModuleShellPageProps {
  role: UserRole;
  title: string;
  subtitle: string;
  phaseLabel: string;
  description: string;
  icon: ReactNode;
  navItems: NavItem[];
}

export function ModuleShellPage({
  role,
  title,
  subtitle,
  phaseLabel,
  description,
  icon,
  navItems,
}: ModuleShellPageProps) {
  return (
    <AppShell role={role} title={title} subtitle={subtitle} navItems={navItems}>
      <Card>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-semibold text-neutral-900">{title}</h2>
          <Badge tone="forest">{phaseLabel}</Badge>
        </div>
        <EmptyState icon={icon} title={`${title} — ${phaseLabel}`} description={description} />
      </Card>
    </AppShell>
  );
}
