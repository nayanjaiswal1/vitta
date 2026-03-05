import React from 'react';

export const Card = ({
  children,
  className = '',
  variant = 'default',
  interactive = false,
  onClick,
}: {
  children: React.ReactNode;
  className?: string;
  variant?: 'default' | 'elevated' | 'outline' | 'gradient';
  interactive?: boolean;
  onClick?: () => void;
}) => {
  const variantStyles = {
    default:
      'rounded-lg border border-border/50 bg-card text-card-foreground shadow-sm transition-all duration-200 hover:shadow-md hover:border-border',
    elevated: 'surface-elevated rounded-lg transition-all duration-200 hover:shadow-lg',
    outline: 'rounded-lg border-2 border-border bg-card',
    gradient: 'card-gradient transition-all duration-200 hover:shadow-lg',
  };

  const interactiveStyles = interactive
    ? 'cursor-pointer hover:shadow-lg hover:border-border active:scale-[0.98]'
    : '';

  return (
    <div
      className={`${variantStyles[variant]} ${interactiveStyles} ${className}`}
      onClick={onClick}
    >
      {children}
    </div>
  );
};

export const CardHeader = ({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) => {
  return <div className={`flex flex-col space-y-2 p-6 ${className}`}>{children}</div>;
};

export const CardTitle = ({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) => {
  return (
    <h3 className={`font-sans text-2xl font-bold leading-tight tracking-tight ${className}`}>
      {children}
    </h3>
  );
};

export const CardDescription = ({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) => {
  return <p className={`text-sm text-muted-foreground leading-relaxed ${className}`}>{children}</p>;
};

export const CardContent = ({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) => {
  return <div className={`p-6 pt-0 ${className}`}>{children}</div>;
};

export const CardFooter = ({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) => {
  return <div className={`flex items-center p-6 pt-0 ${className}`}>{children}</div>;
};
