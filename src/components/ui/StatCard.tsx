import type { ReactNode } from 'react';
import { Card } from '@/components/ui/Card';
import { cn } from '@/lib/utils';

interface StatCardProps {
  label: string;
  value: string | number;
  hint?: string;
  icon: ReactNode;
  accent?: 'forest' | 'emerald' | 'neutral' | 'amber';
  className?: string;
}

const accentStyles = {
  forest: 'bg-forest-50 text-forest-700',
  emerald: 'bg-emeraldAccent-50 text-emeraldAccent-700',
  neutral: 'bg-neutral-100 text-neutral-700',
  amber: 'bg-amber-50 text-amber-700',
};

export function StatCard({
  label,
  value,
  hint,
  icon,
  accent = 'forest',
  className,
}: StatCardProps) {
  return (
    <Card className={cn('p-5', className)}>
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <p className="text-xs font-medium text-neutral-500">{label}</p>
          <p className="text-2xl font-semibold tracking-tight text-neutral-900">{value}</p>
        </div>
        <div
          className={cn(
            'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl',
            accentStyles[accent],
          )}
        >
          {icon}
        </div>
      </div>
      {hint && <p className="mt-3 text-xs text-neutral-500">{hint}</p>}
    </Card>
  );
}
