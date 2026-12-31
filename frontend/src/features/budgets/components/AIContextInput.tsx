interface AIContextInputProps {
  aiContext: string;
  setAiContext: (context: string) => void;
  monthlyIncome: number;
}

export function AIContextInput({ aiContext, setAiContext, monthlyIncome }: AIContextInputProps) {
  if (monthlyIncome <= 0) return null;

  return (
    <div className="mb-6 p-4 bg-brand/10 border-2 border-brand/30 rounded-xl">
      <label className="block text-sm font-semibold text-foreground mb-2">
        Additional Context (Optional)
      </label>
      <input
        aria-label="Additional Context (Optional)"
        type="text"
        value={aiContext}
        onChange={(e) => setAiContext(e.target.value)}
        placeholder="e.g., Family of 4, saving for vacation, rent 12000"
        className="w-full px-4 py-2.5 border-2 border-brand/30 bg-card rounded-lg focus:ring-2 focus:ring-brand focus:border-brand transition-all text-sm"
      />
      <p className="mt-2 text-xs text-muted-foreground">
        Add any relevant information to help AI create personalized budgets
      </p>
    </div>
  );
}
