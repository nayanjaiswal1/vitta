import { useState, type ReactNode } from 'react';
import type { BrandLogo as BrandLogoData } from '@/lib/brand-logos';

interface BrandLogoProps {
  logo: BrandLogoData | null;
  /** Tile size + padding classes, e.g. "h-8 w-8 p-1". */
  className: string;
  /** Shown when there's no logo or it fails to load. */
  fallback: ReactNode;
}

/** A bank/merchant logo on a white tile — white in dark mode too, so brand colours stay true. */
export function BrandLogo({ logo, className, fallback }: BrandLogoProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  if (!logo || failedSrc === logo.src) return <>{fallback}</>;

  return (
    <div
      className={`${className} shrink-0 flex items-center justify-center overflow-hidden rounded-lg bg-white border border-border`}
    >
      <img
        src={logo.src}
        alt={logo.name}
        loading="lazy"
        decoding="async"
        className="h-full w-full object-contain"
        onError={() => setFailedSrc(logo.src)}
      />
    </div>
  );
}
