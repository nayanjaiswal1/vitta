import { ReactNode } from 'react';
import { Zap } from 'lucide-react';

interface AuthVisualsProps {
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
}

export function AuthVisuals({ title, description, features, testimonial, stats }: AuthVisualsProps) {
    return (
        <div className="relative hidden lg:flex lg:w-1/2 overflow-hidden bg-slate-900">
            {/* Abstract Background */}
            <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1639322537228-f710d846310a?auto=format&fit=crop&q=80')] bg-cover bg-center opacity-20 mix-blend-overlay" />
            <div className="absolute inset-0 bg-gradient-to-br from-indigo-600/90 via-purple-600/90 to-blue-600/90" />

            {/* Animated Shapes */}
            <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-purple-500/30 blur-[100px] animate-pulse" />
            <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] rounded-full bg-blue-500/30 blur-[100px] animate-pulse delay-1000" />

            {/* Content */}
            <div className="relative z-10 flex flex-col justify-between w-full h-full p-16 text-white">
                <div className="flex items-center gap-3">
                    <div className="p-2.5 bg-white/10 backdrop-blur-md rounded-xl border border-white/20 shadow-xl">
                        <Zap className="w-6 h-6 text-yellow-300" />
                    </div>
                    <span className="text-2xl font-bold tracking-tight">FMS</span>
                </div>

                <div className="space-y-12 max-w-lg">
                    <div className="space-y-6">
                        <h1 className="text-5xl font-bold leading-tight tracking-tight">
                            {title}
                        </h1>
                        <p className="text-lg text-white/80 leading-relaxed">
                            {description}
                        </p>
                    </div>

                    {features && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
                            {features.map((feature, index) => (
                                <div key={index} className="space-y-4">
                                    <div className="w-12 h-12 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center shadow-lg">
                                        {feature.icon}
                                    </div>
                                    <div>
                                        <h3 className="font-semibold text-lg">{feature.title}</h3>
                                        <p className="text-sm text-white/60 mt-1">{feature.description}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {testimonial && (
                    <div className="p-6 bg-white/10 backdrop-blur-md rounded-2xl border border-white/10">
                        <p className="text-lg font-medium italic mb-4">
                            "{testimonial.quote}"
                        </p>
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-yellow-400 to-orange-500 flex items-center justify-center font-bold text-white shadow-lg">
                                {testimonial.author.charAt(0)}
                            </div>
                            <div>
                                <div className="font-semibold">{testimonial.author}</div>
                                <div className="text-xs text-white/60">{testimonial.role}</div>
                            </div>
                        </div>
                    </div>
                )}

                {stats && (
                    <div className="flex items-center gap-6 pt-8 border-t border-white/10">
                        {stats}
                    </div>
                )}
            </div>
        </div>
    );
}
