import React from 'react';

interface LogoProps {
  className?: string;
  showText?: boolean;
  animate?: boolean;
}

export const Logo: React.FC<LogoProps> = ({
  className = 'h-10 w-10',
  showText = true,
  animate = true,
}) => {
  return (
    <div className="flex items-center gap-3 select-none">
      <div className={`relative flex items-center justify-center ${className}`}>
        <svg
          viewBox="0 0 100 100"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-full h-full drop-shadow-lg"
          aria-label="FMS Logo"
        >
          {/* Vastu-aligned palette: emerald (Mercury/Budh - commerce, growth)
              to gold (Kubera/Jupiter - wealth, prosperity). Avoids black/dark
              tones as the dominant color, per Vastu guidance for wealth marks. */}
          <defs>
            <linearGradient id="logoCoin" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#10B981" />
              <stop offset="55%" stopColor="#F2B705" />
              <stop offset="100%" stopColor="#E08E0B" />
            </linearGradient>
            <linearGradient id="logoRing" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#059669" />
              <stop offset="100%" stopColor="#C97A00" />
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

          {/* Coin mark - wealth motif */}
          <circle cx="50" cy="50" r="42" fill="url(#logoCoin)" />
          <circle cx="50" cy="50" r="42" stroke="url(#logoRing)" strokeWidth="3" fill="none" />

          {/* Ascending bars - growth motif */}
          <g filter="url(#glow)">
            <rect x="30" y="56" width="9" height="20" rx="2" fill="#FFFFFF" fillOpacity="0.95" />
            <rect x="45" y="46" width="9" height="30" rx="2" fill="#FFFFFF" fillOpacity="0.95" />
            <rect x="60" y="34" width="9" height="42" rx="2" fill="#FFFFFF" fillOpacity="0.95" />
            {/* Rising sun/coin-shine accent */}
            <circle cx="64.5" cy="26" r="5.5" fill="#FFE8A3" />
          </g>
        </svg>
      </div>

      {showText && (
        <div className="flex flex-col">
          <span className="text-xl font-semibold leading-none tracking-tight text-foreground">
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
