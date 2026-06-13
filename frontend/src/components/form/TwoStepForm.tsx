import { ReactNode, useState } from 'react';
import { ChevronRight, Check } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';

interface Step {
  number: number;
  title: string;
}

interface TwoStepFormProps {
  steps: Step[];
  currentStep: number;
  children: ReactNode;
  onStepChange?: (step: number) => void;
}

export function TwoStepForm({ steps, currentStep, children }: TwoStepFormProps) {
  return (
    <div>
      <div className="mb-6 flex items-center justify-center gap-2">
        {steps.map((step, index) => {
          const isCompleted = currentStep > step.number;
          const isCurrent = currentStep === step.number;

          return (
            <div key={step.number} className="flex items-center">
              <div
                className={cn(
                  'flex h-8 w-8 items-center justify-center rounded-full text-sm font-medium transition-colors',
                  isCompleted
                    ? 'bg-success text-white'
                    : isCurrent
                      ? 'bg-primary text-white'
                      : 'bg-muted text-muted-foreground',
                )}
              >
                {isCompleted ? <Check className="h-4 w-4" /> : step.number}
              </div>
              {index < steps.length - 1 && (
                <div
                  className={cn(
                    'h-1 w-8 mx-1 rounded transition-colors',
                    currentStep > step.number ? 'bg-success' : 'bg-muted',
                  )}
                />
              )}
            </div>
          );
        })}
      </div>

      {children}
    </div>
  );
}

interface StepContentProps {
  step: number;
  currentStep: number;
  children: ReactNode;
}

export function StepContent({ step, currentStep, children }: StepContentProps) {
  if (step !== currentStep) return null;
  return <div>{children}</div>;
}

interface StepNavigationProps {
  currentStep: number;
  totalSteps: number;
  onNext?: () => void;
  onBack?: () => void;
  onSubmit?: () => void;
  isNextDisabled?: boolean;
  isSubmitting?: boolean;
  submitLabel?: string;
  nextLabel?: string;
  backLabel?: string;
}

export function StepNavigation({
  currentStep,
  totalSteps,
  onNext,
  onBack,
  onSubmit,
  isNextDisabled,
  isSubmitting,
  submitLabel = 'Submit',
  nextLabel = 'Next',
  backLabel = 'Back',
}: StepNavigationProps) {
  const isLastStep = currentStep === totalSteps;
  const isFirstStep = currentStep === 1;

  return (
    <div className="flex gap-3 pt-4">
      {!isFirstStep && (
        <Button
          type="button"
          onClick={onBack}
          variant="outline"
          className="flex-1"
        >
          {backLabel}
        </Button>
      )}
      {isLastStep ? (
        <Button
          type="submit"
          onClick={onSubmit}
          disabled={isSubmitting}
          variant="default"
          className="flex-1"
        >
          {isSubmitting ? 'Processing...' : submitLabel}
        </Button>
      ) : (
        <Button
          type="button"
          onClick={onNext}
          disabled={isNextDisabled}
          variant="default"
          className="flex-1"
        >
          {nextLabel}
        </Button>
      )}
    </div>
  );
}
