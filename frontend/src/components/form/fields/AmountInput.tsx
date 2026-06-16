import { DollarSign } from 'lucide-react';
import { useFormContext, Controller } from 'react-hook-form';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { FormInput } from '@/components/ui/form-input';

interface AmountInputProps {
  name: string;
  label?: string;
  presets?: number[];
  currencySymbol?: string;
  size?: 'sm' | 'md' | 'lg';
  leftIcon?: React.ComponentType<any>;
  placeholder?: string;
  required?: boolean;
}

export function AmountInput({
  name,
  label = 'Amount',
  presets = [],
  currencySymbol = '$',
  size = 'md',
  leftIcon: Icon = DollarSign,
  placeholder = '0.00',
  required,
}: AmountInputProps) {
  const {
    control,
    formState: { errors },
  } = useFormContext();
  const [showPresets] = useState(true);

  const sizeClasses = {
    sm: 'py-2 text-sm',
    md: 'py-3 text-xl',
    lg: 'py-4 text-2xl',
  };

  const iconSizes = {
    sm: 'h-4 w-4',
    md: 'h-5 w-5',
    lg: 'h-6 w-6',
  };

  return (
    <div>
      {label && (
        <label className="mb-1 block text-sm font-medium text-foreground">
          {label} {required && <span className="text-destructive">*</span>}
        </label>
      )}
      <Controller
        name={name}
        control={control}
        render={({ field }) => (
          <>
            <div className="relative">
              <Icon
                className={`absolute left-3 top-1/2 -translate-y-1/2 ${iconSizes[size]} text-muted-foreground`}
              />
              <input
                type="number"
                step="0.01"
                {...field}
                value={field.value || ''}
                onChange={(e) => field.onChange(e.target.value)}
                placeholder={placeholder}
                className={`w-full rounded-lg border border-border pl-10 pr-4 font-semibold focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary ${sizeClasses[size]}`}
              />
            </div>
            {showPresets && presets.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-2">
                {presets.map((preset) => (
                  <Button
                    key={preset}
                    type="button"
                    onClick={() => field.onChange(preset.toString())}
                    variant="outline"
                    size="sm"
                  >
                    {currencySymbol}
                    {preset}
                  </Button>
                ))}
              </div>
            )}
          </>
        )}
      />
      {errors[name] && (
        <p className="mt-1 text-sm text-destructive">{errors[name]?.message as string}</p>
      )}
    </div>
  );
}
