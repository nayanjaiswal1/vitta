import { ReactNode, useRef } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from './dialog';

export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: ReactNode;
  description?: string;
  children: ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl' | '4xl' | '5xl' | '6xl' | 'full';
  footer?: ReactNode;
  closeOnOverlayClick?: boolean;
  fullScreenOnMobile?: boolean;
  /**
   * Callback to check before closing. Return false to prevent close.
   * Use with useFormProtection hook for unsaved changes protection.
   */
  onBeforeClose?: () => boolean | Promise<boolean>;
}

const sizeClasses = {
  sm: 'max-w-sm',
  md: 'max-w-md',
  lg: 'max-w-lg',
  xl: 'max-w-xl',
  '2xl': 'max-w-2xl',
  '3xl': 'max-w-3xl',
  '4xl': 'max-w-4xl',
  '5xl': 'max-w-5xl',
  '6xl': 'max-w-6xl',
  full: 'max-w-7xl',
};

export default function Modal({
  isOpen,
  onClose,
  title,
  description,
  children,
  size = 'md',
  footer,
  closeOnOverlayClick = true,
  onBeforeClose,
}: ModalProps) {
  const closingRef = useRef(false);
  const handleOpenChange = async (open: boolean) => {
    if (open || closingRef.current) return;
    closingRef.current = true;
    try {
      if (onBeforeClose && !(await onBeforeClose())) return;
      onClose();
    } finally {
      closingRef.current = false;
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogContent
        className={`${sizeClasses[size]} max-h-[90vh] overflow-hidden flex flex-col gap-0 p-0`}
        onPointerDownOutside={(e) => {
          if (!closeOnOverlayClick) {
            e.preventDefault();
          }
        }}
      >
        <DialogHeader className="flex-shrink-0 px-5 py-3.5">
          <DialogTitle>{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>

        {/* Add horizontal line below header */}
        <div className="border-t border-border/50 flex-shrink-0" />

        {/* Scrollable content area */}
        <div className="flex-1 overflow-y-auto px-5 py-4 min-h-0">{children}</div>

        {/* Fixed footer at bottom */}
        {footer && (
          <>
            <div className="border-t border-border/50 flex-shrink-0" />
            <DialogFooter className="flex-shrink-0 px-5 py-3 bg-muted/30">{footer}</DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
