import { ReactNode } from 'react';
import { AuthVisuals } from './AuthVisuals';
import { Zap } from 'lucide-react';

interface AuthLayoutProps {
  children: ReactNode;
  visualProps: {
    title: ReactNode;
    description: string;
    features?: {
      icon: ReactNode;
      title: string;
      description: string;
    }[];
    testimonial?: {
      quote: string;
      author: string;
      role: string;
    };
    stats?: ReactNode;
  };
  title: string;
  subtitle: string;
}

export function AuthLayout({ children, visualProps, title, subtitle }: AuthLayoutProps) {
  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <AuthVisuals {...visualProps} />

      {/* Right Side - Form */}
      <div className="relative flex w-full flex-col justify-center px-6 py-8 sm:px-8 lg:flex-none lg:w-1/2 lg:px-12 xl:px-20 overflow-hidden h-full">
        {/* Subtle background decoration */}
        <div className="absolute inset-0 bg-gradient-to-br from-primary/[0.02] via-transparent to-primary/[0.02]" />
        <div className="absolute top-0 right-0 w-96 h-96 bg-gradient-to-bl from-primary/5 via-transparent to-transparent rounded-full blur-3xl opacity-60 pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-80 h-80 bg-gradient-to-tr from-violet-500/5 via-transparent to-transparent rounded-full blur-3xl opacity-60 pointer-events-none" />

        <div className="relative z-10 mx-auto w-full max-w-[420px]">
          {/* Logo for mobile - shows on smaller screens */}
a          <div className="lg:hidden flex items-center justify-center gap-2.5 mb-8">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-primary/80 shadow-lg shadow-primary/25">
              <Zap className="h-5 w-5 text-primary-foreground" />
            </div>
            <span className="text-xl font-bold tracking-tight text-foreground">FMS</span>
          </div>

          {/* Header section */}
          <div className="text-center mb-8">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground mb-2">
              {title}
            </h1>
            <p className="text-sm text-muted-foreground leading-relaxed">
              {subtitle}
            </p>
          </div>

          {/* Form content */}
          <div className="space-y-6">
            {children}
          </div>
        </div>

        {/* Bottom decoration line */}
        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-1/3 h-px bg-gradient-to-r from-transparent via-border to-transparent" />
      </div>
    </div>
  );
}

