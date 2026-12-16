import type { CSSProperties } from 'react';
import { Skeleton as KitSkeleton } from '@nayanjaiswal1/kit/ui/skeleton';
import { cn } from '@/lib/utils';

interface SkeletonProps {
  width?: string | number;
  height?: string | number;
  variant?: 'text' | 'rectangular' | 'circular';
  className?: string;
  animation?: 'pulse' | 'none';
}

export function Skeleton({
  width = '100%',
  height = '1rem',
  variant = 'text',
  className,
  animation = 'pulse',
}: SkeletonProps) {
  const style: CSSProperties = {
    width: typeof width === 'number' ? `${width}px` : width,
    height: typeof height === 'number' ? `${height}px` : height,
  };

  return (
    <KitSkeleton
      className={cn(
        variant === 'circular' && 'rounded-full',
        animation === 'pulse' && 'animate-pulse',
        animation === 'none' && '[animation:none]',
        className,
      )}
      style={style}
      aria-busy="true"
      aria-live="polite"
    />
  );
}
