import React from 'react';

interface LogoProps {
  className?: string;
  showText?: boolean;
}

// "Sorted Row": an F built from ledger rows plus one accent row being slotted in.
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
        <path
          fill="currentColor"
          d="M15 11h34a3 3 0 0 1 3 3v4a3 3 0 0 1-3 3H22v6h17a3 3 0 0 1 3 3v4a3 3 0 0 1-3 3H22v13a3 3 0 0 1-3 3h-4a3 3 0 0 1-3-3V14a3 3 0 0 1 3-3z"
        />
        <rect x="30" y="43" width="22" height="10" rx="3" fill="var(--logo-accent, currentColor)" />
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
