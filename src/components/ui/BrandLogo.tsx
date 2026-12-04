import { cn } from '@/lib/utils';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showText?: boolean;
  subtitle?: string;
  className?: string;
}

export function BrandLogo({
  size = 'md',
  showText = true,
  subtitle = 'Mahendra Educational Institutions',
  className,
}: BrandLogoProps) {
  const iconSize = {
    sm: 'h-8 w-8 rounded-xl',
    md: 'h-9 w-9 rounded-xl',
    lg: 'h-11 w-11 rounded-2xl',
  }[size];

  return (
    <div className={cn('inline-flex items-center gap-3', className)}>
      <div
        className={cn(
          'flex shrink-0 items-center justify-center bg-forest-700 shadow-soft',
          iconSize,
        )}
        aria-hidden="true"
      >
        <svg viewBox="0 0 32 32" className="h-5 w-5" fill="none">
          <path
            d="M23 9C17.5 9 13 11.7 10.6 16.4C9.4 18.8 9.1 21.2 9.4 23.2C11.4 23.5 13.8 23.2 16.2 22C20.8 19.6 23 15 23 9Z"
            fill="#10B981"
          />
          <path
            d="M9.6 22.8C12 18.8 15.6 15.2 20 12.8"
            stroke="#FFFFFF"
            strokeWidth="1.9"
            strokeLinecap="round"
          />
        </svg>
      </div>
      {showText && (
        <div className="leading-tight">
          <div className="text-sm font-semibold tracking-tight text-neutral-900">
            MEI <span className="text-forest-700">EcoTrack</span>
          </div>
          {subtitle && (
            <div className="text-[11px] font-medium text-neutral-500">{subtitle}</div>
          )}
        </div>
      )}
    </div>
  );
}
