import { ReactNode } from 'react';
import { TrendingUp } from 'lucide-react';
import Logo from '@/components/layout/Logo';

interface AuthVisualsProps {
  title: ReactNode;
  description: string;
  features?: {
    icon: ReactNode;
    title: string;
    description: string;
  }[];
}

/**
 * Left-hand marketing panel on the auth screens. Fixed dark in both themes.
 *
 * The preview below is an illustration of the product, drawn from static
 * sample figures. It deliberately carries no testimonials, star ratings or
 * user avatars — the previous version invented a customer quote and pulled
 * stock portraits from a third-party avatar service, which is not something
 * a finance product should put on its sign-in page.
 */
export function AuthVisuals({ title, description, features }: AuthVisualsProps) {
  const bars = [40, 70, 50, 95, 65, 88, 55, 78, 62, 85];

  return (
    <div className="relative hidden h-full w-1/2 flex-col justify-between bg-panel p-10 text-panel-foreground lg:flex">
      <Logo showText className="h-9 w-9" />

      <div className="flex flex-1 items-center justify-center py-10">
        <div className="w-full max-w-sm rounded-card border border-panel-border bg-white/[0.04] p-6">
          <p className="text-xs font-medium uppercase tracking-wide text-panel-muted">
            Total balance
          </p>

          <div className="mt-1 flex items-baseline justify-between">
            <span className="font-mono text-3xl font-semibold tracking-tight">$84,295.00</span>
            <span className="flex items-center gap-1 font-mono text-sm text-success">
              <TrendingUp className="h-4 w-4" aria-hidden="true" />
              4.2%
            </span>
          </div>

          <div
            className="mt-6 flex h-28 items-end gap-1.5"
            role="img"
            aria-label="Sample balance trend over the last ten months"
          >
            {bars.map((height, i) => (
              <div
                key={i}
                className="flex-1 rounded-sm bg-panel-foreground/25"
                style={{ height: `${height}%` }}
              />
            ))}
          </div>

          <div className="mt-6 grid grid-cols-2 gap-4 border-t border-panel-border pt-4">
            <div>
              <p className="text-xs uppercase tracking-wide text-panel-muted">Income</p>
              <p className="mt-0.5 font-mono text-sm font-medium text-success">+$6,120.00</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wide text-panel-muted">Spent</p>
              <p className="mt-0.5 font-mono text-sm font-medium">$3,845.20</p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-md">
        <div className="text-2xl font-semibold leading-snug tracking-tight">{title}</div>
        <p className="mt-2 text-sm leading-relaxed text-panel-muted">{description}</p>

        {features && features.length > 0 && (
          <ul className="mt-6 space-y-2 border-t border-panel-border pt-5">
            {features.map((feature) => (
              <li key={feature.title} className="flex items-start gap-3 text-sm">
                <span className="mt-0.5 shrink-0 text-panel-muted" aria-hidden="true">
                  {feature.icon}
                </span>
                <span>
                  <span className="font-medium">{feature.title}</span>
                  <span className="text-panel-muted"> — {feature.description}</span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
