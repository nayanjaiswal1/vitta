import { useFormContext, Controller } from 'react-hook-form';
import { Equal, Hash, Percent, Calculator, Check } from 'lucide-react';
import { cn } from '@/lib/utils';

type SplitType = 'equal' | 'exact' | 'percentage' | 'shares';

interface SplitTypeSelectorProps {
  name: string;
  splitTypes?: Array<{
    type: SplitType;
    icon: React.ComponentType<any>;
    label: string;
    description?: string;
  }>;
  showDescriptions?: boolean;
}

const defaultSplitTypes = [
  {
    type: 'equal' as SplitType,
    icon: Equal,
    label: 'Equal',
    description: 'Everyone pays equal share',
  },
  { type: 'exact' as SplitType, icon: Hash, label: 'Exact', description: 'Enter exact amounts' },
  {
    type: 'percentage' as SplitType,
    icon: Percent,
    label: '%',
    description: 'Split by percentage',
  },
  {
    type: 'shares' as SplitType,
    icon: Calculator,
    label: 'Shares',
    description: 'Split by shares',
  },
];

export function SplitTypeSelector({
  name,
  splitTypes = defaultSplitTypes,
  showDescriptions = true,
}: SplitTypeSelectorProps) {
  const {
    control,
    formState: { errors },
    watch,
    setValue,
  } = useFormContext();
  const selectedType = watch(name);

  return (
    <div>
      <Controller
        name={name}
        control={control}
        render={() => (
          <div className="space-y-2">
            <div className="grid grid-cols-4 gap-1 rounded-lg bg-muted p-1">
              {splitTypes.map(({ type, icon: Icon, label }) => {
                const isSelected = selectedType === type;
                return (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setValue(name, type, { shouldValidate: true })}
                    className={cn(
                      'flex items-center justify-center gap-1.5 rounded-md px-2 py-2 text-sm font-medium transition-colors',
                      isSelected
                        ? 'bg-background text-foreground shadow'
                        : 'text-muted-foreground hover:text-foreground',
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    <span className="hidden sm:inline">{label}</span>
                  </button>
                );
              })}
            </div>

            {showDescriptions && (
              <div className="space-y-2 mt-3">
                {splitTypes.map(({ type, label, description }) => (
                  <div
                    key={type}
                    onClick={() => setValue(name, type)}
                    className={cn(
                      'flex cursor-pointer items-center gap-3 rounded-lg border p-3 transition-colors',
                      selectedType === type
                        ? 'border-primary bg-primary/5'
                        : 'border-border bg-card hover:bg-accent/50',
                    )}
                  >
                    <div
                      className={cn(
                        'flex h-5 w-5 items-center justify-center rounded-full border-2',
                        selectedType === type
                          ? 'border-primary bg-primary text-primary-foreground'
                          : 'border-border',
                      )}
                    >
                      {selectedType === type && <Check className="h-3 w-3" />}
                    </div>
                    <div>
                      <p className="text-sm font-medium">{label}</p>
                      {description && (
                        <p className="text-xs text-muted-foreground">{description}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      />
      {errors[name] && (
        <p className="mt-1 text-sm text-destructive">{errors[name]?.message as string}</p>
      )}
    </div>
  );
}
