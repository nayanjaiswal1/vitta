import type { ComponentProps } from 'react';
import { X } from 'lucide-react';
import {
  Dialog,
  DialogPortal,
  DialogOverlay,
  DialogClose,
  DialogTrigger,
  DialogContent as KitDialogContent,
  DialogHeader,
  DialogFooter,
  DialogTitle,
  DialogDescription,
} from '@nayanjaiswal1/kit/ui/dialog';
import { cn } from '@/lib/utils';

export type DialogContentProps = ComponentProps<typeof KitDialogContent>;

export function DialogContent({
  className,
  children,
  showClose = true,
  ...props
}: DialogContentProps) {
  return (
    <KitDialogContent
      showClose={false}
      className={cn('border-border/50 bg-card shadow-xl duration-200 sm:rounded-xl', className)}
      {...props}
    >
      {children}
      {showClose && (
        <DialogClose className="absolute right-4 top-4 rounded-lg p-1.5 text-muted-foreground transition-all duration-200 hover:bg-accent/20 hover:text-brand focus:outline-none focus:ring-2 focus:ring-ring disabled:pointer-events-none data-[state=open]:bg-accent data-[state=open]:text-muted-foreground">
          <X className="h-4 w-4" />
          <span className="sr-only">Close</span>
        </DialogClose>
      )}
    </KitDialogContent>
  );
}

export {
  Dialog,
  DialogPortal,
  DialogOverlay,
  DialogClose,
  DialogTrigger,
  DialogHeader,
  DialogFooter,
  DialogTitle,
  DialogDescription,
};
