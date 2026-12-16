import type { ComponentProps } from 'react';
import { Textarea as KitTextarea } from '@nayanjaiswal1/kit/ui/textarea';
import { cn, fieldControlClassName } from '@/lib/utils';

export type TextareaProps = ComponentProps<typeof KitTextarea>;

export function Textarea({ className, ...props }: TextareaProps) {
  return <KitTextarea className={cn(fieldControlClassName, 'px-3 py-2', className)} {...props} />;
}
