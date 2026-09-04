import { Sparkles, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface AIGenerateButtonProps {
  onClick: () => void;
  isLoading: boolean;
  disabled: boolean;
}

export function AIGenerateButton({ onClick, isLoading, disabled }: AIGenerateButtonProps) {
  return (
    <Button
      onClick={onClick}
      disabled={disabled}
      className="h-11 w-full inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-button bg-primary px-4 text-sm font-medium text-primary-foreground shadow-button transition-colors hover:bg-primary-hover disabled:pointer-events-none disabled:opacity-50"
    >
      {isLoading ? (
        <>
          <Loader2 className="h-5 w-5 animate-spin" />
          <span>Generating AI Budget...</span>
        </>
      ) : (
        <>
          <Sparkles className="h-5 w-5" />
          <span>Generate Budget with AI</span>
        </>
      )}
    </Button>
  );
}
