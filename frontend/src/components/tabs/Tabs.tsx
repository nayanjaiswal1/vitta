import { ReactNode, useLayoutEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';

export interface TabConfig {
  id: string;
  label: string;
  icon?: ReactNode;
  count?: number;
  disabled?: boolean;
}

export interface TabsProps {
  tabs: TabConfig[];
  activeTab: string;
  onTabChange: (tabId: string) => void;
  variant?: 'default' | 'pills' | 'underline';
  className?: string;
  /** Render icon-only tabs (label kept for a11y via aria-label/title). For compact icon toggles. */
  iconOnly?: boolean;
  /** Stretch tabs to share the row's width equally, instead of sizing to content. */
  fullWidth?: boolean;
}

export function Tabs({
  tabs,
  activeTab,
  onTabChange,
  variant = 'default',
  className = '',
  iconOnly = false,
  fullWidth = false,
}: TabsProps) {
  const isPills = variant === 'pills';
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [indicator, setIndicator] = useState<{ left: number; width: number } | null>(null);

  // Measure the active tab's real DOM position so the pill indicator slides
  // to it exactly, regardless of label length, icon presence, or tab count.
  useLayoutEffect(() => {
    if (!isPills) return;
    const measure = () => {
      const el = tabRefs.current[activeTab];
      if (el) setIndicator({ left: el.offsetLeft, width: el.offsetWidth });
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [activeTab, isPills, tabs]);

  const getTabClasses = (tab: TabConfig) => {
    const isActive = activeTab === tab.id;
    const baseClasses = cn(
      'flex items-center justify-center gap-2 text-sm font-medium transition-colors',
      iconOnly ? 'p-1.5' : 'px-4 py-2',
      fullWidth && 'flex-1',
    );

    if (tab.disabled) {
      return `${baseClasses} cursor-not-allowed opacity-50`;
    }

    switch (variant) {
      case 'pills':
        return cn(
          baseClasses,
          'relative z-10 rounded-lg',
          isActive ? 'text-foreground' : 'text-muted-foreground hover:text-foreground',
        );
      case 'underline':
        return `${baseClasses} border-b-2 ${
          isActive
            ? 'border-primary text-primary'
            : 'border-transparent text-muted-foreground hover:border-border hover:text-foreground'
        }`;
      default:
        return `${baseClasses} rounded-t-lg border border-b-0 ${
          isActive
            ? 'bg-background text-primary border-border'
            : 'bg-muted text-muted-foreground border-transparent hover:bg-accent'
        }`;
    }
  };

  return (
    <div
      className={cn(
        'flex gap-1 overflow-x-auto scrollbar-hide',
        variant === 'underline' && 'border-b border-border',
        isPills && 'relative bg-muted p-1 rounded-lg',
        fullWidth && 'w-full',
        className,
      )}
    >
      {isPills && indicator && (
        <div
          aria-hidden
          className="absolute inset-y-1 rounded-md bg-card shadow-sm transition-all duration-300 ease-out"
          style={{ left: indicator.left, width: indicator.width }}
        />
      )}
      {tabs.map((tab) => (
        <button
          type="button"
          key={tab.id}
          ref={(el) => {
            tabRefs.current[tab.id] = el;
          }}
          onClick={() => !tab.disabled && onTabChange(tab.id)}
          className={`${getTabClasses(tab)} whitespace-nowrap flex-shrink-0`}
          disabled={tab.disabled}
          aria-label={iconOnly ? tab.label : undefined}
          title={iconOnly ? tab.label : undefined}
        >
          {tab.icon}
          {!iconOnly && (
            <>
              <span className="hidden sm:inline">{tab.label}</span>
              <span className="sm:hidden">{tab.icon ? tab.label.split(' ')[0] : tab.label}</span>
            </>
          )}
          {tab.count !== undefined && (
            <span
              className={`ml-1 rounded-full px-2 py-0.5 text-xs ${
                activeTab === tab.id
                  ? 'bg-primary/20 text-primary-foreground'
                  : 'bg-muted text-muted-foreground'
              }`}
            >
              {tab.count}
            </span>
          )}
        </button>
      ))}
    </div>
  );
}
