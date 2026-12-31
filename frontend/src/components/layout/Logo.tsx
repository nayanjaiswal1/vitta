import React from 'react';

interface LogoProps {
  className?: string;
  showText?: boolean;
}

// A V with one accent piece being slotted in. public/logo.svg and the PNG/ICO icons use the same shape.
export const Logo: React.FC<LogoProps> = ({ className = 'h-10 w-10', showText = true }) => {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <svg
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`shrink-0 text-primary [--logo-accent:hsl(var(--brand))] ${className}`}
        role="img"
        aria-label="Vitta"
      >
        <path fill="currentColor" d="M7 11h14l11 27 4.9-12H51L38.5 53h-13z" />
        <path fill="var(--logo-accent, currentColor)" d="M43 11h14l-4 9.5H39.1z" />
      </svg>

      {showText && (
        <span className="text-xl font-semibold leading-none tracking-tight text-foreground">
          Vitta
        </span>
      )}
    </div>
  );
};

export default Logo;
