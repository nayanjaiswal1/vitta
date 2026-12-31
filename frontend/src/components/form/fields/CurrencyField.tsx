import { FieldValues, Path, UseFormReturn } from 'react-hook-form';
import { FieldConfig } from '@/types/form.types';
import { FieldWrapper } from './FieldWrapper';
import { Percent, ArrowDownLeft, ArrowUpRight } from 'lucide-react';
import { SUPPORTED_CURRENCIES, usePreferencesStore } from '../../../stores/preferencesStore';

interface CurrencyFieldProps<TFieldValues extends FieldValues> {
  field: FieldConfig<TFieldValues>;
  form: UseFormReturn<TFieldValues>;
  error?: string;
}

/**
 * Optional `field.props.sign` config lets the amount input double as a +/- type
 * toggle (e.g. transaction income/expense) instead of a separate radio field.
 */
interface SignConfig {
  field: string;
  positiveValue: string;
  negativeValue: string;
}

interface CurrencySelectConfig {
  field: string;
  options: { value: string; label: string }[];
}

export function CurrencyField<TFieldValues extends FieldValues>({
  field,
  form,
  error,
}: CurrencyFieldProps<TFieldValues>) {
  const { register, watch, setValue } = form;
  const isCurrency = field.type === 'currency';
  const preferenceCurrencyInfo = usePreferencesStore((state) => state.getCurrencyInfo());
  // Reflect the form's own `currency` field (e.g. transaction currency override) when present,
  // falling back to the user's global preference for forms that don't have one (e.g. account balance).
  const selectedCurrencyCode = watch('currency' as Path<TFieldValues>) as string | undefined;
  const currencyInfo =
    (selectedCurrencyCode && SUPPORTED_CURRENCIES[selectedCurrencyCode]) || preferenceCurrencyInfo;
  const currencySymbol = isCurrency ? currencyInfo.symbol : '%';

  const currencySelect = field.props?.currencySelect as CurrencySelectConfig | undefined;
  const sign = field.props?.sign as SignConfig | undefined;
  const signValue = sign ? watch(sign.field as Path<TFieldValues>) : undefined;
  const isNegative = sign ? signValue === sign.negativeValue : false;

  const toggleSign = () => {
    if (!sign) return;
    setValue(
      sign.field as Path<TFieldValues>,
      (isNegative ? sign.positiveValue : sign.negativeValue) as any,
      {
        shouldDirty: true,
        shouldValidate: true,
      },
    );
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    // Typing +/- flips the sign toggle instead of being entered as a character
    if (sign && (e.key === '+' || e.key === '-')) {
      e.preventDefault();
      setValue(
        sign.field as Path<TFieldValues>,
        (e.key === '+' ? sign.positiveValue : sign.negativeValue) as any,
        {
          shouldDirty: true,
          shouldValidate: true,
        },
      );
      return;
    }
    // Prevent invalid characters for number input
    const invalidChars = ['e', 'E', '+'];
    if (invalidChars.includes(e.key)) {
      e.preventDefault();
    }
  };

  return (
    <FieldWrapper
      label={field.label}
      error={error}
      required={field.required}
      description={field.description}
    >
      {(control) => (
        <div className="relative">
          {isCurrency && currencySelect ? (
            <div className="absolute inset-y-0 left-0 flex w-10 items-center justify-center">
              <span className="pointer-events-none text-sm font-medium text-muted-foreground">
                {currencySymbol}
              </span>
              <select
                {...register(currencySelect.field as Path<TFieldValues>)}
                aria-label="Currency"
                className="absolute inset-0 h-full w-full cursor-pointer appearance-none opacity-0"
              >
                {currencySelect.options.map((o) => (
                  <option key={o.value} value={o.value}>
                    {SUPPORTED_CURRENCIES[o.value]?.symbol || o.value} {o.value}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
              {isCurrency ? (
                <span className="text-sm font-medium text-muted-foreground">{currencySymbol}</span>
              ) : (
                <Percent className="h-4 w-4 text-muted-foreground" />
              )}
            </div>
          )}
          {sign && (
            <button
              type="button"
              onClick={toggleSign}
              aria-label={
                isNegative
                  ? 'Expense, click to switch to income'
                  : 'Income, click to switch to expense'
              }
              className={`absolute inset-y-0 right-0 z-10 flex w-7 items-center justify-center transition-colors ${
                isNegative
                  ? 'text-destructive hover:text-destructive/80'
                  : 'text-success hover:text-success/80'
              }`}
            >
              {isNegative ? (
                <ArrowUpRight className="h-4 w-4" />
              ) : (
                <ArrowDownLeft className="h-4 w-4" />
              )}
            </button>
          )}
          <input
            {...control}
            {...register(field.name, {
              required: field.required ? `${field.label} is required` : false,
              // Blank means "not given". valueAsNumber would turn it into NaN and fail optional amounts.
              setValueAs: (v) => (v === '' || v == null ? undefined : Number(v)),
              validate: {
                positive: (value) => {
                  if (field.min !== undefined && Number(value) < field.min) {
                    return `${field.label} must be at least ${field.min}`;
                  }
                  return true;
                },
                maximum: (value) => {
                  if (field.max !== undefined && Number(value) > field.max) {
                    return `${field.label} must be at most ${field.max}`;
                  }
                  return true;
                },
                validNumber: (value) => {
                  if (
                    value !== undefined &&
                    value !== null &&
                    value !== '' &&
                    isNaN(Number(value))
                  ) {
                    return `${field.label} must be a valid number`;
                  }
                  return true;
                },
              },
              onChange: (e) => {
                if (field.onChange) {
                  field.onChange(e.target.value, form);
                }
              },
            })}
            type="number"
            step={field.step || '0.01'}
            min={field.min}
            max={field.max}
            placeholder={field.placeholder}
            disabled={field.disabled}
            readOnly={field.readonly}
            onKeyDown={handleKeyDown}
            className={`
            w-full rounded-lg border py-2.5 pl-10 text-sm transition-all
            [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none
            ${sign ? 'pr-8' : 'pr-4'}
            ${
              error
                ? 'border-destructive/30 bg-destructive/10 focus:border-destructive focus:ring-destructive'
                : 'border-border bg-background focus:border-primary/20 focus:ring-primary'
            }
            ${field.disabled || field.readonly ? 'cursor-not-allowed bg-muted/10 text-muted-foreground' : ''}
            focus:outline-none focus:ring-2 focus:ring-opacity-50
            ${field.className || ''}
          `}
          />
        </div>
      )}
    </FieldWrapper>
  );
}
