/**
 * Stack Layout Components
 * Reusable layout primitives to replace repeated flex patterns
 */

import { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface StackProps {
  /**
   * Child elements
   */
  children: ReactNode;

  /**
   * Gap between items
   */
  gap?: 'none' | 'xs' | 'sm' | 'md' | 'lg' | 'xl';

  /**
   * Alignment on cross axis
   */
  align?: 'start' | 'center' | 'end' | 'stretch' | 'baseline';

  /**
   * Justification on main axis
   */
  justify?: 'start' | 'center' | 'end' | 'between' | 'around' | 'evenly';

  /**
   * Additional className
   */
  className?: string;

  /**
   * Wrapper element type
   */
  as?: 'div' | 'section' | 'article' | 'aside' | 'nav';
}

const gapClasses = {
  none: 'gap-0',
  xs: 'gap-1',
  sm: 'gap-2',
  md: 'gap-4',
  lg: 'gap-6',
  xl: 'gap-8',
};

const alignClasses = {
  start: 'items-start',
  center: 'items-center',
  end: 'items-end',
  stretch: 'items-stretch',
  baseline: 'items-baseline',
};

const justifyClasses = {
  start: 'justify-start',
  center: 'justify-center',
  end: 'justify-end',
  between: 'justify-between',
  around: 'justify-around',
  evenly: 'justify-evenly',
};

/**
 * Horizontal stack (row) layout
 * Replaces: className="flex items-center gap-*"
 *
 * @example
 * ```tsx
 * // Before
 * <div className="flex items-center gap-4">
 *   <Icon />
 *   <span>Text</span>
 * </div>
 *
 * // After
 * <HStack gap="md" align="center">
 *   <Icon />
 *   <span>Text</span>
 * </HStack>
 * ```
 */
export function HStack({
  children,
  gap = 'md',
  align = 'start',
  justify = 'start',
  className,
  as: Component = 'div',
}: StackProps) {
  return (
    <Component
      className={cn(
        'flex',
        gapClasses[gap],
        alignClasses[align],
        justifyClasses[justify],
        className
      )}
    >
      {children}
    </Component>
  );
}

/**
 * Vertical stack (column) layout
 * Replaces: className="flex flex-col gap-*"
 *
 * @example
 * ```tsx
 * // Before
 * <div className="flex flex-col gap-4">
 *   <h2>Title</h2>
 *   <p>Description</p>
 * </div>
 *
 * // After
 * <VStack gap="md">
 *   <h2>Title</h2>
 *   <p>Description</p>
 * </VStack>
 * ```
 */
export function VStack({
  children,
  gap = 'md',
  align = 'stretch',
  justify = 'start',
  className,
  as: Component = 'div',
}: StackProps) {
  return (
    <Component
      className={cn(
        'flex flex-col',
        gapClasses[gap],
        alignClasses[align],
        justifyClasses[justify],
        className
      )}
    >
      {children}
    </Component>
  );
}

/**
 * Centered container for content
 * Replaces: className="flex items-center justify-center"
 *
 * @example
 * ```tsx
 * // Before
 * <div className="flex items-center justify-center min-h-[400px]">
 *   <Content />
 * </div>
 *
 * // After
 * <Center className="min-h-[400px]">
 *   <Content />
 * </Center>
 * ```
 */
export function Center({
  children,
  className,
  as: Component = 'div',
}: Omit<StackProps, 'gap' | 'align' | 'justify'>) {
  return (
    <Component className={cn('flex items-center justify-center', className)}>
      {children}
    </Component>
  );
}

/**
 * Spacer component to push elements apart
 * Replaces: className="flex-1" or empty divs for spacing
 *
 * @example
 * ```tsx
 * <HStack>
 *   <LeftContent />
 *   <Spacer />
 *   <RightContent />
 * </HStack>
 * ```
 */
export function Spacer({ className }: { className?: string }) {
  return <div className={cn('flex-1', className)} />;
}

/**
 * Common layout patterns
 */
export const Layout = {
  /**
   * Header layout with title and actions
   */
  Header: ({
    title,
    subtitle,
    actions,
    className,
  }: {
    title: ReactNode;
    subtitle?: ReactNode;
    actions?: ReactNode;
    className?: string;
  }) => (
    <HStack align="center" justify="between" className={className}>
      <VStack gap="xs">
        {typeof title === 'string' ? <h1 className="text-2xl font-bold">{title}</h1> : title}
        {subtitle && (
          typeof subtitle === 'string' ? (
            <p className="text-muted-foreground">{subtitle}</p>
          ) : (
            subtitle
          )
        )}
      </VStack>
      {actions && <div>{actions}</div>}
    </HStack>
  ),

  /**
   * Card header layout
   */
  CardHeader: ({
    title,
    description,
    actions,
  }: {
    title: ReactNode;
    description?: ReactNode;
    actions?: ReactNode;
  }) => (
    <HStack align="start" justify="between" gap="md">
      <VStack gap="xs" className="flex-1">
        {typeof title === 'string' ? <h3 className="font-semibold">{title}</h3> : title}
        {description && (
          typeof description === 'string' ? (
            <p className="text-sm text-muted-foreground">{description}</p>
          ) : (
            description
          )
        )}
      </VStack>
      {actions}
    </HStack>
  ),

  /**
   * List item layout
   */
  ListItem: ({
    icon,
    title,
    subtitle,
    actions,
  }: {
    icon?: ReactNode;
    title: ReactNode;
    subtitle?: ReactNode;
    actions?: ReactNode;
  }) => (
    <HStack align="center" gap="md" className="w-full">
      {icon}
      <VStack gap="xs" className="flex-1 min-w-0">
        <div className="truncate">{title}</div>
        {subtitle && (
          <div className="text-sm text-muted-foreground truncate">{subtitle}</div>
        )}
      </VStack>
      {actions}
    </HStack>
  ),
};
