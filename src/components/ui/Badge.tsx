import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export type BadgeTone = 'neutral' | 'forest' | 'info' | 'warning' | 'success' | 'danger';

interface BadgeProps {
  tone?: BadgeTone;
  children: ReactNode;
  className?: string;
}

const toneStyles: Record<BadgeTone, string> = {
  neutral: 'bg-neutral-100 text-neutral-700 border-neutral-200/70',
  forest: 'bg-forest-50 text-forest-800 border-forest-200/80',
  info: 'bg-sky-50 text-sky-800 border-sky-200/80',
  warning: 'bg-amber-50 text-amber-800 border-amber-200/80',
  success: 'bg-emerald-50 text-emerald-800 border-emerald-200/80',
  danger: 'bg-rose-50 text-rose-800 border-rose-200/80',
};

export function Badge({ tone = 'neutral', children, className }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium',
        toneStyles[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
