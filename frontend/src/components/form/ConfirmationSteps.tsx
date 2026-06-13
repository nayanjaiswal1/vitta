import { AlertTriangle, X, ChevronRight, Check } from 'lucide-react';
import { cn } from '@/lib/utils';
import { HStack } from '@/components/ui/Stack';
import { Button } from '@/components/ui/button';
import { HStack } from '@/components/ui/Stack';

interface WarningItem {
  text: string;
  icon?: React.ReactNode;
}

interface ConfirmationStepsProps {
  currentStep: number;
  totalSteps: number;
  warningTitle: string;
  warningItems: WarningItem[];
  onContinue: () => void;
  onCancel: () => void;
  continueLabel?: string;
  isLoading?: boolean;
}

export function ConfirmationSteps({
  currentStep,
  totalSteps,
  warningTitle,
  warningItems,
  onContinue,
  onCancel,
  continueLabel = 'Continue',
  isLoading,
}: ConfirmationStepsProps) {
  if (currentStep !== 1) return null;

  return (
    <div className="space-y-4">
      <div className="rounded-lg bg-destructive/10 p-4">
        <h3 className="mb-2 font-semibold text-destructive flex items-center gap-2">
          <AlertTriangle className="h-5 w-5" />
          {warningTitle}
        </h3>
      </div>

      <ul className="space-y-2 text-sm">
        {warningItems.map((item, index) => (
          <li key={index} className={cn("flex items-center gap-2")}>
            <span className="text-destructive">✗</span>
            <span>{item.text}</span>
          </li>
        ))}
      </ul>

      <div className="flex justify-end gap-3 pt-4">
        <Button onClick={onCancel} variant="outline">
          Cancel
        </Button>
        <Button
          variant="ghost"
          onClick={onContinue}
          disabled={isLoading}
          className="text-destructive hover:bg-destructive/20 hover:text-destructive"
        >
          {continueLabel}
        </Button>
      </div>
    </div>
  );
}

interface StepIndicatorProps {
  currentStep: number;
  totalSteps: number;
}

export function StepIndicator({ currentStep, totalSteps }: StepIndicatorProps) {
  return (
    <div className="flex items-center justify-center gap-2 mb-6">
      {Array.from({ length: totalSteps }).map((_, index) => {
        const stepNum = index + 1;
        const isCompleted = currentStep > stepNum;
        const isCurrent = currentStep === stepNum;

        return (
          <div key={stepNum} className="flex items-center">
            <div
              className={cn(
                'flex h-8 w-8 items-center justify-center rounded-full text-sm font-medium transition-colors',
                isCompleted
                  ? 'bg-success text-white'
                  : isCurrent
                    ? 'bg-destructive/20 text-destructive'
                    : 'bg-muted text-muted-foreground',
              )}
            >
              {isCompleted ? <Check className="h-4 w-4" /> : stepNum}
            </div>
            {index < totalSteps - 1 && (
              <div
                className={cn('h-0.5 w-8 mx-1', currentStep > stepNum ? 'bg-success' : 'bg-muted')}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}

interface DangerButtonProps {
  onClick: () => void;
  isLoading?: boolean;
  label: string;
  variant?: 'primary' | 'secondary';
}

export function DangerButton({
  onClick,
  isLoading,
  label,
  variant = 'primary',
}: DangerButtonProps) {
  return (
    <Button
      onClick={onClick}
      disabled={isLoading}
      variant={variant === 'primary' ? 'ghost' : 'outline'}
      className={
        variant === 'primary'
          ? 'text-destructive hover:bg-destructive/20 hover:text-destructive'
          : undefined
      }
    >
      {isLoading ? 'Processing...' : label}
    </Button>
  );
}
