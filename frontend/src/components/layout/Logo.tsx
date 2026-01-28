import React from 'react';

interface LogoProps {
    className?: string;
    showText?: boolean;
    animate?: boolean;
}

export const Logo: React.FC<LogoProps> = ({
    className = 'h-10 w-10',
    showText = true,
    animate = true
}) => {
    return (
        <div className="flex items-center gap-3 select-none">
            <div className={`relative flex items-center justify-center ${className} transition-transform duration-300 hover:scale-105`}>
                <svg
                    viewBox="0 0 100 100"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    className="w-full h-full drop-shadow-lg"
                    aria-label="FMS Logo"
                >
                    <defs>
                        <linearGradient id="logoGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                            <stop offset="0%" stopColor="hsl(221.2 83.2% 53.3%)" /> {/* primary */}
                            <stop offset="50%" stopColor="hsl(265 83% 55%)" /> {/* transition */}
                            <stop offset="100%" stopColor="hsl(310 50% 45%)" /> {/* card gradient end */}
                        </linearGradient>

                        <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
                            <feGaussianBlur stdDeviation="2" result="coloredBlur" />
                            <feComposite in="coloredBlur" in2="SourceGraphic" operator="in" result="softGlow" />
                            <feMerge>
                                <feMergeNode in="softGlow" />
                                <feMergeNode in="SourceGraphic" />
                            </feMerge>
                        </filter>
                    </defs>

                    {/* Hexagon Outline - Outer Shell */}
                    <path
                        d="M50 5 L90 28 V72 L50 95 L10 72 V28 Z"
                        stroke="url(#logoGradient)"
                        strokeWidth="6"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        fill="none"
                        className={animate ? "animate-pulse-glow" : ""}
                    />

                    {/* Inner Data Graph / Neural Network */}
                    <g transform="translate(0, 5)">
                        <path
                            d="M30 65 L45 50 L60 60 L75 35"
                            stroke="url(#logoGradient)"
                            strokeWidth="4"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            fill="none"
                        />
                        {/* Nodes */}
                        <circle cx="30" cy="65" r="4" fill="hsl(221.2 83.2% 53.3%)" />
                        <circle cx="45" cy="50" r="4" fill="hsl(240 83% 54%)" />
                        <circle cx="60" cy="60" r="4" fill="hsl(260 83% 54%)" />
                        <circle cx="75" cy="35" r="4" fill="hsl(280 83% 54%)" />
                    </g>

                    {/* Subtle fill for depth */}
                    <path
                        d="M50 15 L80 32 V68 L50 85 L20 68 V32 Z"
                        fill="url(#logoGradient)"
                        fillOpacity="0.05"
                    />
                </svg>
            </div>

            {showText && (
                <div className="flex flex-col">
                    <span className="text-xl font-extrabold bg-clip-text text-transparent bg-gradient-to-r from-primary to-purple-600 tracking-tight leading-none group-hover:to-pink-600 transition-all duration-300">
                        FMS
                    </span>
                    <span className="text-[0.65rem] font-semibold text-muted-foreground tracking-[0.2em] uppercase leading-none mt-1">
                        Finance AI
                    </span>
                </div>
            )}
        </div>
    );
};

export default Logo;
