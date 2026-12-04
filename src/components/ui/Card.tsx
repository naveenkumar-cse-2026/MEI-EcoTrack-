import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  padded?: boolean;
  interactive?: boolean;
}

export function Card({
  children,
  padded = true,
  interactive = false,
  className,
  ...props
}: CardProps) {
  return (
    <div
      className={cn(
        'apple-card',
        padded && 'p-5 sm:p-6',
        interactive && 'hover:-translate-y-0.5 hover:border-neutral-300/90 hover:shadow-elevated',
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}
