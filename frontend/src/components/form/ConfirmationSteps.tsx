import { AlertTriangle, X, ChevronRight, Check } from 'lucide-react';
import { cn } from '@/lib/utils';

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
      <div className="rounded-lg bg-danger/10 p-4">
        <h3 className="mb-2 font-semibold text-danger flex items-center gap-2">
          <AlertTriangle className="h-5 w-5" />
          {warningTitle}
        </h3>
      </div>

      <ul className="space-y-2 text-sm">
        {warningItems.map((item, index) => (
          <li key={index} className="flex items-center gap-2">
            <span className="text-danger">✗</span>
            <span>{item.text}</span>
          </li>
        ))}
      </ul>

      <div className="flex justify-end gap-3 pt-4">
        <button
          onClick={onCancel}
          className="rounded-lg border border-border px-4 py-2 text-foreground hover:bg-muted transition-colors"
        >
          Cancel
        </button>
        <button
          onClick={onContinue}
          disabled={isLoading}
          className="rounded-lg bg-danger/10 px-4 py-2 text-white hover:bg-danger/20 transition-colors disabled:opacity-50"
        >
          {continueLabel}
        </button>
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
                    ? 'bg-danger/20 text-danger'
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
    <button
      onClick={onClick}
      disabled={isLoading}
      className={cn(
        'rounded-lg px-4 py-2 font-medium transition-colors disabled:opacity-50',
        variant === 'primary'
          ? 'bg-danger/10 text-white hover:bg-danger/20'
          : 'border border-border text-foreground hover:bg-muted',
      )}
    >
      {isLoading ? 'Processing...' : label}
    </button>
  );
}
