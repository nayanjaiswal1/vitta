import { ReactNode } from 'react';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { AuthVisuals } from './AuthVisuals';
import Logo from '@/components/layout/Logo';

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
  };
  title: string;
  subtitle: string;
}

export function AuthLayout({ children, visualProps, title, subtitle }: AuthLayoutProps) {
  useDocumentTitle(`${title} | Vitta`);
  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <AuthVisuals {...visualProps} />

      {/* Right Side - Form */}
      <main className="relative flex w-full flex-col justify-start lg:justify-center px-6 py-8 sm:px-8 lg:flex-none lg:w-1/2 lg:px-12 xl:px-20 overflow-y-auto h-full">
        <div className="relative z-10 mx-auto w-full max-w-[420px]">
          {/* Logo for mobile - shows on smaller screens */}
          <div className="lg:hidden flex items-center justify-center mb-8">
            <Logo className="h-10 w-10" />
          </div>

          {/* Header section */}
          <div className="text-center mb-8">
            <h1 className="mb-2">{title}</h1>
            <p className="text-sm text-muted-foreground leading-relaxed">{subtitle}</p>
          </div>

          {/* Form content */}
          <div className="space-y-6">{children}</div>
        </div>
      </main>
    </div>
  );
}
