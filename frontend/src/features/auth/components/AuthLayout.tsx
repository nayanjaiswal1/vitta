import { ReactNode } from 'react';
import { AuthVisuals } from './AuthVisuals';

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
        <div className="flex min-h-screen bg-background">
            <AuthVisuals {...visualProps} />

            {/* Right Side - Form */}
            <div className="flex w-full flex-col justify-center px-4 py-12 sm:px-6 lg:flex-none lg:w-1/2 lg:px-20 xl:px-24 bg-background">
                <div className="mx-auto w-full max-w-sm lg:max-w-md">
                    <div className="flex flex-col space-y-2 text-center mb-10">
                        <h1 className="text-3xl font-bold tracking-tight text-foreground">
                            {title}
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            {subtitle}
                        </p>
                    </div>

                    <div className="grid gap-6">
                        {children}
                    </div>
                </div>
            </div>
        </div>
    );
}
