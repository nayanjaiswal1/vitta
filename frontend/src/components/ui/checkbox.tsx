import type { ComponentProps } from 'react';
import { Checkbox as KitCheckbox } from '@nayanjaiswal1/kit/ui/checkbox';

export type CheckboxProps = Omit<ComponentProps<typeof KitCheckbox>, 'onCheckedChange'> & {
  onCheckedChange?: (checked: boolean) => void;
};

export function Checkbox({ onCheckedChange, ...props }: CheckboxProps) {
  return (
    <KitCheckbox
      onCheckedChange={onCheckedChange ? (checked) => onCheckedChange(checked === true) : undefined}
      {...props}
    />
  );
}
