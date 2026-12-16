import type { ComponentProps } from 'react';
import { SheetContent as KitSheetContent } from '@nayanjaiswal1/kit/ui/sheet';
import { cn } from '@/lib/utils';

export {
  Sheet,
  SheetTrigger,
  SheetClose,
  SheetHeader,
  SheetFooter,
  SheetTitle,
  SheetDescription,
} from '@nayanjaiswal1/kit/ui/sheet';

export function SheetContent({ className, ...props }: ComponentProps<typeof KitSheetContent>) {
  return (
    <KitSheetContent
      className={cn('w-full gap-0 border-border bg-card p-0 shadow-2xl sm:max-w-xl', className)}
      {...props}
    />
  );
}
